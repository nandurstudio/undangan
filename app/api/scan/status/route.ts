import { NextResponse } from "next/server";

import { getLiveStats } from "@/lib/invitation";
import { matchesSearchQuery } from "@/lib/name-normalize";
import { prisma } from "@/lib/prisma";
import { getScannerSessionFromCookies } from "@/lib/scanner-auth";

export async function GET(request: Request) {
  try {
    const session = await getScannerSessionFromCookies();
    if (!session) {
      return NextResponse.json(
        { ok: false, error: "Unauthorized" },
        { status: 401 },
      );
    }

    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() ?? "";
    const rawPage = Number.parseInt(searchParams.get("page") ?? "1", 10);
    const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
    const rawPageSize = Number.parseInt(searchParams.get("pageSize") ?? "10", 10);
    const pageSize = [5, 10, 20, 50].includes(rawPageSize) ? rawPageSize : 10;

    const [event, stats, totalRecent, recentCheckIns, eventGuests] = await Promise.all([
      prisma.event.findUnique({
        where: { id: session.eventId },
        select: { enabledQrCategories: true },
      }),
      getLiveStats(session.eventId),
      prisma.checkIn.count({
        where: { guest: { eventId: session.eventId } },
      }),
      prisma.checkIn.findMany({
        where: { guest: { eventId: session.eventId } },
        orderBy: { checkedInAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          guest: {
            select: {
              id: true,
              name: true,
              department: true,
              token: true,
            },
          },
        },
      }),
      q.length >= 2
        ? prisma.guest.findMany({
            where: { eventId: session.eventId },
            orderBy: { name: "asc" },
            select: {
              id: true,
              name: true,
              department: true,
              token: true,
              rsvp: { select: { attendance: true } },
              checkIns: {
                select: { category: true, checkedInAt: true },
              },
            },
          })
        : Promise.resolve([]),
    ]);

    const searchResults =
      q.length >= 2
        ? eventGuests
            .filter((g) => matchesSearchQuery(q, g.name, g.department, g.token))
            .slice(0, 12)
        : [];

    const totalPages = Math.max(1, Math.ceil(totalRecent / pageSize));

    return NextResponse.json({
      ok: true,
      enabledQrCategories: event?.enabledQrCategories ?? ["ABSENSI"],
      stats,
      recentPagination: {
        page: Math.min(page, totalPages),
        pageSize,
        total: totalRecent,
        totalPages,
      },
      recentCheckIns: recentCheckIns.map((item) => ({
        id: item.id,
        category: item.category,
        checkedInAt: item.checkedInAt,
        checkedInBy: item.checkedInBy,
        guestCount: item.guestCount,
        guest: item.guest,
      })),
      searchResults: searchResults.map((g) => ({
        id: g.id,
        name: g.name,
        department: g.department,
        token: g.token,
        attendance: g.rsvp?.attendance ?? "MENUNGGU",
        claims: Object.fromEntries(
          g.checkIns.map((c) => [c.category, c.checkedInAt.toISOString()]),
        ),
      })),
    });
  } catch (error) {
    console.error("[api/scan/status]", error);
    return NextResponse.json(
      { ok: false, error: "Gagal memuat status scanner." },
      { status: 500 },
    );
  }
}
