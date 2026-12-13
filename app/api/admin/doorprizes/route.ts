import { NextResponse } from "next/server";
import { z } from "zod";

import { getAdminSessionFromCookies } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

const createDoorprizeSchema = z.object({
  description: z.string().trim().min(1, "Nama hadiah wajib diisi.").max(200),
  jumlah: z.coerce.number().int().min(1, "Jumlah pemenang minimal 1.").max(500),
  image: z.string().trim().max(500).optional().nullable(),
  sortOrder: z.coerce.number().int().optional(),
});

export async function GET() {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const event = await prisma.event.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true },
  });

  if (!event) {
    return NextResponse.json(
      { ok: false, error: "Event aktif tidak ditemukan." },
      { status: 404 },
    );
  }

  const doorprizes = await prisma.doorprize.findMany({
    where: { eventId: event.id },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      _count: {
        select: { winners: true },
      },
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

  return NextResponse.json({ ok: true, eventTitle: event.title, doorprizes });
}

export async function POST(request: Request) {
  try {
    const session = await getAdminSessionFromCookies();
    if (!session) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    if (session.role === "GROUP_ADMIN") {
      return NextResponse.json(
        { ok: false, error: "Anda tidak memiliki izin menambah doorprize." },
        { status: 403 },
      );
    }

    const body = await request.json();
    const parsed = createDoorprizeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." },
        { status: 400 },
      );
    }

    const event = await prisma.event.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });

    if (!event) {
      return NextResponse.json(
        { ok: false, error: "Event aktif tidak ditemukan." },
        { status: 404 },
      );
    }

    const count = await prisma.doorprize.count({ where: { eventId: event.id } });

    const doorprize = await prisma.doorprize.create({
      data: {
        eventId: event.id,
        description: parsed.data.description,
        jumlah: parsed.data.jumlah,
        image: parsed.data.image || null,
        sortOrder: parsed.data.sortOrder ?? count,
      },
      include: {
        _count: { select: { winners: true } },
        winners: true,
      },
    });

    return NextResponse.json({ ok: true, doorprize }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/doorprizes error:", error);
    return NextResponse.json(
      { ok: false, error: "Gagal menyimpan doorprize." },
      { status: 500 },
    );
  }
}
