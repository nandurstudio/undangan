import { NextResponse } from "next/server";
import { z } from "zod";

import { getAdminSessionFromCookies } from "@/lib/admin-auth";
import { CHECKIN_CATEGORIES } from "@/lib/checkin-categories";
import { prisma } from "@/lib/prisma";

const updateEventSchema = z.object({
  title: z.string().trim().min(1, "Judul wajib diisi.").max(120),
  subtitle: z.string().trim().max(160).optional().nullable(),
  hostNames: z.string().trim().min(1, "Nama penyelenggara wajib diisi.").max(120),
  eventDate: z.string().min(1, "Tanggal & jam acara wajib diisi."),
  venue: z.string().trim().max(160).optional().nullable(),
  address: z.string().trim().max(300).optional().nullable(),
  scannerPin: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "PIN Scanner harus tepat 4 digit angka."),
  enabledQrCategories: z.array(z.enum(CHECKIN_CATEGORIES)).optional(),
  quote: z.string().trim().max(500).optional().nullable(),
});

export async function GET() {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const event = await prisma.event.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    include: { venues: { orderBy: { sortOrder: "asc" } } },
  });

  if (!event) {
    return NextResponse.json(
      { ok: false, error: "Event aktif tidak ditemukan." },
      { status: 404 },
    );
  }

  return NextResponse.json({ ok: true, event });
}

export async function PATCH(request: Request) {
  try {
    const session = await getAdminSessionFromCookies();
    if (!session) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    if (session.role !== "SUPERADMIN") {
      return NextResponse.json(
        { ok: false, error: "Hanya Super Admin yang dapat mengubah pengaturan acara." },
        { status: 403 },
      );
    }

    const parsed = updateEventSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? "Data event tidak valid.",
        },
        { status: 400 },
      );
    }

    const activeEvent = await prisma.event.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });

    if (!activeEvent) {
      return NextResponse.json(
        { ok: false, error: "Event aktif tidak ditemukan." },
        { status: 404 },
      );
    }

    const parsedDate = new Date(parsed.data.eventDate);
    if (Number.isNaN(parsedDate.getTime())) {
      return NextResponse.json(
        { ok: false, error: "Format tanggal tidak valid." },
        { status: 400 },
      );
    }

    const updated = await prisma.event.update({
      where: { id: activeEvent.id },
      data: {
        title: parsed.data.title,
        subtitle: parsed.data.subtitle || null,
        hostNames: parsed.data.hostNames,
        eventDate: parsedDate,
        venue: parsed.data.venue || null,
        address: parsed.data.address || null,
        scannerPin: parsed.data.scannerPin,
        ...(parsed.data.enabledQrCategories
          ? { enabledQrCategories: parsed.data.enabledQrCategories }
          : {}),
        quote: parsed.data.quote || null,
      },
    });

    return NextResponse.json({ ok: true, event: updated });
  } catch (error) {
    console.error("[api/admin/event]", error);
    return NextResponse.json(
      { ok: false, error: "Gagal menyimpan pengaturan event." },
      { status: 500 },
    );
  }
}
