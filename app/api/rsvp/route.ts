import { nanoid } from "nanoid";
import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { buildRateLimitHeaders, consumeRateLimit, getClientIp } from "@/lib/security";

const rsvpSchema = z.object({
  token: z.string().min(1).max(64),
  attendance: z.enum(["HADIR", "TIDAK_HADIR", "DIWAKILKAN"]),
  guestCount: z.coerce.number().int().min(0).max(20).default(1),
  wish: z.string().trim().min(1, "Komentar wajib diisi.").max(1000),
  delegateNik: z.string().trim().max(10).optional().default(""),
  guestName: z.string().trim().max(120).optional(),
  guestDepartment: z.string().trim().max(120).optional(),
});

export async function POST(request: Request) {
  try {
    const clientIp = getClientIp(request);
    const rate = consumeRateLimit("rsvp-submit", clientIp, 15, 5 * 60 * 1000);
    if (rate.limited) {
      return NextResponse.json(
        {
          ok: false,
          error: `Terlalu banyak permintaan. Coba lagi dalam ${rate.retryAfterSec} detik.`,
        },
        {
          status: 429,
          headers: buildRateLimitHeaders(rate),
        },
      );
    }

    const parsed = rsvpSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? "Data tidak valid.",
        },
        { status: 400 },
      );
    }

    const { token, attendance, guestCount, wish, delegateNik, guestName, guestDepartment } =
      parsed.data;

    if (token === "preview") {
      return NextResponse.json({
        ok: true,
        preview: true,
        rsvp: {
          attendance,
          guestCount: attendance === "HADIR" ? Math.max(1, guestCount) : 0,
          wish,
          delegateNik: null,
        },
      });
    }

    const guest = await prisma.guest.findUnique({
      where: { token },
      select: {
        id: true,
        eventId: true,
        sessionId: true,
        invitedCount: true,
        event: { select: { title: true } },
      },
    });

    if (!guest) {
      return NextResponse.json(
        { ok: false, error: "Undangan tidak ditemukan." },
        { status: 404 },
      );
    }

    const isKngreat = guest.event.title.toUpperCase().includes("KNGREAT");
    const maxAllowed = isKngreat ? 1 : guest.invitedCount;

    if (isKngreat && attendance === "DIWAKILKAN") {
      return NextResponse.json(
        { ok: false, error: "Event ini tidak mendukung perwakilan." },
        { status: 400 },
      );
    }

    if (attendance === "HADIR") {
      if (guestCount < 1) {
        return NextResponse.json(
          { ok: false, error: "Jumlah tamu minimal 1 orang." },
          { status: 400 },
        );
      }
      if (guestCount > maxAllowed) {
        return NextResponse.json(
          {
            ok: false,
            error: `Maksimal kehadiran sesuai undangan adalah ${maxAllowed} orang.`,
          },
          { status: 400 },
        );
      }
    }

    if (attendance === "DIWAKILKAN") {
      if (!delegateNik) {
        return NextResponse.json(
          { ok: false, error: "NIK perwakilan wajib diisi." },
          { status: 400 },
        );
      }

      const used = await prisma.rsvp.findFirst({
        where: {
          delegateNik,
          attendance: "DIWAKILKAN",
          guestId: { not: guest.id },
        },
        select: { id: true },
      });

      if (used) {
        return NextResponse.json(
          {
            ok: false,
            error: `NIK ${delegateNik} sudah dipakai perwakilan lain.`,
          },
          { status: 409 },
        );
      }
    }

    let targetGuestId = guest.id;

    // Di luar production, token "demo" dengan parameter ?to=... dapat mensimulasikan tamu berdasarkan nama.
    // Di production, batasi agar endpoint publik tidak bisa membuat/menimpa data tamu lain melalui token "demo".
    if (process.env.NODE_ENV !== "production" && token === "demo" && guestName) {
      const existing = await prisma.guest.findFirst({
        where: {
          eventId: guest.eventId,
          name: { equals: guestName, mode: "insensitive" },
        },
        select: { id: true },
      });

      if (existing) {
        targetGuestId = existing.id;
        if (guestDepartment) {
          await prisma.guest.update({
            where: { id: existing.id },
            data: { department: guestDepartment },
          });
        }
      } else {
        const created = await prisma.guest.create({
          data: {
            eventId: guest.eventId,
            sessionId: guest.sessionId,
            token: nanoid(10),
            name: guestName,
            department: guestDepartment ?? null,
            invitedCount: maxAllowed,
          },
          select: { id: true },
        });
        targetGuestId = created.id;
      }
    }

    const existingRsvp = await prisma.rsvp.findUnique({
      where: { guestId: targetGuestId },
      select: { id: true },
    });

    const data = {
      attendance,
      guestCount: attendance === "HADIR" ? guestCount : 0,
      wish,
      delegateNik: attendance === "DIWAKILKAN" ? delegateNik : null,
    };

    await prisma.rsvp.upsert({
      where: { guestId: targetGuestId },
      update: data,
      create: { guestId: targetGuestId, ...data },
    });

    return NextResponse.json({
      ok: true,
      mode: existingRsvp ? "updated" : "created",
    });
  } catch (error) {
    console.error("[api/rsvp]", error);
    return NextResponse.json(
      { ok: false, error: "Terjadi kesalahan pada server." },
      { status: 500 },
    );
  }
}
