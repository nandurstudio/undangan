import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { DOORPRIZE_MANAGEMENT_EXCLUSION } from "@/lib/doorprize-exclusions";

export async function GET(request: Request) {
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
      AND: [
        DOORPRIZE_MANAGEMENT_EXCLUSION,
        {
          OR: [
        { name: { contains: q, mode: "insensitive" } },
        { nik: { contains: q, mode: "insensitive" } },
        { department: { contains: q, mode: "insensitive" } },
          ],
        },
      ],
    },
    orderBy: { name: "asc" },
    take: 8,
    select: {
      id: true,
      name: true,
      department: true,
      doorprizeWinner: {
        select: {
          doorprize: { select: { description: true } },
        },
      },
    },
  });

  return NextResponse.json({
    ok: true,
    suggestions: guests.map((guest) => ({
      id: guest.id,
      name: guest.name,
      department: guest.department,
      isWinner: Boolean(guest.doorprizeWinner),
      prize: guest.doorprizeWinner?.doorprize.description ?? null,
    })),
  });
}
