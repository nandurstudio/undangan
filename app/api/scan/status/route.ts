import { NextResponse } from "next/server";

import { getLiveStats } from "@/lib/invitation";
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

    const [event, stats, recentCheckIns, searchResults] = await Promise.all([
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
            where: {
              eventId: session.eventId,
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { department: { contains: q, mode: "insensitive" } },
                { token: { equals: q, mode: "insensitive" } },
              ],
            },
            take: 8,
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
