import { NextResponse } from "next/server";
import { z } from "zod";

import { encryptField } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";

const ratingSchema = z.number().int().min(1).max(5);

const baseRatings = {
  venueRating: ratingSchema,
  programRating: ratingSchema,
  cateringRating: ratingSchema,
  gimmickRating: ratingSchema,
  overallRating: ratingSchema,
  impression: z
    .string()
    .trim()
    .min(20, "Kesan terkait KN GREAT 2026 wajib diisi minimal 20 karakter.")
    .max(2000),
  improvement: z
    .string()
    .trim()
    .min(20, "Saran perbaikan wajib diisi minimal 20 karakter.")
    .max(2000),
};

const surveySchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("public"),
    respondentName: z.string().trim().min(2, "Nama Lengkap minimal 2 karakter.").max(120),
    respondentDepartment: z.string().trim().min(2, "Department wajib diisi.").max(120),
    ...baseRatings,
  }),
  z.object({
    mode: z.literal("token").optional().default("token"),
    token: z.string().min(1),
    ...baseRatings,
  }),
]);

export async function POST(request: Request) {
  try {
    const rawBody = await request.json();
    const normalizedBody =
      rawBody && typeof rawBody === "object" && !("mode" in rawBody)
        ? { mode: "token", ...rawBody }
        : rawBody;

    const parsed = surveySchema.safeParse(normalizedBody);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message ??
            "Mohon lengkapi seluruh data & penilaian (skala 1–5).",
        },
        { status: 400 },
      );
    }

    const data = parsed.data;

    if (data.mode === "public") {
      const survey = await prisma.surveyResponse.create({
        data: {
          source: "PUBLIC",
          respondentName: encryptField(data.respondentName),
          respondentDepartment: encryptField(data.respondentDepartment),
          venueRating: data.venueRating,
          programRating: data.programRating,
          cateringRating: data.cateringRating,
          gimmickRating: data.gimmickRating,
          overallRating: data.overallRating,
          impression: data.impression ? encryptField(data.impression) : null,
          improvement: data.improvement ? encryptField(data.improvement) : null,
        },
      });

      return NextResponse.json({
        ok: true,
        mode: "created",
        id: survey.id,
      });
    }

    const { token } = data;

    if (token === "preview") {
      return NextResponse.json({
        ok: true,
        preview: true,
      });
    }

    const guest = await prisma.guest.findUnique({
      where: { token },
      select: { id: true, surveyResponse: { select: { id: true } } },
    });

    if (!guest) {
      return NextResponse.json(
        { ok: false, error: "Link survey tidak ditemukan." },
        { status: 404 },
      );
    }

    if (guest.surveyResponse) {
      return NextResponse.json(
        {
          ok: false,
          error: "Survey hanya dapat diisi 1 kali dan tidak dapat diubah.",
        },
        { status: 409 },
      );
    }

    const survey = await prisma.surveyResponse.create({
      data: {
        guestId: guest.id,
        source: "TOKEN",
        venueRating: data.venueRating,
        programRating: data.programRating,
        cateringRating: data.cateringRating,
        gimmickRating: data.gimmickRating,
        overallRating: data.overallRating,
        impression: data.impression ? encryptField(data.impression) : null,
        improvement: data.improvement ? encryptField(data.improvement) : null,
      },
    });

    return NextResponse.json({
      ok: true,
      mode: "created",
      id: survey.id,
    });
  } catch (error) {
    console.error("Survey POST error:", error);
    return NextResponse.json(
      { ok: false, error: "Terjadi kesalahan saat menyimpan survey." },
      { status: 500 },
    );
  }
}
