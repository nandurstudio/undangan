import { NextResponse } from "next/server";
import { z } from "zod";

import { getAdminSessionFromCookies } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

const updateDoorprizeSchema = z.object({
  description: z.string().trim().min(1, "Nama hadiah wajib diisi.").max(200).optional(),
  jumlah: z.coerce.number().int().min(1, "Jumlah pemenang minimal 1.").max(500).optional(),
  image: z.string().trim().max(500).optional().nullable(),
  sortOrder: z.coerce.number().int().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const doorprize = await prisma.doorprize.findUnique({
    where: { id },
    include: {
      _count: { select: { winners: true } },
      winners: {
        orderBy: { wonAt: "asc" },
        include: {
          guest: {
            select: {
              id: true,
              name: true,
              nik: true,
              department: true,
            },
          },
        },
      },
    },
  });

  if (!doorprize) {
    return NextResponse.json(
      { ok: false, error: "Doorprize tidak ditemukan." },
      { status: 404 },
    );
  }

  return NextResponse.json({ ok: true, doorprize });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getAdminSessionFromCookies();
    if (!session) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    if (session.role === "GROUP_ADMIN") {
      return NextResponse.json(
        { ok: false, error: "Anda tidak memiliki izin mengubah doorprize." },
        { status: 403 },
      );
    }

    const { id } = await context.params;
    const existing = await prisma.doorprize.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Doorprize tidak ditemukan." },
        { status: 404 },
      );
    }
    const body = await request.json();
    const parsed = updateDoorprizeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." },
        { status: 400 },
      );
    }

    if (existing.isClosed && parsed.data.jumlah !== undefined && parsed.data.jumlah !== existing.jumlah) {
      return NextResponse.json(
        { ok: false, error: "Kuota tidak dapat diubah karena doorprize sudah ditutup. Anda tetap dapat mengedit nama hadiah." },
        { status: 400 },
      );
    }

    const doorprize = await prisma.doorprize.update({
      where: { id },
      data: {
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(parsed.data.jumlah !== undefined ? { jumlah: parsed.data.jumlah } : {}),
        ...(parsed.data.image !== undefined ? { image: parsed.data.image || null } : {}),
        ...(parsed.data.sortOrder !== undefined ? { sortOrder: parsed.data.sortOrder } : {}),
      },
      include: {
        _count: { select: { winners: true } },
        winners: {
          orderBy: { wonAt: "asc" },
          include: {
            guest: {
              select: { id: true, name: true, nik: true, department: true },
            },
          },
        },
      },
    });

    return NextResponse.json({ ok: true, doorprize });
  } catch (error) {
    console.error("PATCH /api/admin/doorprizes/[id] error:", error);
    return NextResponse.json(
      { ok: false, error: "Gagal memperbarui doorprize." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getAdminSessionFromCookies();
    if (!session) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    if (session.role === "GROUP_ADMIN") {
      return NextResponse.json(
        { ok: false, error: "Anda tidak memiliki izin menghapus doorprize." },
        { status: 403 },
      );
    }

    const { id } = await context.params;
    await prisma.doorprize.delete({ where: { id } });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/doorprizes/[id] error:", error);
    return NextResponse.json(
      { ok: false, error: "Gagal menghapus doorprize." },
      { status: 500 },
    );
  }
}
