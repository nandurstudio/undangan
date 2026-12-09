import { NextResponse } from "next/server";
import { z } from "zod";

import {
  ADMIN_COOKIE,
  getAdminSessionFromCookies,
  getExpectedAdminPasscode,
  signAdminSession,
  type AdminSession,
} from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import {
  getClientIp,
  isRateLimited,
  recordFailedAttempt,
  resetRateLimit,
  timingSafeEqualStrings,
} from "@/lib/security";

const loginSchema = z.object({
  passcode: z.string().trim().min(1, "Passcode wajib diisi.").max(100),
});

export async function GET() {
  const session = await getAdminSessionFromCookies();
  return NextResponse.json({
    ok: true,
    authenticated: Boolean(session),
  });
}

export async function POST(request: Request) {
  try {
    const clientIp = getClientIp(request);
    const rate = isRateLimited("admin-auth", clientIp, 5);
    if (rate.limited) {
      return NextResponse.json(
        {
          ok: false,
          error: `Terlalu banyak percobaan gagal. Coba lagi dalam ${rate.retryAfterSec} detik.`,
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
          error: parsed.error.issues[0]?.message ?? "Input tidak valid.",
        },
        { status: 400 },
      );
    }

    let sessionPayload: AdminSession | null = null;

    if (timingSafeEqualStrings(parsed.data.passcode, getExpectedAdminPasscode())) {
      sessionPayload = {
        role: "SUPERADMIN",
        label: "Nandang Duryat (Super Admin)",
        departments: [],
      };
    } else {
      const access = await prisma.adminAccess.findUnique({
        where: { passcode: parsed.data.passcode },
      });
      if (access && access.isActive) {
        sessionPayload = {
          role: access.role,
          label: access.name,
          departments: access.departments,
          accessId: access.id,
        };
      }
    }

    if (!sessionPayload) {
      recordFailedAttempt("admin-auth", clientIp);
      return NextResponse.json(
        { ok: false, error: "Passcode admin salah atau akun nonaktif." },
        { status: 401 },
      );
    }

    resetRateLimit("admin-auth", clientIp);

    const jwt = await signAdminSession(sessionPayload);

    const response = NextResponse.json({ ok: true });
    response.cookies.set(ADMIN_COOKIE, jwt, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return response;
  } catch (error) {
    console.error("[api/admin/auth]", error);
    return NextResponse.json(
      { ok: false, error: "Gagal memproses login admin." },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(ADMIN_COOKIE);
  return response;
}
