import { ImageResponse } from "next/og";

import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const alt = "Survey Kepuasan KN GREAT 2026";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const MOODS = [
  { short: "STP", label: "Sangat Tidak Puas", color: "#fb7185" },
  { short: "TP", label: "Tidak Puas", color: "#fb923c" },
  { short: "CP", label: "Cukup Puas", color: "#f1f5f9" },
  { short: "P", label: "Puas", color: "#34d399" },
  { short: "SP", label: "Sangat Puas", color: "#edd58c" },
];

export default async function PublicSurveyOgImage() {
  let activeEvent: { title: string; hostNames: string | null } | null = null;
  try {
    activeEvent = await prisma.event.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      select: { title: true, hostNames: true },
    });
  } catch {
    activeEvent = null;
  }

  const hostNames = activeEvent?.hostNames ?? "KALBE NUTRITIONALS";
  const eventTitle = activeEvent?.title ?? "KN GREAT 2026";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background:
            "radial-gradient(circle at 50% 25%, #1c1810 0%, #0d1016 58%, #07080b 100%)",
          color: "#f6ecd4",
          fontFamily: "Georgia, serif",
          padding: "42px 56px",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            marginBottom: "30px",
          }}
        >
          <span
            style={{
              fontSize: "16px",
              fontWeight: 700,
              letterSpacing: "5px",
              color: "#c69a2f",
              textTransform: "uppercase",
              fontFamily: "sans-serif",
            }}
          >
            {hostNames}
          </span>
          <span
            style={{
              marginTop: "10px",
              fontSize: "50px",
              fontWeight: 800,
              letterSpacing: "3px",
              color: "#edd58c",
              textTransform: "uppercase",
            }}
          >
            Survey Kepuasan {eventTitle}
          </span>
          <span
            style={{
              marginTop: "10px",
              fontSize: "20px",
              fontStyle: "italic",
              color: "#d9ceb8",
            }}
          >
            Masukan Bapak/Ibu membantu kami menghadirkan acara yang lebih berkesan
          </span>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            width: "100%",
            maxWidth: "940px",
            borderRadius: "28px",
            border: "2px solid rgba(198, 154, 47, 0.55)",
            background: "linear-gradient(180deg, #171a21 0%, #101217 100%)",
            padding: "30px 40px",
            boxShadow: "0 24px 60px rgba(0, 0, 0, 0.7)",
          }}
        >
          <span
            style={{
              fontSize: "15px",
              fontWeight: 700,
              letterSpacing: "3.5px",
              color: "#edd58c",
              textTransform: "uppercase",
              fontFamily: "sans-serif",
              marginBottom: "22px",
            }}
          >
            Skala Penilaian Kepuasan
          </span>

          <div
            style={{
              display: "flex",
              width: "100%",
              justifyContent: "space-between",
              gap: "14px",
            }}
          >
            {MOODS.map((m) => (
              <div
                key={m.short}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: "14px",
                  border:
                    m.short === "SP"
                      ? "1.5px solid #edd58c"
                      : "1px solid rgba(255, 255, 255, 0.14)",
                  background:
                    m.short === "SP"
                      ? "rgba(198, 154, 47, 0.22)"
                      : "rgba(255, 255, 255, 0.04)",
                  padding: "16px 8px",
                }}
              >
                <span
                  style={{
                    fontSize: "22px",
                    fontWeight: 800,
                    color: m.color,
                    fontFamily: "sans-serif",
                  }}
                >
                  {m.short}
                </span>
                <span
                  style={{
                    marginTop: "6px",
                    fontSize: "12px",
                    color: "rgba(255, 255, 255, 0.75)",
                    fontFamily: "sans-serif",
                    textAlign: "center",
                  }}
                >
                  {m.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
