"""
Template & helper pengiriman email resmi KNGREAT 2026 (Admin KNGREAT 2026).
Menggunakan inline CID PNG QR + Outlook-safe solid button + highlighted direct link.
"""

from email.message import EmailMessage
from email.utils import formatdate, make_msgid


def build_kngreat_email(
    *,
    to_email: str,
    name: str,
    department: str,
    accommodation: str,
    invite_url: str,
    qr_png_bytes: bytes,
) -> EmailMessage:
    dept_label = department or "-"
    acc_label = accommodation or "Menyesuaikan / Mandiri"

    msg = EmailMessage()
    msg["From"] = "Admin KNGREAT 2026 <no-reply@kalbenutritionals.com>"
    msg["To"] = to_email
    msg["Subject"] = f"You're Invited: KNGREAT 2026 GRAMMY — {name} ({dept_label})"
    msg["Date"] = formatdate(localtime=True)
    msg["Message-ID"] = make_msgid(domain="kalbenutritionals.com")
    msg["Importance"] = "high"
    msg["X-Priority"] = "1"

    text = "\n".join([
        "PROUDLY PRESENT — KNGREAT 2026 KALBE NUTRITIONALS (GRAMMY)",
        "",
        "Selamat Pagi & Semangat Pagi,",
        f"Yth. Bapak/Ibu {name}",
        f"DEPARTEMEN: {dept_label}",
        "",
        "Dengan penuh hormat, kami mengundang Bapak/Ibu untuk hadir pada acara puncak penghargaan KNGREAT 2026 — GRAMMY:",
        "- Hari/Tanggal : Senin, 14 Desember 2026",
        "- Pukul        : 08.00 WIB - Selesai",
        "- Lokasi       : Mercure Hotel Karawang",
        "- Dresscode    : Formal Attire",
        f"- Akomodasi    : {acc_label}",
        "",
        "Buka Undangan & Isi Kehadiran melalui tautan pribadi Anda:",
        invite_url,
        "",
        "3 Langkah Mudah Sebelum Hadir:",
        "1. Buka undangan melalui HP Anda (klik tombol emas / link di atas).",
        "2. Isi Konfirmasi Kehadiran (RSVP) di dalam undangan.",
        "3. Simpan & tunjukkan QR Tiket dari HP Anda saat registrasi di lokasi.",
        "",
        "Admin KNGREAT 2026 — Kalbe Nutritionals",
    ])

    html = f"""<!doctype html>
<html lang="id">
<body style="margin:0;padding:24px;background-color:#0b0d12;font-family:Georgia,'Times New Roman',serif;color:#f5ebd6;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;margin:0 auto;background-color:#14171f;border:1px solid #c69a2f;border-radius:14px;">
    <tr>
      <td align="center" style="padding:26px 24px 20px;border-bottom:1px solid #3c321d;background-color:#181c26;">
        <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#c69a2f;font-weight:bold;">PROUDLY PRESENT</p>
        <h1 style="margin:0;font-size:28px;letter-spacing:2px;color:#edd58c;font-family:Georgia,serif;">KNGREAT 2026</h1>
        <p style="margin:6px 0 2px;font-family:Arial,sans-serif;font-size:10px;letter-spacing:2.5px;text-transform:uppercase;color:#d7ceb8;">KALBE NUTRITIONALS</p>
        <p style="margin:2px 0 0;font-size:15px;font-style:italic;letter-spacing:3px;color:#edd58c;">GRAMMY</p>
      </td>
    </tr>

    <tr>
      <td style="padding:24px 26px;font-size:14px;line-height:1.65;color:#e5dcc8;">
        <p style="margin:0 0 8px;color:#edd58c;font-style:italic;">Selamat Pagi &amp; Semangat Pagi,</p>
        <p style="margin:0 0 2px;font-size:16px;font-weight:bold;color:#ffffff;">Yth. Bapak/Ibu {name}</p>
        <p style="margin:0 0 16px;font-family:Arial,sans-serif;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#c69a2f;font-weight:bold;">DEPARTEMEN: {dept_label}</p>

        <p style="margin:0 0 16px;">
          Dengan penuh hormat, kami mengundang Bapak/Ibu untuk hadir pada acara puncak penghargaan <strong style="color:#edd58c;">KNGREAT 2026 &mdash; GRAMMY</strong>:
        </p>

        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;font-size:13px;background-color:#1a1e28;border:1px solid #3c321d;border-radius:8px;">
          <tr><td style="padding:8px 14px;color:#a89a7a;width:120px;border-bottom:1px solid #262b38;">Hari/Tanggal</td><td style="padding:8px 14px;color:#ffffff;font-weight:bold;border-bottom:1px solid #262b38;">Senin, 14 Desember 2026</td></tr>
          <tr><td style="padding:8px 14px;color:#a89a7a;border-bottom:1px solid #262b38;">Pukul</td><td style="padding:8px 14px;color:#ffffff;font-weight:bold;border-bottom:1px solid #262b38;">08.00 WIB - Selesai</td></tr>
          <tr><td style="padding:8px 14px;color:#a89a7a;border-bottom:1px solid #262b38;">Lokasi</td><td style="padding:8px 14px;color:#ffffff;font-weight:bold;border-bottom:1px solid #262b38;">Mercure Hotel Karawang</td></tr>
          <tr><td style="padding:8px 14px;color:#a89a7a;border-bottom:1px solid #262b38;">Dresscode</td><td style="padding:8px 14px;color:#edd58c;font-weight:bold;border-bottom:1px solid #262b38;">Formal Attire</td></tr>
          <tr><td style="padding:8px 14px;color:#a89a7a;">Akomodasi</td><td style="padding:8px 14px;color:#ffffff;font-weight:bold;">{acc_label}</td></tr>
        </table>

        <!-- Outlook-safe Solid CTA Button -->
        <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 14px;">
          <tr>
            <td align="center" bgcolor="#c69a2f" style="background-color:#c69a2f;border-radius:999px;">
              <a href="{invite_url}" target="_blank" style="display:inline-block;padding:13px 30px;font-family:Arial,sans-serif;font-size:13px;font-weight:bold;letter-spacing:0.8px;color:#0b0d12;text-decoration:none;background-color:#c69a2f;border-radius:999px;">
                BUKA UNDANGAN &amp; ISI KEHADIRAN
              </a>
            </td>
          </tr>
        </table>

        <!-- Highlighted Direct Link Box -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;background-color:#1c212d;border:1.5px solid #c69a2f;border-radius:8px;">
          <tr>
            <td align="center" style="padding:11px 14px;font-family:Arial,sans-serif;font-size:12px;color:#d7ceb8;">
              Tombol tidak merespons? <strong style="color:#edd58c;">Klik atau salin tautan pribadi Anda:</strong><br/>
              <a href="{invite_url}" target="_blank" style="color:#ffd978;font-weight:bold;font-size:13px;word-break:break-all;text-decoration:underline;">{invite_url}</a>
            </td>
          </tr>
        </table>

        <!-- 3 Langkah Mudah -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;background-color:#1a1e28;border:1px solid #2b303d;border-radius:8px;">
          <tr>
            <td style="padding:14px 16px;font-family:Arial,sans-serif;font-size:12px;line-height:1.6;color:#d7ceb8;">
              <p style="margin:0 0 6px;color:#edd58c;font-weight:bold;">3 Langkah Mudah Sebelum Hadir:</p>
              1. <strong>Buka undangan</strong> melalui HP Anda (klik tombol emas atau link di atas).<br/>
              2. <strong>Isi Konfirmasi Kehadiran (RSVP)</strong> di dalam undangan.<br/>
              3. <strong>Simpan &amp; tunjukkan QR Tiket</strong> dari HP Anda saat registrasi di lokasi.
            </td>
          </tr>
        </table>

        <!-- Inline CID QR Code (Bukan Tiket Masuk / Buka dari Komputer ke HP) -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0;background-color:#12151d;border:1px dashed #c69a2f;border-radius:10px;">
          <tr>
            <td align="center" style="padding:16px;">
              <p style="margin:0 0 4px;font-family:Arial,sans-serif;font-size:10px;letter-spacing:1.5px;text-transform:uppercase;color:#f87171;font-weight:bold;">BUKAN TIKET MASUK</p>
              <p style="margin:0 0 10px;font-family:Arial,sans-serif;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#edd58c;font-weight:bold;">KHUSUS BUKA UNDANGAN DARI KOMPUTER KE HP</p>
              <img src="cid:qr-ticket" width="170" height="170" alt="QR Buka Undangan KNGREAT 2026" style="display:block;margin:0 auto;background-color:#ffffff;border:8px solid #ffffff;border-radius:8px;" />
              <p style="margin:10px 0 0;font-family:Arial,sans-serif;font-size:11px;color:#a89a7a;">
                Membuka email ini di PC/Laptop? Arahkan kamera HP Anda ke QR ini untuk membuka halaman undangan di HP (QR Tiket Masuk ada di dalam halaman undangan setelah RSVP).
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <tr>
      <td style="padding:14px 26px;background-color:#0e1016;border-top:1px solid #2b303d;font-family:Arial,sans-serif;font-size:11px;color:#8a8068;text-align:center;">
        Admin KNGREAT 2026 &mdash; Kalbe Nutritionals
      </td>
    </tr>
  </table>
</body>
</html>"""

    msg.set_content(text)
    msg.add_alternative(html, subtype="html")
    html_part = msg.get_payload()[1]
    html_part.add_related(
        qr_png_bytes,
        maintype="image",
        subtype="png",
        cid="qr-ticket",
        filename="qr-undangan-kngreat.png",
        disposition="inline",
    )
    return msg
