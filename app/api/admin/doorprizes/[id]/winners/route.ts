import { NextResponse } from "next/server";

import { getAdminSessionFromCookies } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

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
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") ?? "20") || 20));
  const search = (searchParams.get("search") ?? "").trim();

  const where = {
    doorprizeId: id,
    ...(search
      ? {
          guest: {
            OR: [
              { name: { contains: search, mode: "insensitive" as const } },
              { nik: { contains: search, mode: "insensitive" as const } },
              { department: { contains: search, mode: "insensitive" as const } },
            ],
          },
        }
      : {}),
  };

  const [total, winners] = await Promise.all([
    prisma.doorprizeWinner.count({ where }),
    prisma.doorprizeWinner.findMany({
      where,
      orderBy: { wonAt: "asc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        doorprize: { select: { description: true } },
        guest: {
          select: {
            id: true,
            name: true,
            nik: true,
            department: true,
          },
        },
      },
    }),
  ]);

  return NextResponse.json({
    ok: true,
    winners,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
}
