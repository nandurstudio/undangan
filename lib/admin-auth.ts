import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

import { prisma } from "@/lib/prisma";
import { getAuthSecretKey } from "@/lib/security";

export const ADMIN_COOKIE = "undangan_admin_session";

export type AdminSessionRole = "SUPERADMIN" | "PANITIA" | "GROUP_ADMIN";

export type AdminSession = {
  role: AdminSessionRole;
  label: string;
  departments: string[];
  accessId?: string;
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
    const role = payload.role;
    if (role !== "SUPERADMIN" && role !== "PANITIA" && role !== "GROUP_ADMIN") {
      return null;
    }
    const departments = Array.isArray(payload.departments)
      ? payload.departments.filter((d): d is string => typeof d === "string" && d.trim().length > 0)
      : [];
    return {
      role,
      label: typeof payload.label === "string" ? payload.label : "Admin",
      departments,
      ...(typeof payload.accessId === "string" && payload.accessId.trim()
        ? { accessId: payload.accessId.trim() }
        : {}),
    };
  } catch {
    return null;
  }
}

export async function getAdminSessionFromCookies(): Promise<AdminSession | null> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE)?.value;
  const session = await verifyAdminSession(token);
  if (!session) return null;

  // Verifikasi ulang ke DB jika login berasal dari akun AdminAccess agar pencabutan akses berlaku seketika
  if (session.accessId) {
    const access = await prisma.adminAccess.findUnique({
      where: { id: session.accessId },
      select: { isActive: true, role: true, name: true, departments: true },
    });
    if (!access || !access.isActive) {
      return null;
    }
    return {
      role: access.role,
      label: access.name,
      departments: access.departments,
      accessId: session.accessId,
    };
  }

  return session;
}

export function canAccessDepartment(
  session: AdminSession,
  department: string | null | undefined,
): boolean {
  if (session.role === "SUPERADMIN") return true;
  if (session.role === "PANITIA" && session.departments.length === 0) return true;
  if (!department) return false;
  const target = department.trim().toLowerCase();
  return session.departments.some((d) => d.trim().toLowerCase() === target);
}
