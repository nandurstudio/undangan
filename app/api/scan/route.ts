import { NextResponse } from "next/server";
import { z } from "zod";

import {
  CATEGORY_META,
  CHECKIN_CATEGORIES,
  type CheckInCategoryType,
  normalizeCategory,
} from "@/lib/checkin-categories";
import { getLiveStats } from "@/lib/invitation";
import { prisma } from "@/lib/prisma";
import { getScannerSessionFromCookies } from "@/lib/scanner-auth";

const scanSchema = z.object({
  raw: z.string().trim().min(1, "QR Code atau token kosong.").max(512),
  category: z.enum(CHECKIN_CATEGORIES).optional(),
  action: z.enum(["checkin", "reopen"]).default("checkin"),
});

function extractTokenAndCategory(
  raw: string,
  fallbackCategory: CheckInCategoryType,
): { token: string; category: CheckInCategoryType } {
  const trimmed = raw.trim();

  try {
    const parsedUrl = trimmed.startsWith("http")
      ? new URL(trimmed)
      : new URL(trimmed, "http://localhost");
    const t = parsedUrl.searchParams.get("t");
    const c = parsedUrl.searchParams.get("c");
    const resolvedCategory = c ? normalizeCategory(c) : fallbackCategory;

    if (t && t.trim()) {
      return { token: t.trim(), category: resolvedCategory };
    }

    const match = parsedUrl.pathname.match(/\/u\/([^/?#]+)/);
    if (match?.[1]) {
      return {
        token: decodeURIComponent(match[1]).trim(),
        category: resolvedCategory,
      };
    }
  } catch {
    // Fallback to raw token
  }

  return { token: trimmed, category: fallbackCategory };
}

export async function POST(request: Request) {
  try {
    const session = await getScannerSessionFromCookies();
    if (!session) {
      return NextResponse.json(
        { ok: false, error: "Sesi scanner terkunci. Masukkan PIN terlebih dahulu." },
        { status: 401 },
      );
    }

    const parsed = scanSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? "Data scan tidak valid.",
        },
        { status: 400 },
      );
    }

    const fallbackCategory = parsed.data.category ?? "ABSENSI";
    const { token, category } = extractTokenAndCategory(
      parsed.data.raw,
      fallbackCategory,
    );

    const guest = await prisma.guest.findUnique({
      where: { token },
      include: {
        event: {
          select: { id: true, title: true, enabledQrCategories: true },
        },
        rsvp: { select: { attendance: true, guestCount: true } },
        checkIns: { where: { category }, take: 1 },
      },
    });

    if (!guest) {
      return NextResponse.json(
        { ok: false, error: `Tiket dengan token "${token}" tidak ditemukan.` },
        { status: 404 },
      );
    }

    // Mitigasi Reopen oleh panitia
    if (parsed.data.action === "reopen") {
      await prisma.checkIn.deleteMany({
        where: { guestId: guest.id, category },
      });
      const stats = await getLiveStats(guest.eventId);
      return NextResponse.json({
        ok: true,
        status: "reopened",
        category,
        guest: {
          id: guest.id,
          token: guest.token,
          name: guest.name,
          department: guest.department,
          attendance: guest.rsvp?.attendance ?? "MENUNGGU",
        },
        stats,
      });
    }

    if (!guest.event.enabledQrCategories.includes(category)) {
      return NextResponse.json(
        {
          ok: false,
          error: `QR ${CATEGORY_META[category].label} belum dibuka oleh Admin.`,
        },
        { status: 403 },
      );
    }

    if (guest.checkIns.length > 0) {
      const existingCheckIn = guest.checkIns[0];
      const stats = await getLiveStats(guest.eventId);

      return NextResponse.json({
        ok: true,
        status: "already_checked_in",
        category,
        guest: {
          id: guest.id,
          token: guest.token,
          name: guest.name,
          department: guest.department,
          attendance: guest.rsvp?.attendance ?? "MENUNGGU",
        },
        checkIn: {
          checkedInAt: existingCheckIn.checkedInAt,
          checkedInBy: existingCheckIn.checkedInBy,
          guestCount: existingCheckIn.guestCount,
        },
        stats,
      });
    }

    const count =
      guest.rsvp?.guestCount && guest.rsvp.guestCount > 0
        ? guest.rsvp.guestCount
        : 1;

    const checkIn = await prisma.checkIn.create({
      data: {
        guestId: guest.id,
        category,
        guestCount: count,
        checkedInBy: session.operatorName,
      },
    });

    const stats = await getLiveStats(guest.eventId);

    return NextResponse.json({
      ok: true,
      status: "checked_in",
      category,
      guest: {
        id: guest.id,
        token: guest.token,
        name: guest.name,
        department: guest.department,
        attendance: guest.rsvp?.attendance ?? "MENUNGGU",
      },
      checkIn: {
        checkedInAt: checkIn.checkedInAt,
        checkedInBy: checkIn.checkedInBy,
        guestCount: checkIn.guestCount,
      },
      stats,
    });
  } catch (error) {
    console.error("[api/scan]", error);
    return NextResponse.json(
      { ok: false, error: "Terjadi kesalahan saat memproses check-in." },
      { status: 500 },
    );
  }
}
