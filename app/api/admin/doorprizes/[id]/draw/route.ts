import { randomInt } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getAdminSessionFromCookies } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { DOORPRIZE_MANAGEMENT_EXCLUSION } from "@/lib/doorprize-exclusions";

const drawSchema = z.object({
  eligibleMode: z.enum(["ALL", "CHECKED_IN", "RSVP_HADIR"]).default("ALL"),
  drawCount: z.coerce.number().int().min(1).max(500).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getAdminSessionFromCookies();
    if (!session) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    if (session.role === "GROUP_ADMIN") {
      return NextResponse.json(
        { ok: false, error: "Anda tidak memiliki izin mengundi doorprize." },
        { status: 403 },
      );
    }

    const { id } = await context.params;
    const rawBody = await request.json().catch(() => ({}));
    const parsed = drawSchema.safeParse(rawBody);
    const eligibleMode = parsed.success ? parsed.data.eligibleMode : "ALL";
    const requestedCount = parsed.success ? parsed.data.drawCount : undefined;

    const result = await prisma.$transaction(async (tx) => {
      const doorprize = await tx.doorprize.findUnique({
        where: { id },
        include: { _count: { select: { winners: true } } },
      });

      if (!doorprize) {
        return { error: "Doorprize tidak ditemukan.", status: 404 as const };
      }

      const remaining = doorprize.jumlah - doorprize._count.winners;
      if (remaining <= 0) {
        return { error: "Kuota pemenang doorprize sudah penuh.", status: 400 as const };
      }

      const eligibleGuests = await tx.guest.findMany({
        where: {
          eventId: doorprize.eventId,
          doorprizeWinner: null,
          ...DOORPRIZE_MANAGEMENT_EXCLUSION,
          ...(eligibleMode === "CHECKED_IN"
            ? { checkIns: { some: { category: "ABSENSI" } } }
            : {}),
          ...(eligibleMode === "RSVP_HADIR"
            ? { rsvp: { attendance: "HADIR" } }
            : {}),
        },
        select: {
          id: true,
          name: true,
          nik: true,
          department: true,
        },
      });

      if (eligibleGuests.length === 0) {
        return {
          error: "Tidak ada peserta yang memenuhi syarat untuk diundi.",
          status: 400 as const,
        };
      }

      // Fisher-Yates shuffle using crypto.randomInt
      const pool = [...eligibleGuests];
      for (let i = pool.length - 1; i > 0; i--) {
        const j = randomInt(0, i + 1);
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }

      const targetCount = requestedCount
        ? Math.min(remaining, requestedCount, pool.length)
        : Math.min(remaining, pool.length);
      const selected = pool.slice(0, targetCount);

      await tx.doorprizeWinner.createMany({
        data: selected.map((guest) => ({
          doorprizeId: doorprize.id,
          guestId: guest.id,
        })),
      });

      const isNowClosed = remaining - selected.length <= 0;

      const updated = await tx.doorprize.update({
        where: { id: doorprize.id },
        data: { isClosed: isNowClosed },
        include: {
          _count: { select: { winners: true } },
          winners: {
            orderBy: { wonAt: "asc" },
            include: {
              guest: {
                select: { id: true, name: true, nik: true, department: true },
              },
            },
          },
        },
      });

      return { doorprize: updated, newWinners: selected, status: 200 as const };
    });

    if ("error" in result) {
      return NextResponse.json(
        { ok: false, error: result.error },
        { status: result.status },
      );
    }

    return NextResponse.json({
      ok: true,
      doorprize: result.doorprize,
      newWinners: result.newWinners,
    });
  } catch (error) {
    console.error("POST /api/admin/doorprizes/[id]/draw error:", error);
    return NextResponse.json(
      { ok: false, error: "Gagal mengundi pemenang doorprize." },
      { status: 500 },
    );
  }
}
