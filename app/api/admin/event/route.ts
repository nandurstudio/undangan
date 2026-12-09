import { NextResponse } from "next/server";
import { z } from "zod";

import { getAdminSessionFromCookies } from "@/lib/admin-auth";
import { CHECKIN_CATEGORIES } from "@/lib/checkin-categories";
import { prisma } from "@/lib/prisma";

const updateEventSchema = z.object({
  title: z.string().trim().min(1, "Judul wajib diisi.").max(120).optional(),
  subtitle: z.string().trim().max(160).optional().nullable(),
  hostNames: z.string().trim().min(1, "Nama penyelenggara wajib diisi.").max(120).optional(),
  eventDate: z.string().min(1, "Tanggal & jam acara wajib diisi.").optional(),
  venue: z.string().trim().max(160).optional().nullable(),
  address: z.string().trim().max(300).optional().nullable(),
  scannerPin: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "PIN Scanner harus tepat 4 digit angka.")
    .optional(),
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

  return NextResponse.json({
    ok: true,
    event: {
      ...event,
      scannerPin: session.role === "GROUP_ADMIN" ? "" : event.scannerPin,
    },
  });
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

    let parsedDate: Date | undefined;
    if (parsed.data.eventDate !== undefined) {
      parsedDate = new Date(parsed.data.eventDate);
      if (Number.isNaN(parsedDate.getTime())) {
        return NextResponse.json(
          { ok: false, error: "Format tanggal tidak valid." },
          { status: 400 },
        );
      }
    }

    const updated = await prisma.event.update({
      where: { id: activeEvent.id },
      data: {
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.subtitle !== undefined ? { subtitle: parsed.data.subtitle || null } : {}),
        ...(parsed.data.hostNames !== undefined ? { hostNames: parsed.data.hostNames } : {}),
        ...(parsedDate !== undefined ? { eventDate: parsedDate } : {}),
        ...(parsed.data.venue !== undefined ? { venue: parsed.data.venue || null } : {}),
        ...(parsed.data.address !== undefined ? { address: parsed.data.address || null } : {}),
        ...(parsed.data.scannerPin !== undefined ? { scannerPin: parsed.data.scannerPin } : {}),
        ...(parsed.data.enabledQrCategories !== undefined
          ? { enabledQrCategories: parsed.data.enabledQrCategories }
          : {}),
        ...(parsed.data.quote !== undefined ? { quote: parsed.data.quote || null } : {}),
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
