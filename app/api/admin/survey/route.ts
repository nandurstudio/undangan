import { NextResponse } from "next/server";

import { getAdminSessionFromCookies } from "@/lib/admin-auth";
import { decryptField } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";

function escapeCsv(value: string | number | null | undefined) {
  const s = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(request: Request) {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const activeEvent = await prisma.event.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true },
  });

  if (!activeEvent) {
    return NextResponse.json({
      ok: true,
      summary: {
        totalGuests: 0,
        totalResponses: 0,
        responseRate: 0,
        averages: {
          venueRating: 0,
          programRating: 0,
          cateringRating: 0,
          gimmickRating: 0,
          overallRating: 0,
        },
      },
      responses: [],
    });
  }

  const url = new URL(request.url);
  const query = (url.searchParams.get("q") ?? "").trim().toLowerCase();
  const format = url.searchParams.get("format");

  const [allGuests, rawResponses] = await Promise.all([
    prisma.guest.findMany({
      where: { eventId: activeEvent.id },
      select: { id: true, department: true },
    }),
    prisma.surveyResponse.findMany({
      where: { guest: { eventId: activeEvent.id } },
      orderBy: { updatedAt: "desc" },
      include: {
        guest: {
          select: {
            id: true,
            name: true,
            nik: true,
            department: true,
            token: true,
          },
        },
      },
    }),
  ]);

  const allowedDepts =
    session.role === "GROUP_ADMIN"
      ? new Set(session.departments.map((d) => d.trim().toLowerCase()))
      : null;

  const totalGuests = allowedDepts
    ? allGuests.filter((g) => {
        const dept = (decryptField(g.department) ?? "").trim().toLowerCase();
        return allowedDepts.has(dept);
      }).length
    : allGuests.length;

  const decrypted = rawResponses
    .map((r) => {
      const name = decryptField(r.guest.name) ?? "";
      const nik = decryptField(r.guest.nik);
      const department = decryptField(r.guest.department);
      return {
        id: r.id,
        guestId: r.guestId,
        token: r.guest.token,
        name,
        nik,
        department,
        venueRating: r.venueRating,
        programRating: r.programRating,
        cateringRating: r.cateringRating,
        gimmickRating: r.gimmickRating,
        overallRating: r.overallRating,
        impression: r.impression,
        improvement: r.improvement,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
      };
    })
    .filter((r) => {
      if (allowedDepts) {
        const dept = (r.department ?? "").trim().toLowerCase();
        if (!allowedDepts.has(dept)) return false;
      }
      if (!query) return true;
      return (
        r.name.toLowerCase().includes(query) ||
        (r.nik ?? "").toLowerCase().includes(query) ||
        (r.department ?? "").toLowerCase().includes(query) ||
        (r.impression ?? "").toLowerCase().includes(query) ||
        (r.improvement ?? "").toLowerCase().includes(query)
      );
    });

  const count = decrypted.length;
  const avg = (pick: (r: (typeof decrypted)[number]) => number) =>
    count === 0
      ? 0
      : Math.round((decrypted.reduce((s, r) => s + pick(r), 0) / count) * 100) / 100;

  if (format === "csv") {
    const header = [
      "Nama",
      "NIK",
      "Department",
      "1. Venue (1-5)",
      "2. Rangkaian Acara (1-5)",
      "3. Konsumsi (1-5)",
      "4. Gimmick (1-5)",
      "5. Keseluruhan (1-5)",
      "6. Kesan KN GREAT 2026",
      "7. Saran Improvement",
      "Waktu Submit",
    ];
    const lines = [
      header.map(escapeCsv).join(","),
      ...decrypted.map((r) =>
        [
          r.name,
          r.nik ?? "",
          r.department ?? "",
          r.venueRating,
          r.programRating,
          r.cateringRating,
          r.gimmickRating,
          r.overallRating,
          r.impression ?? "",
          r.improvement ?? "",
          r.updatedAt,
        ]
          .map(escapeCsv)
          .join(","),
      ),
    ];

    return new NextResponse("\uFEFF" + lines.join("\r\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="survey-kngreat-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  return NextResponse.json({
    ok: true,
    summary: {
      totalGuests,
      totalResponses: count,
      responseRate:
        totalGuests === 0 ? 0 : Math.round((count / totalGuests) * 1000) / 10,
      averages: {
        venueRating: avg((r) => r.venueRating),
        programRating: avg((r) => r.programRating),
        cateringRating: avg((r) => r.cateringRating),
        gimmickRating: avg((r) => r.gimmickRating),
        overallRating: avg((r) => r.overallRating),
      },
    },
    responses: decrypted,
  });
}
