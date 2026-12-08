"""
Parser & Importer Peserta + Info Akomodasi Transportasi dari Excel KN GREAT 2026.

Usage:
  python scripts/import_excel_guests.py --excel <path_to_xlsx> --dry-run
  python scripts/import_excel_guests.py --excel <path_to_xlsx> --apply
"""

import argparse
import json
import os
import re
import secrets
import string
from pathlib import Path

import openpyxl


def clean_str(val):
    if val is None:
        return ""
    s = str(val).strip()
    return "" if s in ("-", "None", "null") else re.sub(r"\s+", " ", s)


def make_token(length=10):
    alphabet = string.ascii_letters + string.digits
    return "".join(secrets.choice(alphabet) for _ in range(length))


def format_accommodation(transport, jenis, bus_no, area):
    t = clean_str(transport)
    j = clean_str(jenis)
    b = clean_str(bus_no)
    a = clean_str(area)

    if b or t.lower() == "bus":
        bus_label = b if b else "Bus Panitia"
        return f"{bus_label} — {a}" if a else bus_label

    if "pribadi" in t.lower():
        if j:
            return f"Kendaraan Pribadi ({j})"
        return "Kendaraan Pribadi"

    if "umum" in t.lower():
        return "Kendaraan Umum"

    if t:
        return f"{t} ({j})" if j else t
    return None


def parse_excel(excel_path):
    wb = openpyxl.load_workbook(excel_path, read_only=True, data_only=True)

    # 1. Baca Summary Bus (prioritas paling akurat untuk Nomor Bus & Area)
    bus_map = {}
    if "Summary Bus" in wb.sheetnames:
        ws_bus = wb["Summary Bus"]
        for row in ws_bus.iter_rows(min_row=2, values_only=True):
            name = clean_str(row[1] if len(row) > 1 else None)
            nik = clean_str(row[2] if len(row) > 2 else None)
            if not name:
                continue
            key = nik.upper() if nik else name.upper()
            bus_map[key] = {
                "transport": clean_str(row[7] if len(row) > 7 else None),
                "area": clean_str(row[8] if len(row) > 8 else None),
                "jenis": clean_str(row[9] if len(row) > 9 else None),
                "bus_no": clean_str(row[11] if len(row) > 11 else None),
            }

    # 2. Baca semua sheet departemen untuk detail Transportasi & Jenis Kendaraan
    dept_info = {}
    skip_sheets = {
        "Summary",
        "Summary Bus",
        "Detail Pembagian Bus",
        "Summary Peserta KN GREAT 2026",
        "Petunjuk Penggunaan",
    }
    for sname in wb.sheetnames:
        if sname in skip_sheets:
            continue
        ws = wb[sname]
        header_row = None
        headers = []
        for idx, row in enumerate(ws.iter_rows(max_row=10, values_only=True), 1):
            if row and any(clean_str(c) == "Nama Lengkap" for c in row):
                header_row = idx
                headers = [clean_str(c) for c in row]
                break
        if not header_row:
            continue

        def col_idx(keyword):
            return next((i for i, h in enumerate(headers) if keyword.lower() in h.lower()), None)

        i_name = col_idx("Nama Lengkap")
        i_nik = col_idx("NIK")
        i_trans = col_idx("Transportasi")
        i_area = col_idx("Titik Penjemputan")
        i_jenis = col_idx("Jenis Kendaraan")
        i_bus = col_idx("Nomor Bus")

        for row in ws.iter_rows(min_row=header_row + 1, values_only=True):
            if not row or i_name is None or i_name >= len(row):
                continue
            name = clean_str(row[i_name])
            if not name:
                continue
            nik = clean_str(row[i_nik]) if i_nik is not None and i_nik < len(row) else ""
            key = nik.upper() if nik else name.upper()
            dept_info[key] = {
                "transport": clean_str(row[i_trans]) if i_trans is not None and i_trans < len(row) else "",
                "area": clean_str(row[i_area]) if i_area is not None and i_area < len(row) else "",
                "jenis": clean_str(row[i_jenis]) if i_jenis is not None and i_jenis < len(row) else "",
                "bus_no": clean_str(row[i_bus]) if i_bus is not None and i_bus < len(row) else "",
            }

    # 3. Gabungkan dengan Summary Peserta KN GREAT 2026
    ws_main = wb["Summary Peserta KN GREAT 2026"]
    participants = []
    for row in ws_main.iter_rows(min_row=2, values_only=True):
        name = clean_str(row[1] if len(row) > 1 else None)
        if not name:
            continue
        nik = clean_str(row[2] if len(row) > 2 else None)
        dept = clean_str(row[3] if len(row) > 3 else None)
        wa = clean_str(row[4] if len(row) > 4 else None)
        email_kantor = clean_str(row[5] if len(row) > 5 else None)
        email_pribadi = clean_str(row[6] if len(row) > 6 else None)

        key = nik.upper() if nik else name.upper()
        info = bus_map.get(key) or dept_info.get(key) or {}
        acc = format_accommodation(
            info.get("transport"),
            info.get("jenis"),
            info.get("bus_no"),
            info.get("area"),
        )
        participants.append(
            {
                "nik": nik,
                "name": name.title(),
                "department": dept,
                "phone": wa or None,
                "accommodation": acc,
                "emailKantor": email_kantor or None,
                "emailPribadi": email_pribadi or None,
            }
        )
    return participants


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--excel", required=True)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()

    rows = parse_excel(args.excel)
    with_acc = sum(1 for r in rows if r["accommodation"])
    bus_count = sum(1 for r in rows if (r["accommodation"] or "").startswith("Bus"))
    pribadi_count = sum(1 for r in rows if (r["accommodation"] or "").startswith("Kendaraan Pribadi"))
    print(json.dumps({
        "total": len(rows),
        "withAccommodation": with_acc,
        "bus": bus_count,
        "kendaraanPribadi": pribadi_count,
        "sample": rows[:5],
    }, indent=2, ensure_ascii=False))

    if not args.apply:
        print("\n[DRY-RUN] Tidak ada perubahan ke database. Gunakan --apply untuk sinkronisasi.")
        return

    # Optional apply via psycopg if needed
    try:
        import psycopg
    except ImportError:
        raise SystemExit("Install psycopg[binary] atau gunakan skrip Node/Prisma untuk --apply.")

    db_url = os.environ.get("DATABASE_URL", "").split("?")[0]
    if not db_url:
        env_file = Path(".env")
        if env_file.exists():
            for line in env_file.read_text().splitlines():
                if line.startswith("DATABASE_URL="):
                    db_url = line.split("=", 1)[1].strip().strip('"').split("?")[0]
    if not db_url:
        raise SystemExit("DATABASE_URL tidak ditemukan.")

    with psycopg.connect(db_url) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT id FROM events WHERE is_active = true ORDER BY created_at DESC LIMIT 1")
            ev = cur.fetchone()
            if not ev:
                raise SystemExit("Event aktif tidak ditemukan.")
            event_id = ev[0]
            updated = 0
            inserted = 0
            for r in rows:
                cur.execute(
                    "SELECT id FROM guests WHERE event_id = %s AND LOWER(name) = LOWER(%s) LIMIT 1",
                    (event_id, r["name"]),
                )
                existing = cur.fetchone()
                if existing:
                    cur.execute(
                        "UPDATE guests SET department = %s, phone = COALESCE(%s, phone), accommodation = %s, updated_at = NOW() WHERE id = %s",
                        (r["department"], r["phone"], r["accommodation"], existing[0]),
                    )
                    updated += 1
                else:
                    cur.execute(
                        """INSERT INTO guests (id, event_id, token, name, department, phone, accommodation, invited_count, created_at, updated_at)
                           VALUES (gen_random_uuid(), %s, %s, %s, %s, %s, %s, 1, NOW(), NOW())""",
                        (event_id, make_token(10), r["name"], r["department"], r["phone"], r["accommodation"]),
                    )
                    inserted += 1
        conn.commit()
    print(f"DONE: inserted={inserted}, updated={updated}")


if __name__ == "__main__":
    main()
