import { NextResponse } from "next/server";
import { z } from "zod";

import {
  CATEGORY_META,
  CHECKIN_CATEGORIES,
  type CheckInCategoryType,
  normalizeCategory,
} from "@/lib/checkin-categories";
import { getLiveStats } from "@/lib/invitation";
import {
  normalizeSearchKey,
  safeDecodeUriComponent,
} from "@/lib/name-normalize";
import { prisma } from "@/lib/prisma";
import { getScannerSessionFromCookies } from "@/lib/scanner-auth";

const scanSchema = z.object({
  raw: z.string().trim().min(1, "QR Code atau token kosong.").max(1024),
  category: z.enum(CHECKIN_CATEGORIES).optional(),
  action: z.enum(["checkin", "reopen"]).default("checkin"),
});

function extractTokenAndCategory(
  raw: string,
  fallbackCategory: CheckInCategoryType,
): { token: string; category: CheckInCategoryType; isUrl: boolean; fromEmailQr: boolean; toName?: string } {
  const trimmed = raw.trim().replace(/^["']+|["']+$/g, "").trim();

  if (trimmed.startsWith("KNGREAT:")) {
    const [, kToken = "", kCat] = trimmed.split(":");
    if (kToken.trim()) {
      return {
        token: kToken.trim(),
        category: kCat ? normalizeCategory(kCat) : fallbackCategory,
        isUrl: false,
        fromEmailQr: false,
      };
    }
  }

  try {
    const parsedUrl = trimmed.startsWith("http")
      ? new URL(trimmed)
      : new URL(trimmed, "http://localhost");
    const t = parsedUrl.searchParams.get("t");
    const c = parsedUrl.searchParams.get("c");
    const fromEmailQr = parsedUrl.searchParams.get("src") === "email";
    const rawTo = parsedUrl.searchParams.get("to");
    const toName = rawTo ? safeDecodeUriComponent(rawTo).trim() : undefined;
    const resolvedCategory = c ? normalizeCategory(c) : fallbackCategory;

    if (t && t.trim()) {
      return {
        token: safeDecodeUriComponent(t).trim(),
        category: resolvedCategory,
        isUrl: true,
        fromEmailQr,
        toName,
      };
    }

    const match = parsedUrl.pathname.match(/\/u\/([^/?#]+)/);
    if (match?.[1]) {
      return {
        token: safeDecodeUriComponent(match[1]).trim(),
        category: resolvedCategory,
        isUrl: true,
        fromEmailQr,
        toName,
      };
    }
  } catch {
    // Fallback to raw token
  }

  return { token: trimmed, category: fallbackCategory, isUrl: false, fromEmailQr: false };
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
    const { token, category, isUrl, fromEmailQr, toName } = extractTokenAndCategory(
      parsed.data.raw,
      fallbackCategory,
    );

    const guestInclude = {
      event: {
        select: { id: true, title: true, enabledQrCategories: true },
      },
      rsvp: { select: { attendance: true, guestCount: true } },
      checkIns: { where: { category }, take: 1 },
    } as const;

    let guest = await prisma.guest.findUnique({
      where: { token },
      include: guestInclude,
    });

    if (token === "demo" && fromEmailQr && toName) {
      const normalizedTo = normalizeSearchKey(toName);
      if (normalizedTo.length >= 2) {
        const candidates = await prisma.guest.findMany({
          where: { eventId: session.eventId },
          include: guestInclude,
        });
        const matched = candidates.find(
          (c) => normalizeSearchKey(c.name) === normalizedTo,
        );
        if (matched) guest = matched;
      }
    }

    if (!guest) {
      guest = await prisma.guest.findFirst({
        where: {
          eventId: session.eventId,
          token: { equals: token, mode: "insensitive" },
        },
        include: guestInclude,
      });
    }

    if (!guest && !isUrl) {
      const normalizedInput = normalizeSearchKey(token);
      if (normalizedInput.length >= 2) {
        const candidates = await prisma.guest.findMany({
          where: { eventId: session.eventId },
          include: guestInclude,
        });
        const exactMatches = candidates.filter(
          (c) => normalizeSearchKey(c.name) === normalizedInput,
        );
        if (exactMatches.length === 1) {
          guest = exactMatches[0];
        } else if (exactMatches.length > 1) {
          return NextResponse.json(
            {
              ok: false,
              error: `Ditemukan ${exactMatches.length} tamu bernama "${token}". Gunakan pencarian manual untuk memilih peserta.`,
            },
            { status: 409 },
          );
        }
      }
    }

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
