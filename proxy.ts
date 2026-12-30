import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import {
  buildRateLimitHeaders,
  consumeRateLimit,
  getClientIp,
} from "@/lib/security";

type RatePolicy = {
  bucket: string;
  limit: number;
  windowMs: number;
};

const WINDOW_60S = 60 * 1000;

function resolveApiRatePolicy(pathname: string, method: string): RatePolicy {
  const upperMethod = method.toUpperCase();
  const isAuthSubmit =
    upperMethod === "POST" &&
    (pathname === "/api/admin/auth" || pathname === "/api/scan/auth");

  if (isAuthSubmit) {
    return { bucket: "api-auth", limit: 20, windowMs: WINDOW_60S };
  }

  if (
    upperMethod === "POST" &&
    (pathname === "/api/survey" ||
      pathname === "/api/rsvp" ||
      pathname === "/api/invitation/open")
  ) {
    return { bucket: "api-public-write", limit: 60, windowMs: WINDOW_60S };
  }

  if (pathname.startsWith("/api/admin/") || pathname.startsWith("/api/scan")) {
    return { bucket: "api-ops", limit: 180, windowMs: WINDOW_60S };
  }

  return { bucket: "api-read", limit: 300, windowMs: WINDOW_60S };
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const clientIp = getClientIp(request);
  const policy = resolveApiRatePolicy(pathname, request.method);
  const rate = consumeRateLimit(
    policy.bucket,
    clientIp,
    policy.limit,
    policy.windowMs,
  );
  const rateHeaders = buildRateLimitHeaders(rate);

  if (rate.limited) {
    return NextResponse.json(
      {
        ok: false,
        error: `Terlalu banyak permintaan. Silakan coba lagi dalam ${rate.retryAfterSec} detik.`,
      },
      {
        status: 429,
        headers: rateHeaders,
      },
    );
  }

  const response = NextResponse.next();
  for (const [key, value] of Object.entries(rateHeaders)) {
    response.headers.set(key, value);
  }
  return response;
}

export const config = {
  matcher: ["/api/:path*"],
};
