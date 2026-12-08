import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";

const uuidSchema = z.string().uuid();

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token")?.trim();
    const eventId = searchParams.get("eventId")?.trim();

    if (!token || !eventId || !uuidSchema.safeParse(eventId).success) {
      return NextResponse.json(
        { ok: false, error: "token dan eventId tidak valid" },
        { status: 400 },
      );
    }

    const [event, guest] = await Promise.all([
      prisma.event.findUnique({
        where: { id: eventId },
        select: { enabledQrCategories: true },
      }),
      prisma.guest.findUnique({
        where: { token },
        select: {
          checkIns: {
            orderBy: { category: "asc" },
            select: { category: true, checkedInAt: true },
          },
        },
      }),
    ]);

    const enabled = [...(event?.enabledQrCategories ?? ["ABSENSI"])].sort();
    const claims = (guest?.checkIns ?? []).map(
      (c) => `${c.category}:${c.checkedInAt.toISOString()}`,
    );

    const signature = JSON.stringify({ enabled, claims });

    return NextResponse.json({
      ok: true,
      signature,
    });
  } catch (error) {
    console.error("[api/invitation/state]", error);
    return NextResponse.json(
      { ok: false, error: "Gagal memeriksa status QR." },
      { status: 500 },
    );
  }
}
