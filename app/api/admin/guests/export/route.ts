import { NextResponse } from "next/server";

import { getAdminSessionFromCookies } from "@/lib/admin-auth";
import { parseGuestQueryParams, queryAllGuestsForExport } from "@/lib/admin-guests-query";
import { prisma } from "@/lib/prisma";
import { ROLE_META, TAG_META } from "@/components/admin/types";

function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function formatDateId(iso: string | null): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

export async function GET(request: Request) {
  try {
    const session = await getAdminSessionFromCookies();
    if (!session) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const activeEvent = await prisma.event.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });

    if (!activeEvent) {
      return new NextResponse("No active event", { status: 404 });
    }

    const reqUrl = new URL(request.url);
    const params = parseGuestQueryParams(reqUrl.searchParams);
    const allowedDepts =
      session.role !== "SUPERADMIN" && session.departments.length > 0
        ? session.departments
        : undefined;
    const guests = await queryAllGuestsForExport(activeEvent.id, params, allowedDepts);
    const origin = reqUrl.origin;

    const header = [
      "No",
      "NIK",
      "Nama",
      "Department",
      "Tag",
      "Role",
      "No WA",
      "Email Kantor",
      "Email Pribadi",
      "Bis / Akomodasi",
      "Status Kirim",
      "Dikirim Via",
      "Waktu Kirim",
      "Status Buka",
      "Jumlah Buka",
      "Pertama Dibuka",
      "RSVP",
      "Jumlah Hadir",
      "Ucapan",
      "Delegasi",
      "Check-in",
      "Waktu Check-in",
      "Link Undangan",
    ];

    const lines = [
      header.map(escapeCsvCell).join(","),
      ...guests.map((g, idx) =>
        [
          idx + 1,
          g.nik ?? "",
          g.name,
          g.department ?? "",
          TAG_META[g.tag]?.label ?? g.tag,
          ROLE_META[g.role]?.label ?? g.role,
          g.phone ?? "",
          g.emailKantor ?? "",
          g.emailPribadi ?? "",
          g.accommodation ?? "",
          g.sentAt ? `Terkirim (${g.sentCount}x)` : "Belum Kirim",
          g.sentVia ?? "",
          formatDateId(g.sentAt),
          g.firstOpenedAt ? "Sudah Dibuka" : "Belum Dibuka",
          g.openCount,
          formatDateId(g.firstOpenedAt),
          g.attendance,
          g.rsvpGuestCount,
          g.wish ?? "",
          g.delegateName ? `${g.delegateName}${g.delegateNik ? ` (${g.delegateNik})` : ""}` : "",
          g.checkedInAt ? "Sudah" : "Belum",
          formatDateId(g.checkedInAt),
          `${origin}/u/${g.token}`,
        ]
          .map(escapeCsvCell)
          .join(","),
      ),
    ];

    const csv = "\uFEFF" + lines.join("\r\n");
    const filename = `peserta-kngreat-${new Date().toISOString().slice(0, 10)}.csv`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[api/admin/guests/export GET]", error);
    return NextResponse.json(
      { ok: false, error: "Gagal export data tamu." },
      { status: 500 },
    );
  }
}
