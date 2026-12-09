import { nanoid } from "nanoid";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getAdminSessionFromCookies } from "@/lib/admin-auth";
import { normalizeGuestName } from "@/lib/name-normalize";
import { prisma } from "@/lib/prisma";

const createGuestSchema = z.object({
  name: z.string().trim().min(1, "Nama tamu wajib diisi.").max(120),
  department: z.string().trim().max(120).optional().default(""),
  phone: z.string().trim().max(32).optional().default(""),
  accommodation: z.string().trim().max(160).optional().default(""),
  invitedCount: z.coerce.number().int().min(1).max(20).default(1),
});

export async function GET() {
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
      return NextResponse.json({ ok: true, guests: [] });
    }

    const guests = await prisma.guest.findMany({
      where: { eventId: activeEvent.id },
      orderBy: { createdAt: "desc" },
      include: {
        rsvp: {
          select: {
            attendance: true,
            guestCount: true,
            wish: true,
            updatedAt: true,
          },
        },
        checkIns: {
          orderBy: { checkedInAt: "desc" },
          select: {
            id: true,
            category: true,
            guestCount: true,
            checkedInAt: true,
            checkedInBy: true,
          },
        },
      },
    });

    return NextResponse.json({
      ok: true,
      guests: guests.map((g) => {
        const absensi = g.checkIns.find((c) => c.category === "ABSENSI");
        return {
          id: g.id,
          token: g.token,
          name: g.name,
          department: g.department,
          phone: g.phone,
          accommodation: g.accommodation,
          invitedCount: g.invitedCount,
          firstOpenedAt: g.firstOpenedAt?.toISOString() ?? null,
          lastOpenedAt: g.lastOpenedAt?.toISOString() ?? null,
          openCount: g.openCount,
          attendance: g.rsvp?.attendance ?? "MENUNGGU",
          rsvpGuestCount: g.rsvp?.guestCount ?? 0,
          wish: g.rsvp?.wish ?? null,
          checkedInAt: absensi?.checkedInAt ?? null,
          checkedInBy: absensi?.checkedInBy ?? null,
          claims: Object.fromEntries(
            g.checkIns.map((c) => [c.category, c.checkedInAt.toISOString()]),
          ),
        };
      }),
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

    const parsed = createGuestSchema.safeParse(await request.json());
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

    const created = await prisma.guest.create({
      data: {
        eventId: activeEvent.id,
        token: nanoid(10),
        name: normalizeGuestName(parsed.data.name),
        department: parsed.data.department || null,
        phone: parsed.data.phone || null,
        accommodation: parsed.data.accommodation || null,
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
