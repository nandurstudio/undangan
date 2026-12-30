import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";

const ratingSchema = z.number().int().min(1).max(5);

const surveySchema = z.object({
  token: z.string().min(1),
  venueRating: ratingSchema,
  programRating: ratingSchema,
  cateringRating: ratingSchema,
  gimmickRating: ratingSchema,
  overallRating: ratingSchema,
  impression: z.string().trim().max(2000).optional().default(""),
  improvement: z.string().trim().max(2000).optional().default(""),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = surveySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message ??
            "Mohon lengkapi seluruh penilaian (skala 1–5).",
        },
        { status: 400 },
      );
    }

    const {
      token,
      venueRating,
      programRating,
      cateringRating,
      gimmickRating,
      overallRating,
      impression,
      improvement,
    } = parsed.data;

    if (token === "preview") {
      return NextResponse.json({
        ok: true,
        preview: true,
        survey: {
          venueRating,
          programRating,
          cateringRating,
          gimmickRating,
          overallRating,
          impression: impression || null,
          improvement: improvement || null,
        },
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
        venueRating,
        programRating,
        cateringRating,
        gimmickRating,
        overallRating,
        impression: impression || null,
        improvement: improvement || null,
      },
    });

    return NextResponse.json({
      ok: true,
      mode: "created",
      survey: {
        id: survey.id,
        venueRating: survey.venueRating,
        programRating: survey.programRating,
        cateringRating: survey.cateringRating,
        gimmickRating: survey.gimmickRating,
        overallRating: survey.overallRating,
        impression: survey.impression,
        improvement: survey.improvement,
        updatedAt: survey.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("Survey POST error:", error);
    return NextResponse.json(
      { ok: false, error: "Terjadi kesalahan saat menyimpan survey." },
      { status: 500 },
    );
  }
}
