import { NextResponse } from "next/server";

import { getAdminSessionFromCookies } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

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
