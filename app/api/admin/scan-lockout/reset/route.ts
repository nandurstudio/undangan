import { NextResponse } from "next/server";

import { getAdminSessionFromCookies } from "@/lib/admin-auth";
import { getClientIp, resetRateLimit } from "@/lib/security";

export async function POST(request: Request) {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  if (session.role !== "SUPERADMIN") {
    return NextResponse.json(
      { ok: false, error: "Hanya superadmin yang dapat membuka blokir scanner." },
      { status: 403 },
    );
  }

  resetRateLimit("scan-auth", getClientIp(request));
  return NextResponse.json({ ok: true });
}
