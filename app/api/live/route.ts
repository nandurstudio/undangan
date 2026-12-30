import { NextResponse } from "next/server";

import { decryptField, isEncryptedValue } from "@/lib/crypto";
import { getLiveStats } from "@/lib/invitation";
import { prisma } from "@/lib/prisma";

function safePublicName(raw: string): string {
  const plain = decryptField(raw) ?? "";
  if (!isEncryptedValue(raw)) return plain;
  return plain
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => (w.length <= 2 ? `${w[0] ?? ""}*` : `${w[0]}${"*".repeat(Math.min(3, w.length - 1))}`))
    .join(" ");
}

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const event = await prisma.event.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        subtitle: true,
        hostNames: true,
        venue: true,
        eventDate: true,
      },
    });

    if (!event) {
      return NextResponse.json(
        { ok: false, error: "Event aktif tidak ditemukan." },
        { status: 404 },
      );
    }

    const [stats, recentCheckIns, recentWishes] = await Promise.all([
      getLiveStats(event.id),
      prisma.checkIn.findMany({
        where: { guest: { eventId: event.id } },
        orderBy: { checkedInAt: "desc" },
        take: 8,
        include: {
          guest: {
            select: {
              id: true,
              name: true,
              department: true,
            },
          },
        },
      }),
      prisma.rsvp.findMany({
        where: {
          guest: { eventId: event.id },
          wish: { not: null },
        },
        orderBy: { updatedAt: "desc" },
        take: 12,
        include: {
          guest: {
            select: {
              name: true,
              department: true,
            },
          },
        },
      }),
    ]);

    return NextResponse.json({
      ok: true,
      event: {
        ...event,
        eventDate: event.eventDate.toISOString(),
      },
      stats,
      recentCheckIns: recentCheckIns.map((c) => ({
        id: c.id,
        checkedInAt: c.checkedInAt.toISOString(),
        guestCount: c.guestCount,
        guest: {
          id: c.guest.id,
          name: safePublicName(c.guest.name),
          department: decryptField(c.guest.department),
        },
      })),
      recentWishes: recentWishes.map((w) => ({
        id: w.id,
        attendance: w.attendance,
        wish: w.wish,
        updatedAt: w.updatedAt.toISOString(),
        guest: {
          name: safePublicName(w.guest.name),
          department: decryptField(w.guest.department),
        },
      })),
    });
  } catch (error) {
    console.error("[api/live]", error);
    return NextResponse.json(
      { ok: false, error: "Gagal memuat data live display." },
      { status: 500 },
    );
  }
}
