import type { Metadata } from "next";
import { notFound } from "next/navigation";

import GrammyAmbience from "@/components/invitation/GrammyAmbience";
import OrnamentCard from "@/components/invitation/OrnamentCard";
import SurveyForm from "@/components/survey/SurveyForm";
import { getInvitationByToken } from "@/lib/invitation";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const guest = await getInvitationByToken(token);
  if (!guest) {
    return { title: "Survey Tidak Ditemukan" };
  }
  const eventTitle = guest.event.title;
  const title = `Survey Kepuasan ${eventTitle} — ${guest.name}`;
  const description = `Survey Kepuasan Peserta ${eventTitle} (${guest.event.hostNames})`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function SurveyPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const guest = await getInvitationByToken(token);

  if (!guest) {
    notFound();
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#0b0d12] px-4 py-8 text-[#f6ecd4] sm:px-6 sm:py-12">
      <GrammyAmbience />

      <div className="relative z-10 mx-auto max-w-2xl space-y-6">
        <header className="text-center space-y-2">
          <p className="font-sans text-[11px] font-bold uppercase tracking-[0.26em] text-[#c69a2f]">
            {guest.event.hostNames}
          </p>
          <h1 className="font-cinzel text-2xl sm:text-4xl font-bold tracking-wider bg-gradient-to-r from-[#fff6d6] via-[#edd58c] to-[#c69a2f] bg-clip-text text-transparent">
            Survey Kepuasan {guest.event.title}
          </h1>
          <p className="mx-auto max-w-lg text-xs sm:text-sm font-serif italic text-[#e5dcc5]/85">
            Masukan Bapak/Ibu membantu kami menghadirkan acara yang lebih berkesan di masa mendatang.
          </p>
        </header>

        <OrnamentCard variant="dark" className="p-5 sm:p-7">
          <div className="mb-5 border-b border-[#c69a2f]/25 pb-4 text-center">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#c69a2f]">
              Responden Terundang
            </p>
            <p className="mt-1 font-cinzel text-lg sm:text-xl font-bold text-[#edd58c]">
              {guest.name}
            </p>
            {guest.department && (
              <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-widest text-white/60">
                {guest.department}
              </p>
            )}
          </div>

          <SurveyForm
            token={guest.token}
            guestName={guest.name}
            initial={
              guest.surveyResponse
                ? {
                    venueRating: guest.surveyResponse.venueRating,
                    programRating: guest.surveyResponse.programRating,
                    cateringRating: guest.surveyResponse.cateringRating,
                    gimmickRating: guest.surveyResponse.gimmickRating,
                    overallRating: guest.surveyResponse.overallRating,
                    impression: guest.surveyResponse.impression,
                    improvement: guest.surveyResponse.improvement,
                  }
                : null
            }
          />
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
