import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

import { getAuthSecretKey } from "@/lib/security";

export const SCANNER_COOKIE = "undangan_scanner_session";

export type ScannerSession = {
  eventId: string;
  operatorName: string;
};

function getSecretKey() {
  return getAuthSecretKey("dev-scanner-secret-change-in-production-32chars");
}

export async function signScannerSession(payload: ScannerSession) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(getSecretKey());
}

export async function verifyScannerSession(
  token: string | undefined,
): Promise<ScannerSession | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (typeof payload.eventId !== "string") return null;
    return {
      eventId: payload.eventId,
      operatorName:
        typeof payload.operatorName === "string" && payload.operatorName.trim()
          ? payload.operatorName.trim()
          : "Operator",
    };
  } catch {
    return null;
  }
}

export async function getScannerSessionFromCookies(): Promise<ScannerSession | null> {
  const store = await cookies();
  const token = store.get(SCANNER_COOKIE)?.value;
  return verifyScannerSession(token);
}
