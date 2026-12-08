import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

import { getAuthSecretKey } from "@/lib/security";

export const ADMIN_COOKIE = "undangan_admin_session";

export type AdminSession = {
  role: "SUPERADMIN";
  label: string;
};

function getSecretKey() {
  return getAuthSecretKey("dev-admin-secret-change-in-production-32chars");
}

export function getExpectedAdminPasscode() {
  const configured = process.env.ADMIN_PASSCODE?.trim();
  return configured && configured.length > 0 ? configured : "kngreat2026";
}

export async function signAdminSession(payload: AdminSession) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(getSecretKey());
}

export async function verifyAdminSession(
  token: string | undefined,
): Promise<AdminSession | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (payload.role !== "SUPERADMIN") return null;
    return {
      role: "SUPERADMIN",
      label: typeof payload.label === "string" ? payload.label : "Admin",
    };
  } catch {
    return null;
  }
}

export async function getAdminSessionFromCookies(): Promise<AdminSession | null> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE)?.value;
  return verifyAdminSession(token);
}
