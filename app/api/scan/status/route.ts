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

    const [event, stats, recentCheckIns, eventGuests] = await Promise.all([
      prisma.event.findUnique({
        where: { id: session.eventId },
        select: { enabledQrCategories: true },
      }),
      getLiveStats(session.eventId),
      prisma.checkIn.findMany({
        where: { guest: { eventId: session.eventId } },
        orderBy: { checkedInAt: "desc" },
        take: 12,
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

    return NextResponse.json({
      ok: true,
      enabledQrCategories: event?.enabledQrCategories ?? ["ABSENSI"],
      stats,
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
