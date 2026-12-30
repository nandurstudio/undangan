import type { Metadata } from "next";

import GrammyAmbience from "@/components/invitation/GrammyAmbience";
import OrnamentCard from "@/components/invitation/OrnamentCard";
import SurveyForm from "@/components/survey/SurveyForm";
import { decryptField } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const DEFAULT_DEPARTMENTS = [
  "COSTING",
  "ENGINEERING",
  "GVN",
  "HRGA & IRER",
  "IDC",
  "MAINTENANCE",
  "PPC PLANT",
  "PROCUREMENT",
  "PRODUKSI",
  "QA PLANT",
  "QAAC",
  "SHP HC",
  "SHP Management",
  "SHP SCM - General",
  "WH FG",
  "WH RMPM",
];

export const metadata: Metadata = {
  title: "Survey Kepuasan KN GREAT 2026 — Kalbe Nutritionals",
  description:
    "Berikan penilaian dan masukan Anda untuk acara KN GREAT 2026.",
  openGraph: {
    title: "Survey Kepuasan KN GREAT 2026",
    description:
      "Masukan Bapak/Ibu membantu kami menghadirkan acara yang lebih berkesan.",
    url: "/survey",
    type: "website",
    images: [
      {
        url: "/media/survey-og.jpg",
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: "Survey Kepuasan KN GREAT 2026 — Kalbe Nutritionals",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Survey Kepuasan KN GREAT 2026",
    description:
      "Masukan Bapak/Ibu membantu kami menghadirkan acara yang lebih berkesan.",
    images: ["/media/survey-og.jpg"],
  },
};

export default async function PublicSurveyPage() {
  const activeEvent = await prisma.event.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true, hostNames: true },
  });

  let departments = DEFAULT_DEPARTMENTS;

  if (activeEvent) {
    const rows = await prisma.guest.findMany({
      where: { eventId: activeEvent.id, department: { not: null } },
      select: { department: true },
    });
    const unique = new Set<string>();
    for (const r of rows) {
      const val = (decryptField(r.department) ?? "").trim();
      if (val && val !== "[Encrypted]") {
        unique.add(val);
      }
    }
    if (unique.size > 0) {
      departments = Array.from(unique).sort((a, b) => a.localeCompare(b));
    }
  }

  const hostNames = activeEvent?.hostNames ?? "KALBE NUTRITIONALS";
  const eventTitle = activeEvent?.title ?? "KN GREAT 2026";

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#0b0d12] px-4 py-8 text-[#f6ecd4] sm:px-6 sm:py-12">
      <GrammyAmbience />

      <div className="relative z-10 mx-auto max-w-2xl space-y-6">
        <header className="text-center space-y-2">
          <p className="font-sans text-[11px] font-bold uppercase tracking-[0.26em] text-[#c69a2f]">
            {hostNames}
          </p>
          <h1 className="font-cinzel text-2xl sm:text-4xl font-bold tracking-wider bg-gradient-to-r from-[#fff6d6] via-[#edd58c] to-[#c69a2f] bg-clip-text text-transparent">
            Survey Kepuasan {eventTitle}
          </h1>
          <p className="mx-auto max-w-lg text-xs sm:text-sm font-serif italic text-[#e5dcc5]/85">
            Masukan Bapak/Ibu membantu kami menghadirkan acara yang lebih berkesan di masa mendatang.
          </p>
        </header>

        <OrnamentCard variant="dark" className="p-5 sm:p-7">
          <SurveyForm mode="public" departments={departments} />
        </OrnamentCard>

        <footer className="pt-2 text-center text-xs text-white/50 font-serif">
          Web Invitation &amp; Survey by{" "}
          <a
            href="https://nandurstudio.com/invites/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#edd58c] hover:underline"
          >
            Nandur Studio Event
          </a>
        </footer>
      </div>
    </main>
  );
}
