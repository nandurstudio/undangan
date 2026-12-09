import { nanoid } from "nanoid";
import { NextResponse } from "next/server";

import { canAccessDepartment, getAdminSessionFromCookies } from "@/lib/admin-auth";
import { guestPayloadSchema } from "@/lib/admin-guest-schema";
import { parseGuestQueryParams, queryAdminGuests } from "@/lib/admin-guests-query";
import { normalizeGuestName } from "@/lib/name-normalize";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const session = await getAdminSessionFromCookies();
    if (!session) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const activeEvent = await prisma.event.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });

    if (!activeEvent) {
      return NextResponse.json({
        ok: true,
        guests: [],
        pagination: { page: 1, pageSize: 20, total: 0, totalPages: 1 },
        summary: {
          total: 0,
          hadir: 0,
          tidakHadir: 0,
          diwakilkan: 0,
          menunggu: 0,
          checkedIn: 0,
          sent: 0,
          notSent: 0,
          opened: 0,
          notOpened: 0,
          missingEmail: 0,
          missingWa: 0,
          picBis: 0,
          pic: 0,
          tagPeserta: 0,
          tagPanitia: 0,
        },
        serverTime: new Date().toISOString(),
      });
    }

    const { searchParams } = new URL(request.url);
    const params = parseGuestQueryParams(searchParams);
    const allowedDepts =
      session.role !== "SUPERADMIN" && session.departments.length > 0
        ? session.departments
        : undefined;
    const result = await queryAdminGuests(activeEvent.id, params, allowedDepts);

    return NextResponse.json({
      ok: true,
      ...result,
      serverTime: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[api/admin/guests GET]", error);
    return NextResponse.json(
      { ok: false, error: "Gagal mengambil daftar tamu." },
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

    if (session.role === "GROUP_ADMIN") {
      return NextResponse.json(
        { ok: false, error: "Group Admin hanya memiliki akses untuk menyebarkan undangan." },
        { status: 403 },
      );
    }

    const parsed = guestPayloadSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? "Data tamu tidak valid.",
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

    if (!canAccessDepartment(session, parsed.data.department)) {
      return NextResponse.json(
        {
          ok: false,
          error: `Anda hanya dapat menambahkan peserta untuk departemen: ${session.departments.join(", ")}.`,
        },
        { status: 403 },
      );
    }

    const created = await prisma.guest.create({
      data: {
        eventId: activeEvent.id,
        token: nanoid(10),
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

    return NextResponse.json({ ok: true, guest: created });
  } catch (error) {
    console.error("[api/admin/guests POST]", error);
    return NextResponse.json(
      { ok: false, error: "Gagal menambahkan tamu." },
      { status: 500 },
    );
  }
}
