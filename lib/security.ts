import { createHash, timingSafeEqual } from "node:crypto";

type RateBucketEntry = {
  count: number;
  resetAt: number;
};

const globalForRateLimit = globalThis as unknown as {
  __rateLimitStore?: Map<string, RateBucketEntry>;
};

const MAX_RATE_BUCKETS = 5000;

function getStore(): Map<string, RateBucketEntry> {
  if (!globalForRateLimit.__rateLimitStore) {
    globalForRateLimit.__rateLimitStore = new Map();
  }
  const store = globalForRateLimit.__rateLimitStore;
  if (store.size > MAX_RATE_BUCKETS) {
    const now = Date.now();
    for (const [k, entry] of store.entries()) {
      if (now >= entry.resetAt) {
        store.delete(k);
      }
    }
  }
  return store;
}

/**
 * Mengambil kunci rahasia JWT untuk sesi Admin/Scanner.
 * Fail-closed pada runtime production apabila AUTH_SESSION_SECRET belum diset (< 32 karakter).
 */
export function getAuthSecretKey(devFallback: string): Uint8Array {
  const configured = process.env.AUTH_SESSION_SECRET?.trim();
  if (configured && configured.length >= 32) {
    return new TextEncoder().encode(configured);
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "AUTH_SESSION_SECRET wajib diset minimal 32 karakter di production.",
    );
  }
  return new TextEncoder().encode(
    configured && configured.length >= 16 ? configured : devFallback,
  );
}

/**
 * Perbandingan string konstan-waktu menggunakan digest SHA-256 + crypto.timingSafeEqual.
 */
export function timingSafeEqualStrings(a: string, b: string): boolean {
  const digestA = createHash("sha256").update(a, "utf8").digest();
  const digestB = createHash("sha256").update(b, "utf8").digest();
  return timingSafeEqual(digestA, digestB);
}

/**
 * Ekstrak IP klien dari header proxy (Nginx X-Real-IP / X-Forwarded-For).
 */
export function getClientIp(request: Request): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "unknown";
}

/**
 * Cek apakah percobaan untuk (bucket, key) masih di bawah batas window.
 */
export function isRateLimited(
  bucket: string,
  key: string,
  maxAttempts = 5,
): { limited: boolean; retryAfterSec: number } {
  const store = getStore();
  const now = Date.now();
  const fullKey = `${bucket}:${key}`;
  const entry = store.get(fullKey);

  if (!entry || now >= entry.resetAt) {
    return { limited: false, retryAfterSec: 0 };
  }
  if (entry.count >= maxAttempts) {
    return {
      limited: true,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }
  return { limited: false, retryAfterSec: 0 };
}

/**
 * Catat percobaan gagal untuk rate limiting.
 */
export function recordFailedAttempt(
  bucket: string,
  key: string,
  windowMs = 15 * 60 * 1000,
): void {
  const store = getStore();
  const now = Date.now();
  const fullKey = `${bucket}:${key}`;
  const entry = store.get(fullKey);

  if (!entry || now >= entry.resetAt) {
    store.set(fullKey, { count: 1, resetAt: now + windowMs });
    return;
  }
  entry.count += 1;
}

/**
 * Reset counter rate limit setelah autentikasi berhasil.
 */
export function resetRateLimit(bucket: string, key: string): void {
  getStore().delete(`${bucket}:${key}`);
}

export type RateLimitQuotaResult = {
  limited: boolean;
  limit: number;
  remaining: number;
  resetSec: number;
  retryAfterSec: number;
};

/**
 * Menghasilkan header standar IETF RateLimit-* (plus Retry-After saat 429).
 */
export function buildRateLimitHeaders(
  rate: Pick<RateLimitQuotaResult, "limited" | "limit" | "remaining" | "resetSec" | "retryAfterSec">,
): Record<string, string> {
  const headers: Record<string, string> = {
    "RateLimit-Limit": String(rate.limit),
    "RateLimit-Remaining": String(rate.remaining),
    "RateLimit-Reset": String(rate.resetSec),
  };
  if (rate.limited && rate.retryAfterSec > 0) {
    headers["Retry-After"] = String(rate.retryAfterSec);
  }
  return headers;
}

/**
 * Rate limit berbasis kuota permintaan langsung dengan metadata lengkap untuk header RateLimit-*.
 */
export function consumeRateLimit(
  bucket: string,
  key: string,
  maxAttempts: number,
  windowMs: number,
): RateLimitQuotaResult {
  const store = getStore();
  const now = Date.now();
  const fullKey = `${bucket}:${key}`;
  const current = store.get(fullKey);

  if (!current || now >= current.resetAt) {
    const resetAt = now + windowMs;
    store.set(fullKey, { count: 1, resetAt });
    const resetSec = Math.max(1, Math.ceil(windowMs / 1000));
    return {
      limited: false,
      limit: maxAttempts,
      remaining: Math.max(0, maxAttempts - 1),
      resetSec,
      retryAfterSec: 0,
    };
  }

  const resetSec = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
  if (current.count >= maxAttempts) {
    return {
      limited: true,
      limit: maxAttempts,
      remaining: 0,
      resetSec,
      retryAfterSec: resetSec,
    };
  }

  current.count += 1;
  return {
    limited: false,
    limit: maxAttempts,
    remaining: Math.max(0, maxAttempts - current.count),
    resetSec,
    retryAfterSec: 0,
  };
}
