import { NextResponse } from "next/server";
import { z } from "zod";

import { canAccessDepartment, getAdminSessionFromCookies } from "@/lib/admin-auth";
import { guestPayloadSchema } from "@/lib/admin-guest-schema";
import { CHECKIN_CATEGORIES } from "@/lib/checkin-categories";
import { normalizeGuestName } from "@/lib/name-normalize";
import { prisma } from "@/lib/prisma";

const uuidSchema = z.string().uuid("ID tamu tidak valid.");

const patchGuestSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("checkin"),
    category: z.enum(CHECKIN_CATEGORIES).default("ABSENSI"),
  }),
  z.object({
    action: z.literal("reset_checkin"),
    category: z.enum(CHECKIN_CATEGORIES).default("ABSENSI"),
  }),
  z.object({
    action: z.literal("mark_sent"),
    sentVia: z.string().trim().max(40).default("MANUAL"),
  }),
  z.object({
    action: z.literal("reset_sent"),
  }),
  guestPayloadSchema.extend({
    action: z.literal("update").default("update"),
  }),
]);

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

    const body = await request.json();
    const parsed = patchGuestSchema.safeParse({
      action: body?.action ?? "update",
      ...body,
    });
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." },
        { status: 400 },
      );
    }

    const guest = await prisma.guest.findUnique({
      where: { id },
      select: { id: true, department: true, rsvp: { select: { guestCount: true } } },
    });

    if (!guest) {
      return NextResponse.json(
        { ok: false, error: "Tamu tidak ditemukan." },
        { status: 404 },
      );
    }

    const isGroupAdminAllowedAction =
      parsed.data.action === "mark_sent" || parsed.data.action === "reset_sent";
    if (session.role === "GROUP_ADMIN" && !isGroupAdminAllowedAction) {
      return NextResponse.json(
        { ok: false, error: "Group Admin hanya diperbolehkan mengirim/menandai undangan." },
        { status: 403 },
      );
    }

    if (!canAccessDepartment(session, guest.department)) {
      return NextResponse.json(
        { ok: false, error: "Anda tidak memiliki akses ke departemen peserta ini." },
        { status: 403 },
      );
    }

    if (parsed.data.action === "checkin") {
      const count =
        guest.rsvp?.guestCount && guest.rsvp.guestCount > 0
          ? guest.rsvp.guestCount
          : 1;
      await prisma.checkIn.upsert({
        where: { guestId_category: { guestId: id, category: parsed.data.category } },
        update: { checkedInAt: new Date(), checkedInBy: session.label },
        create: {
          guestId: id,
          category: parsed.data.category,
          guestCount: count,
          checkedInBy: session.label,
        },
      });
      return NextResponse.json({ ok: true });
    }

    if (parsed.data.action === "reset_checkin") {
      await prisma.checkIn.deleteMany({
        where: { guestId: id, category: parsed.data.category },
      });
      return NextResponse.json({ ok: true });
    }

    if (parsed.data.action === "mark_sent") {
      await prisma.guest.update({
        where: { id },
        data: {
          sentAt: new Date(),
          sentVia: parsed.data.sentVia,
          sentCount: { increment: 1 },
        },
      });
      return NextResponse.json({ ok: true });
    }

    if (parsed.data.action === "reset_sent") {
      await prisma.guest.update({
        where: { id },
        data: {
          sentAt: null,
          sentVia: null,
          sentCount: 0,
        },
      });
      return NextResponse.json({ ok: true });
    }

    if (
      parsed.data.department !== undefined &&
      !canAccessDepartment(session, parsed.data.department)
    ) {
      return NextResponse.json(
        { ok: false, error: "Anda tidak dapat memindahkan peserta ke luar departemen Anda." },
        { status: 403 },
      );
    }

    await prisma.guest.update({
      where: { id },
      data: {
        nik: parsed.data.nik || null,
        name: normalizeGuestName(parsed.data.name),
        department: parsed.data.department || null,
        emailKantor: parsed.data.emailKantor?.toLowerCase() || null,
        emailPribadi: parsed.data.emailPribadi?.toLowerCase() || null,
        phone: parsed.data.phone || null,
        accommodation: parsed.data.accommodation || null,
        tag: parsed.data.tag,
        role: parsed.data.role,
        invitedCount: parsed.data.invitedCount,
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
    if (session.role === "GROUP_ADMIN") {
      return NextResponse.json(
        { ok: false, error: "Group Admin tidak diperbolehkan menghapus peserta." },
        { status: 403 },
      );
    }

    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json(
        { ok: false, error: "Format ID tamu tidak valid." },
        { status: 400 },
      );
    }

    const target = await prisma.guest.findUnique({
      where: { id },
      select: { department: true },
    });
    if (!target) {
      return NextResponse.json({ ok: false, error: "Tamu tidak ditemukan." }, { status: 404 });
    }
    if (!canAccessDepartment(session, target.department)) {
      return NextResponse.json(
        { ok: false, error: "Anda tidak memiliki akses menghapus peserta departemen ini." },
        { status: 403 },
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
