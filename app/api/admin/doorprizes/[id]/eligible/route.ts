import { NextResponse } from "next/server";

import { getAdminSessionFromCookies } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { DOORPRIZE_MANAGEMENT_EXCLUSION } from "@/lib/doorprize-exclusions";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const eligibleMode = searchParams.get("eligibleMode") ?? "ALL";

  const doorprize = await prisma.doorprize.findUnique({
    where: { id },
    select: { eventId: true },
  });

  if (!doorprize) {
    return NextResponse.json(
      { ok: false, error: "Doorprize tidak ditemukan." },
      { status: 404 },
    );
  }

  const guests = await prisma.guest.findMany({
    where: {
      eventId: doorprize.eventId,
      doorprizeWinner: null,
      ...DOORPRIZE_MANAGEMENT_EXCLUSION,
      ...(eligibleMode === "CHECKED_IN"
        ? { checkIns: { some: { category: "ABSENSI" } } }
        : {}),
      ...(eligibleMode === "RSVP_HADIR"
        ? { rsvp: { attendance: "HADIR" } }
        : {}),
    },
    select: {
      id: true,
      name: true,
      nik: true,
      department: true,
    },
    take: 150,
  });

  return NextResponse.json({ ok: true, guests });
}
