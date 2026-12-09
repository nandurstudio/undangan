import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { consumeRateLimit, getClientIp } from "@/lib/security";

const openSchema = z.object({
  token: z.string().trim().min(1).max(64),
});

export async function POST(request: Request) {
  try {
    const parsed = openSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const { token } = parsed.data;
    if (token === "demo" || token === "preview") {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const clientIp = getClientIp(request);
    const rate = consumeRateLimit("invite-open", `${clientIp}:${token}`, 10, 60 * 1000);
    if (rate.limited) {
      return NextResponse.json({ ok: true, throttled: true });
    }

    const guest = await prisma.guest.findUnique({
      where: { token },
      select: { id: true, firstOpenedAt: true },
    });

    if (!guest) {
      return NextResponse.json({ ok: false }, { status: 404 });
    }

    const now = new Date();
    await prisma.guest.update({
      where: { id: guest.id },
      data: {
        ...(guest.firstOpenedAt ? {} : { firstOpenedAt: now }),
        lastOpenedAt: now,
        openCount: { increment: 1 },
      },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[api/invitation/open POST]", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
