import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { DOORPRIZE_MANAGEMENT_EXCLUSION } from "@/lib/doorprize-exclusions";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() ?? "";

    if (q.length < 2) {
      return NextResponse.json({ ok: true, suggestions: [] });
    }

    const event = await prisma.event.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });

    if (!event) {
      return NextResponse.json({ ok: true, suggestions: [] });
    }

    const guests = await prisma.guest.findMany({
      where: {
        eventId: event.id,
        ...DOORPRIZE_MANAGEMENT_EXCLUSION,
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { nik: { contains: q, mode: "insensitive" } },
          { department: { contains: q, mode: "insensitive" } },
        ],
      },
      orderBy: { name: "asc" },
      take: 8,
      select: {
        id: true,
        name: true,
        department: true,
      },
    });
    const winners = guests.length
      ? await prisma.doorprizeWinner.findMany({
          where: { guestId: { in: guests.map((guest) => guest.id) } },
          select: {
            guestId: true,
            doorprize: { select: { description: true } },
          },
        })
      : [];
    const winnerByGuestId = new Map(
      winners.map((winner) => [winner.guestId, winner.doorprize.description]),
    );

    return NextResponse.json({
      ok: true,
      suggestions: guests.map((guest) => ({
        id: guest.id,
        name: guest.name,
        department: guest.department,
        isWinner: winnerByGuestId.has(guest.id),
        prize: winnerByGuestId.get(guest.id) ?? null,
      })),
    });
  } catch (error) {
    console.error("[api/doorprize/suggest]", error);
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Gagal memuat saran.",
      },
      { status: 500 },
    );
  }
}
