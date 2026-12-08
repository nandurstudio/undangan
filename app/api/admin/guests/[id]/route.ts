import { NextResponse } from "next/server";
import { z } from "zod";

import { getAdminSessionFromCookies } from "@/lib/admin-auth";
import { CHECKIN_CATEGORIES } from "@/lib/checkin-categories";
import { prisma } from "@/lib/prisma";

const uuidSchema = z.string().uuid("ID tamu tidak valid.");

const patchGuestSchema = z.object({
  action: z.enum(["update", "checkin", "reset_checkin"]).default("update"),
  category: z.enum(CHECKIN_CATEGORIES).default("ABSENSI"),
  name: z.string().trim().min(1).max(120).optional(),
  department: z.string().trim().max(120).optional().nullable(),
  phone: z.string().trim().max(32).optional().nullable(),
  accommodation: z.string().trim().max(160).optional().nullable(),
  invitedCount: z.coerce.number().int().min(1).max(20).optional(),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await getAdminSessionFromCookies();
    if (!session) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json(
        { ok: false, error: "Format ID tamu tidak valid." },
        { status: 400 },
      );
    }
    const parsed = patchGuestSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." },
        { status: 400 },
      );
    }

    const guest = await prisma.guest.findUnique({
      where: { id },
      select: { id: true, rsvp: { select: { guestCount: true } } },
    });

    if (!guest) {
      return NextResponse.json(
        { ok: false, error: "Tamu tidak ditemukan." },
        { status: 404 },
      );
    }

    const { action, category } = parsed.data;

    if (action === "checkin") {
      const count =
        guest.rsvp?.guestCount && guest.rsvp.guestCount > 0
          ? guest.rsvp.guestCount
          : 1;
      await prisma.checkIn.upsert({
        where: { guestId_category: { guestId: id, category } },
        update: { checkedInAt: new Date(), checkedInBy: session.label },
        create: {
          guestId: id,
          category,
          guestCount: count,
          checkedInBy: session.label,
        },
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "reset_checkin") {
      await prisma.checkIn.deleteMany({ where: { guestId: id, category } });
      return NextResponse.json({ ok: true });
    }

    await prisma.guest.update({
      where: { id },
      data: {
        ...(parsed.data.name ? { name: parsed.data.name } : {}),
        ...(parsed.data.department !== undefined
          ? { department: parsed.data.department || null }
          : {}),
        ...(parsed.data.phone !== undefined
          ? { phone: parsed.data.phone || null }
          : {}),
        ...(parsed.data.accommodation !== undefined
          ? { accommodation: parsed.data.accommodation || null }
          : {}),
        ...(parsed.data.invitedCount !== undefined
          ? { invitedCount: parsed.data.invitedCount }
          : {}),
      },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[api/admin/guests PATCH]", error);
    return NextResponse.json(
      { ok: false, error: "Gagal memperbarui data tamu." },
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

    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json(
        { ok: false, error: "Format ID tamu tidak valid." },
        { status: 400 },
      );
    }
    await prisma.guest.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[api/admin/guests DELETE]", error);
    return NextResponse.json(
      { ok: false, error: "Gagal menghapus tamu." },
      { status: 500 },
    );
  }
}
