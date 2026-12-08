import { NextResponse } from "next/server";
import { z } from "zod";

import {
  ADMIN_COOKIE,
  getAdminSessionFromCookies,
  getExpectedAdminPasscode,
  signAdminSession,
} from "@/lib/admin-auth";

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

    if (parsed.data.passcode !== getExpectedAdminPasscode()) {
      return NextResponse.json(
        { ok: false, error: "Passcode admin salah." },
        { status: 401 },
      );
    }

    const jwt = await signAdminSession({
      role: "SUPERADMIN",
      label: "Admin KNGREAT",
    });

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
