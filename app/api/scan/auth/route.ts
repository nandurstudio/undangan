import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import {
  getScannerSessionFromCookies,
  SCANNER_COOKIE,
  signScannerSession,
} from "@/lib/scanner-auth";
import {
  getClientIp,
  isRateLimited,
  recordFailedAttempt,
  resetRateLimit,
  timingSafeEqualStrings,
} from "@/lib/security";

const loginSchema = z.object({
  pin: z.string().trim().regex(/^\d{4}$/, "PIN harus 4 digit angka."),
  operatorName: z.string().trim().max(60).optional().default("Operator"),
});

export async function GET() {
  const session = await getScannerSessionFromCookies();
  if (!session) {
    return NextResponse.json({ ok: true, authenticated: false });
  }
  return NextResponse.json({
    ok: true,
    authenticated: true,
    operatorName: session.operatorName,
    eventId: session.eventId,
  });
}

export async function POST(request: Request) {
  try {
    const clientIp = getClientIp(request);
    const rate = isRateLimited("scan-auth", clientIp, 5);
    if (rate.limited) {
      return NextResponse.json(
        {
          ok: false,
          error: `Terlalu banyak percobaan PIN salah. Coba lagi dalam ${rate.retryAfterSec} detik.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSec) },
        },
      );
    }

    const parsed = loginSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? "Format PIN tidak valid.",
        },
        { status: 400 },
      );
    }

    const { pin, operatorName } = parsed.data;
    const activeEvent = await prisma.event.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      select: { id: true, scannerPin: true },
    });

    if (!activeEvent) {
      return NextResponse.json(
        { ok: false, error: "Belum ada event aktif." },
        { status: 404 },
      );
    }

    const expectedPin = activeEvent.scannerPin || "1234";
    if (!timingSafeEqualStrings(pin, expectedPin)) {
      recordFailedAttempt("scan-auth", clientIp, 30 * 60 * 1000);
      return NextResponse.json(
        { ok: false, error: "PIN salah. Silakan coba lagi." },
        { status: 401 },
      );
    }

    resetRateLimit("scan-auth", clientIp);

    const cleanOperator = operatorName.trim() || "Operator";
    const jwt = await signScannerSession({
      eventId: activeEvent.id,
      operatorName: cleanOperator,
    });

    const response = NextResponse.json({
      ok: true,
      operatorName: cleanOperator,
      eventId: activeEvent.id,
    });

    response.cookies.set(SCANNER_COOKIE, jwt, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return response;
  } catch (error) {
    console.error("[api/scan/auth]", error);
    return NextResponse.json(
      { ok: false, error: "Gagal memverifikasi PIN." },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SCANNER_COOKIE);
  return response;
}
