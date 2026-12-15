import { NextResponse } from "next/server";
import { z } from "zod";

import { getAdminSessionFromCookies } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

const patchClaimSchema = z.object({
  claimed: z.boolean(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; winnerId: string }> },
) {
  try {
    const session = await getAdminSessionFromCookies();
    if (!session) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    if (session.role === "GROUP_ADMIN") {
      return NextResponse.json(
        { ok: false, error: "Anda tidak memiliki izin mengubah status pengambilan." },
        { status: 403 },
      );
    }

    const { id, winnerId } = await context.params;
    const body = await request.json();
    const parsed = patchClaimSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Data tidak valid." },
        { status: 400 },
      );
    }

    const actor = session.label || session.role || "Admin";
    const winner = await prisma.doorprizeWinner.update({
      where: { id: winnerId, doorprizeId: id },
      data: parsed.data.claimed
        ? { claimedAt: new Date(), claimedBy: actor }
        : { claimedAt: null, claimedBy: null },
      select: {
        id: true,
        claimedAt: true,
        claimedBy: true,
      },
    });

    return NextResponse.json({ ok: true, winner });
  } catch (error) {
    console.error("PATCH /api/admin/doorprizes/[id]/winners/[winnerId] error:", error);
    return NextResponse.json(
      { ok: false, error: "Gagal memperbarui status pengambilan." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; winnerId: string }> },
) {
  try {
    const session = await getAdminSessionFromCookies();
    if (!session) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    if (session.role === "GROUP_ADMIN") {
      return NextResponse.json(
        { ok: false, error: "Anda tidak memiliki izin mereset pemenang." },
        { status: 403 },
      );
    }

    const { id, winnerId } = await context.params;

    await prisma.$transaction(async (tx) => {
      await tx.doorprizeWinner.delete({
        where: { id: winnerId, doorprizeId: id },
      });

      await tx.doorprize.update({
        where: { id },
        data: { isClosed: false },
      });
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/doorprizes/[id]/winners/[winnerId] error:", error);
    return NextResponse.json(
      { ok: false, error: "Gagal mereset pemenang satuan." },
      { status: 500 },
    );
  }
}
