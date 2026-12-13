import { NextResponse } from "next/server";

import { getAdminSessionFromCookies } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getAdminSessionFromCookies();
    if (!session) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    if (session.role === "GROUP_ADMIN") {
      return NextResponse.json(
        { ok: false, error: "Anda tidak memiliki izin mereset doorprize." },
        { status: 403 },
      );
    }

    const { id } = await context.params;

    const doorprize = await prisma.$transaction(async (tx) => {
      await tx.doorprizeWinner.deleteMany({
        where: { doorprizeId: id },
      });

      return tx.doorprize.update({
        where: { id },
        data: { isClosed: false },
        include: {
          _count: { select: { winners: true } },
          winners: true,
        },
      });
    });

    return NextResponse.json({ ok: true, doorprize });
  } catch (error) {
    console.error("POST /api/admin/doorprizes/[id]/reset error:", error);
    return NextResponse.json(
      { ok: false, error: "Gagal mereset pemenang doorprize." },
      { status: 500 },
    );
  }
}
