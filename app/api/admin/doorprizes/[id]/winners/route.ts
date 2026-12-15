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
  const sortBy = searchParams.get("sortBy") ?? "wonAt";
  const sortDir = searchParams.get("sortDir") === "desc" ? ("desc" as const) : ("asc" as const);

  const where = {
    ...(id === "ALL" ? {} : { doorprizeId: id }),
    ...(search
      ? {
          OR: [
            { guest: { name: { contains: search, mode: "insensitive" as const } } },
            { guest: { nik: { contains: search, mode: "insensitive" as const } } },
            { guest: { department: { contains: search, mode: "insensitive" as const } } },
            { doorprize: { description: { contains: search, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };

  const orderBy =
    sortBy === "nik"
      ? { guest: { nik: sortDir } }
      : sortBy === "name"
        ? { guest: { name: sortDir } }
        : sortBy === "department"
          ? { guest: { department: sortDir } }
          : sortBy === "doorprize"
            ? { doorprize: { description: sortDir } }
            : sortBy === "claimedAt"
              ? { claimedAt: sortDir }
              : { wonAt: sortDir };

  const [total, winners] = await Promise.all([
    prisma.doorprizeWinner.count({ where }),
    prisma.doorprizeWinner.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        doorprize: { select: { id: true, description: true } },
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
