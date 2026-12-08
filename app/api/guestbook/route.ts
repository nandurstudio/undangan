import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const uuidSchema = z.string().uuid();

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const eventId = searchParams.get("eventId");
    const cursor = searchParams.get("cursor"); // ID rsvp terakhir
    const limit = Math.min(Math.max(Number(searchParams.get("limit") || 5), 1), 20);

    if (!eventId || !uuidSchema.safeParse(eventId).success) {
      return NextResponse.json(
        { ok: false, error: "eventId tidak valid" },
        { status: 400 }
      );
    }

    if (cursor && !uuidSchema.safeParse(cursor).success) {
      return NextResponse.json(
        { ok: false, error: "cursor tidak valid" },
        { status: 400 }
      );
    }

    const items = await prisma.rsvp.findMany({
      where: {
        guest: { eventId },
        wish: { not: null },
      },
      orderBy: { updatedAt: "desc" },
      take: limit + 1, // ambil 1 ekstra untuk deteksi hasMore
      ...(cursor
        ? {
            skip: 1,
            cursor: { id: cursor },
          }
        : {}),
      include: {
        guest: {
          select: { name: true, department: true },
        },
      },
    });

    let hasMore = false;
    let nextCursor: string | null = null;

    if (items.length > limit) {
      hasMore = true;
      items.pop(); // buang item ekstra
      nextCursor = items[items.length - 1].id;
    }

    return NextResponse.json({
      ok: true,
      items,
      hasMore,
      nextCursor,
    });
  } catch (error) {
    console.error("[api/guestbook]", error);
    return NextResponse.json(
      { ok: false, error: "Gagal mengambil buku tamu." },
      { status: 500 }
    );
  }
}

