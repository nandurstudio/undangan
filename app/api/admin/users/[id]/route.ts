import { NextResponse } from "next/server";
import { z } from "zod";

import { getAdminSessionFromCookies } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

const uuidSchema = z.string().uuid("ID tidak valid.");

const patchAccessSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  role: z.enum(["SUPERADMIN", "PANITIA", "GROUP_ADMIN"]).optional(),
  departments: z.array(z.string().trim().min(1)).optional(),
  passcode: z.string().trim().min(4).max(50).optional(),
  isActive: z.boolean().optional(),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await getAdminSessionFromCookies();
    if (!session) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    if (session.role !== "SUPERADMIN") {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json({ ok: false, error: "ID tidak valid." }, { status: 400 });
    }

    const parsed = patchAccessSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." },
        { status: 400 },
      );
    }

    if (parsed.data.passcode) {
      const clash = await prisma.adminAccess.findFirst({
        where: { passcode: parsed.data.passcode, id: { not: id } },
        select: { id: true },
      });
      if (clash) {
        return NextResponse.json(
          { ok: false, error: "Passcode sudah digunakan admin lain." },
          { status: 409 },
        );
      }
    }

    await prisma.adminAccess.update({
      where: { id },
      data: parsed.data,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[api/admin/users PATCH]", error);
    return NextResponse.json(
      { ok: false, error: "Gagal memperbarui akses admin." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const session = await getAdminSessionFromCookies();
    if (!session) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    if (session.role !== "SUPERADMIN") {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json({ ok: false, error: "ID tidak valid." }, { status: 400 });
    }

    await prisma.adminAccess.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[api/admin/users DELETE]", error);
    return NextResponse.json(
      { ok: false, error: "Gagal menghapus akses admin." },
      { status: 500 },
    );
  }
}
