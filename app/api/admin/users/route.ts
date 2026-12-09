import { NextResponse } from "next/server";
import { z } from "zod";

import { getAdminSessionFromCookies } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

const createAccessSchema = z.object({
  name: z.string().trim().min(2, "Nama admin/panitia wajib diisi.").max(100),
  role: z.enum(["SUPERADMIN", "PANITIA", "GROUP_ADMIN"]).default("GROUP_ADMIN"),
  departments: z.array(z.string().trim().min(1)).default([]),
  passcode: z
    .string()
    .trim()
    .min(4, "Passcode minimal 4 karakter.")
    .max(50),
  isActive: z.boolean().default(true),
});

export async function GET() {
  try {
    const session = await getAdminSessionFromCookies();
    if (!session) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    if (session.role !== "SUPERADMIN") {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    const [users, activeEvent] = await Promise.all([
      prisma.adminAccess.findMany({
        orderBy: [{ role: "asc" }, { name: "asc" }],
      }),
      prisma.event.findFirst({
        where: { isActive: true },
        orderBy: { createdAt: "desc" },
        select: { id: true },
      }),
    ]);

    const deptRows = activeEvent
      ? await prisma.guest.findMany({
          where: { eventId: activeEvent.id, department: { not: null } },
          distinct: ["department"],
          select: { department: true },
          orderBy: { department: "asc" },
        })
      : [];

    const departments = deptRows
      .map((r) => r.department?.trim() ?? "")
      .filter(Boolean);

    return NextResponse.json({
      ok: true,
      users: users.map((u) => ({
        id: u.id,
        name: u.name,
        role: u.role,
        departments: u.departments,
        passcode: u.passcode,
        isActive: u.isActive,
        createdAt: u.createdAt.toISOString(),
      })),
      departments,
    });
  } catch (error) {
    console.error("[api/admin/users GET]", error);
    return NextResponse.json(
      { ok: false, error: "Gagal memuat daftar akses admin." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getAdminSessionFromCookies();
    if (!session) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    if (session.role !== "SUPERADMIN") {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    const parsed = createAccessSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." },
        { status: 400 },
      );
    }

    const existing = await prisma.adminAccess.findUnique({
      where: { passcode: parsed.data.passcode },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { ok: false, error: "Passcode sudah digunakan admin lain. Gunakan passcode berbeda." },
        { status: 409 },
      );
    }

    const created = await prisma.adminAccess.create({
      data: {
        name: parsed.data.name,
        role: parsed.data.role,
        departments: parsed.data.departments,
        passcode: parsed.data.passcode,
        isActive: parsed.data.isActive,
      },
    });

    return NextResponse.json({ ok: true, user: created });
  } catch (error) {
    console.error("[api/admin/users POST]", error);
    return NextResponse.json(
      { ok: false, error: "Gagal menambahkan akses admin." },
      { status: 500 },
    );
  }
}
