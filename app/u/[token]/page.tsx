import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import React, { cache } from "react";

import Countdown from "@/components/invitation/Countdown";
import GrammyAmbience from "@/components/invitation/GrammyAmbience";
import GuestbookViewer from "@/components/invitation/GuestbookViewer";
import GuestStarShowcase from "@/components/invitation/GuestStarShowcase";
import HostShowcase from "@/components/invitation/HostShowcase";
import ImageCardLightbox from "@/components/invitation/ImageCardLightbox";
import InvitationShell from "@/components/invitation/InvitationShell";
import OrnamentCard from "@/components/invitation/OrnamentCard";
import QrLightbox from "@/components/invitation/QrLightbox";
import QrPassesPanel from "@/components/invitation/QrPassesPanel";
import QrRealtimeWatcher from "@/components/invitation/QrRealtimeWatcher";
import RsvpSectionWithPopup from "@/components/invitation/RsvpSectionWithPopup";
import Section, {
  Paper,
  SectionTitle,
} from "@/components/invitation/Section";
import {
  checkRevealTime,
  getGuestbook,
  getInvitationByToken,
  getLiveStats,
} from "@/lib/invitation";
import { qrDataUrl } from "@/lib/qr";
import { prisma } from "@/lib/prisma";
import { formatDateId } from "@/lib/utils";

export const dynamic = "force-dynamic";

type PageParams = {
  params: Promise<{ token: string }>;
  searchParams: Promise<{
    to?: string | string[];
    adr?: string | string[];
    s?: string | string[];
    akomodasi?: string | string[];
    transport?: string | string[];
    reveal?: string | string[];
  }>;
};

function pickParam(value?: string | string[]) {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();
  return trimmed ? trimmed.slice(0, 120) : undefined;
}

const getGuest = cache(getInvitationByToken);

function bigDate(date: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
    timeZone: "Asia/Jakarta",
  }).formatToParts(date);

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${get("day")}.${get("month").toUpperCase()}.${get("year")}`;
}

function calendarUrl(input: {
  title: string;
  subtitle: string | null;
  quote: string | null;
  address: string | null;
  eventDate: Date;
}) {
  const start = input.eventDate;
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
  const stamp = (date: Date) =>
    date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: [input.title, input.subtitle].filter(Boolean).join(" "),
    dates: `${stamp(start)}/${stamp(end)}`,
    ctz: "Asia/Jakarta",
    details: input.quote ?? "",
    location: input.address ?? "",
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function shortDate(date: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

const protocolItems = [
  {
    key: "waktu",
    image: "/media/protocol/voucher.png",
    alt: "Hadir tepat waktu sebelum pukul 08.00 WIB",
    content: (
      <>
        Mohon hadir{" "}
        <strong className="font-semibold not-italic text-[#edd58c]">
          tepat waktu
        </strong>{" "}
        sebelum acara dimulai pada pukul{" "}
        <strong className="font-semibold not-italic text-[#edd58c]">
          08.00 WIB
        </strong>
        .
      </>
    ),
  },
  {
    key: "dresscode",
    image: "/media/protocol/team.png",
    alt: "Dress code Formal Attire",
    content: (
      <>
        Kenakan <em>dress code</em> sesuai ketentuan, yaitu{" "}
        <strong className="font-semibold not-italic text-[#edd58c]">
          Formal Attire
        </strong>
        .
      </>
    ),
  },
  {
    key: "etiket",
    image: "/media/protocol/gadget.png",
    alt: "Siapkan tiket virtual sebagai akses masuk resmi",
    content: (
      <>
        Siapkan tiket virtual ini sebagai{" "}
        <strong className="font-semibold not-italic text-[#edd58c]">
          akses masuk resmi
        </strong>{" "}
        acara.
      </>
    ),
  },
  {
    key: "registrasi-qr",
    image: "/media/protocol/qr-scan.png",
    alt: "Siapkan QR Code saat memasuki venue untuk registrasi",
    content: (
      <>
        Saat{" "}
        <strong className="font-semibold not-italic text-[#edd58c]">
          memasuki area venue
        </strong>{" "}
        untuk registrasi, pastikan Anda sudah{" "}
        <strong className="font-semibold not-italic text-[#edd58c]">
          menyiapkan QR Code
        </strong>{" "}
        masing-masing.
      </>
    ),
  },
];

export async function generateMetadata({
  params,
  searchParams,
}: PageParams): Promise<Metadata> {
  const [{ token }, sp] = await Promise.all([params, searchParams]);
  const guest = await getGuest(token);

  if (!guest) {
    return { title: "Undangan tidak ditemukan" };
  }

  const displayName = pickParam(sp.to) ?? guest.name;
  const displayDept = pickParam(sp.adr) ?? guest.department;
  const eventYear = new Date(guest.event.eventDate).getFullYear();
  const eventTitleWithYear = guest.event.title.includes(String(eventYear))
    ? guest.event.title
    : `${guest.event.title} ${eventYear}`;
  const title = `${eventTitleWithYear} — ${displayName}`;
  const eventDateLabel = formatDateId(guest.event.eventDate);
  const description = `Undangan Resmi untuk ${displayName}${displayDept ? ` (${displayDept})` : ""} — ${eventTitleWithYear}${guest.event.subtitle ? ` (${guest.event.subtitle})` : ""}, ${eventDateLabel} di ${guest.event.venue ?? "Mercure Hotel Karawang"}.`;

  return {
    title,
    description,
    openGraph: {
      type: "website",
      locale: "id_ID",
      title,
      description,
      images: [
        {
          url: "/media/og-image.png?v=20261209",
          width: 1200,
          height: 630,
          alt: `${guest.event.title} ${eventYear}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/media/og-image.png?v=20261209"],
    },
  };
}

export default async function InvitationPage({
  params,
  searchParams,
}: PageParams) {
  const [{ token }, sp] = await Promise.all([params, searchParams]);
  const guest = await getGuest(token);

  if (!guest) {
    notFound();
  }

  // Catat telemetry buka hanya saat tombol "Buka Undangan" diklik (via /api/invitation/open)
  // agar scrolling / refresh / bot preview tidak menggandakan openCount.

  const toName = pickParam(sp.to);
  const adrDept = pickParam(sp.adr);
  const sessionParam = pickParam(sp.s);
  const akomodasiParam = pickParam(sp.akomodasi) ?? pickParam(sp.transport);

  const displayName = toName ?? guest.name;
  const displayDepartment = adrDept ?? guest.department;
  const displaySession = sessionParam ?? guest.session?.name ?? null;

  const { event } = guest;
  const namedGuest =
    token === "demo" && toName
      ? await prisma.guest.findFirst({
          where: {
            eventId: event.id,
            name: { equals: toName, mode: "insensitive" },
          },
          select: {
            token: true,
            accommodation: true,
            rsvp: true,
            checkIns: { orderBy: { checkedInAt: "desc" } },
          },
        })
      : null;

  const displayAccommodation =
    akomodasiParam ??
    (token === "demo" && toName
      ? (namedGuest?.accommodation ?? null)
      : guest.accommodation) ??
    null;

  const activeRsvp = token === "demo" && toName ? (namedGuest?.rsvp ?? null) : guest.rsvp;
  const activeCheckIns =
    token === "demo" && toName ? (namedGuest?.checkIns ?? []) : guest.checkIns;
  const activeQrToken =
    token === "demo" && namedGuest?.token ? namedGuest.token : guest.token;

  const enabledCategories = event.enabledQrCategories ?? ["ABSENSI"];
  const absensiEnabled = enabledCategories.includes("ABSENSI");
  const absensiCheckIn = activeCheckIns.find((c) => c.category === "ABSENSI");
  const extraCategories = (["MAKAN", "GIMMICK", "H_PLUS_7"] as const).filter(
    (cat) => enabledCategories.includes(cat),
  );

  const [guestbook, stats, qr, ...extraQrUrls] = await Promise.all([
    getGuestbook(event.id),
    getLiveStats(event.id),
    qrDataUrl(`KNGREAT:${activeQrToken}:ABSENSI`),
    ...extraCategories.map((cat) =>
      qrDataUrl(`KNGREAT:${activeQrToken}:${cat}`),
    ),
  ]);

  const extraPasses = extraCategories.map((cat, idx) => {
    const claimed = activeCheckIns.find((c) => c.category === cat);
    return {
      category: cat,
      qrSrc: extraQrUrls[idx],
      claimedAt: claimed ? claimed.checkedInAt.toISOString() : null,
      claimedBy: claimed?.checkedInBy ?? null,
    };
  });

  const qrRealtimeSignature = JSON.stringify({
    enabled: [...enabledCategories].sort(),
    claims: [...activeCheckIns]
      .sort((a, b) => a.category.localeCompare(b.category))
      .map((c) => `${c.category}:${c.checkedInAt.toISOString()}`),
  });

  const statCards = [
    { label: "Tamu Diundang", value: stats.totalInvited },
    { label: "Konfirmasi Hadir", value: stats.attendingResponses },
    { label: "Estimasi Hadir", value: stats.estimatedGuests },
    { label: "Sudah Check-in", value: stats.checkedInGuests },
  ];

  const eventYear = new Date(event.eventDate).getFullYear();
  const eventDateFormatted = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(event.eventDate));

  const eventTimeFormatted = `${new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(new Date(event.eventDate))} WIB - Selesai`;

  // Venue summary from relations or event.venue fallback
  const venueSummary =
    event.venues && event.venues.length > 0
      ? event.venues.map((v) => v.name.split(" - ")[0]).join(" & ")
      : event.venue;

  const isKngreat = event.title.toUpperCase().includes("KNGREAT");
  const maxGuestCount = isKngreat ? 1 : guest.invitedCount;
  const allowDelegation = !isKngreat;
  const showSession = !isKngreat;

  // Reveal Guest Star pada Hari-H pukul 13.00 WIB (bisa di-preview lewat ?reveal=1)
  const revealAt = new Date("2026-12-14T13:00:00+07:00");
  const isGuestStarRevealed =
    pickParam(sp.reveal) === "1" || checkRevealTime(revealAt);

  return (
    <InvitationShell token={guest.token}>
      <QrRealtimeWatcher
        token={activeQrToken}
        eventId={event.id}
        initialSignature={qrRealtimeSignature}
      />
      <main className="relative min-h-screen bg-[#0d0f12] text-white">
        {/* Luxury Dark Obsidian & Radial Gold Ambient Lighting */}
        <div className="fixed inset-0 pointer-events-none z-0">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[600px] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#c69a2f]/18 via-transparent to-transparent blur-2xl" />
          <div className="absolute top-1/3 left-1/4 w-[480px] h-[480px] bg-[radial-gradient(circle,_var(--tw-gradient-stops))] from-[#edd58c]/10 via-transparent to-transparent blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-[radial-gradient(circle,_var(--tw-gradient-stops))] from-[#c69a2f]/10 via-transparent to-transparent blur-3xl" />
          {/* Subtle noise/texture overlay */}
          <div className="absolute inset-0 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:32px_32px] opacity-[0.035]" />
        </div>

        {/* Grammy Awards Music Instruments & Golden Orbs Ambience */}
        <GrammyAmbience />

        {/* Hero Section */}
        <section className="snap-section relative z-10 flex min-h-screen min-h-[100dvh] flex-col items-center justify-between px-4 pt-8 pb-5 sm:pt-14 sm:pb-8 overflow-x-clip">
          {/* Main Hero Content (Tengah Layar) */}
          <div className="my-auto w-full max-w-2xl flex flex-col items-center text-center">
            <div className="animate-hero-pulse flex flex-col items-center w-full">
              {/* 1. Header Lockup Centered: Golden Grammy Emblem di atas + KNGREAT 2026 & HOST di tengah */}
              <div className="flex flex-col items-center text-center max-w-full">
                <div className="relative h-28 w-28 sm:h-36 sm:w-36 md:h-40 md:w-40 shrink-0 drop-shadow-[0_6px_24px_rgba(198,154,47,0.5)]">
                  <Image
                    src="/media/emblem.png"
                    alt="Grammy Gold Emblem"
                    fill
                    priority
                    sizes="(max-width: 640px) 112px, 160px"
                    className="object-contain"
                  />
                </div>

                <span className="mt-3 font-cinzel text-[clamp(1.75rem,7.2vw,3.75rem)] font-black tracking-wider whitespace-nowrap bg-gradient-to-r from-[#fff6d6] via-[#edd58c] to-[#c69a2f] bg-clip-text text-transparent leading-none drop-shadow-[0_4px_18px_rgba(198,154,47,0.4)]">
                  {event.title.includes(String(eventYear))
                    ? event.title
                    : `${event.title} ${eventYear}`}
                </span>
                <span className="mt-2 font-sans text-[11px] sm:text-sm md:text-base font-bold uppercase tracking-[0.24em] text-[#f6ecd4]/95 leading-tight">
                  {event.hostNames}
                </span>
              </div>

              {/* Divider Emas Tipis */}
              <div className="mt-5 sm:mt-6 flex items-center justify-center gap-3 w-40 sm:w-64">
                <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#c69a2f]/70" />
                <span className="h-1.5 w-1.5 rotate-45 bg-[#edd58c] shadow-[0_0_8px_#edd58c]" />
                <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#c69a2f]/70" />
              </div>

              {/* 2. Judul Acara: GRAMMY (Calligraphic Italic Serif yang Jelas & Elegan) */}
              <h1 className="mt-4 sm:mt-5 font-calligraphic italic font-bold text-[clamp(2.5rem,9vw,4.5rem)] tracking-[0.16em] bg-gradient-to-r from-[#fff6d6] via-[#edd58c] to-[#c69a2f] bg-clip-text text-transparent drop-shadow-[0_4px_18px_rgba(0,0,0,0.95)] leading-none">
                GRAMMY
              </h1>

              {/* Kepanjangan GRAMMY dengan G, R, A, M, M, Y Cinzel Gold & editorial serif italic (single line di semua ukuran layar) */}
              <p className="mt-2.5 w-full max-w-none px-1 whitespace-nowrap font-serif italic text-[clamp(9px,2.45vw,16px)] font-normal tracking-[0.03em] sm:tracking-[0.06em] text-[#f6ecd4]/95 leading-snug drop-shadow-[0_2px_10px_rgba(0,0,0,0.88)]">
                <strong className="font-cinzel not-italic font-extrabold text-[#edd58c]">G</strong>athering of{" "}
                <strong className="font-cinzel not-italic font-extrabold text-[#edd58c]">R</strong>emarkable{" "}
                <strong className="font-cinzel not-italic font-extrabold text-[#edd58c]">A</strong>chievements,{" "}
                <strong className="font-cinzel not-italic font-extrabold text-[#edd58c]">M</strong>otivation &amp;{" "}
                <strong className="font-cinzel not-italic font-extrabold text-[#edd58c]">M</strong>eaningful{" "}
                <strong className="font-cinzel not-italic font-extrabold text-[#edd58c]">Y</strong>ear
              </p>

              {/* 4. Detail Acara Dinamis (Tanggal, Waktu, Tempat — Gold Luxury Ornament Card) */}
              <OrnamentCard
                variant="dark"
                className="mt-6 sm:mt-8 w-full max-w-[340px] sm:max-w-fit mx-auto rounded-2xl border-[#c69a2f]/45 bg-gradient-to-b from-black/65 via-[#14110a]/80 to-[#0e0c07]/90 px-5 py-4 sm:px-8 sm:py-5 backdrop-blur-md shadow-[0_14px_40px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(237,213,140,0.16)]"
              >
                {/* Center top/bottom diamond ornaments */}
                <span aria-hidden="true" className="pointer-events-none absolute -top-1 left-1/2 -translate-x-1/2 h-2 w-2 rotate-45 border border-[#edd58c]/70 bg-[#14110a]" />
                <span aria-hidden="true" className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 h-2 w-2 rotate-45 border border-[#edd58c]/70 bg-[#14110a]" />

                <div className="flex flex-col items-start gap-3 sm:gap-4">
                  {/* Tanggal */}
                  <div className="flex items-center justify-start gap-3 text-white/95">
                    <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg border border-[#c69a2f]/45 bg-[#c69a2f]/15 text-[#edd58c]">
                      <svg className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </span>
                    <span className="font-display text-sm sm:text-lg md:text-xl font-semibold tracking-wide text-[#f6ecd4] text-left">
                      {eventDateFormatted}
                    </span>
                  </div>

                  {/* Waktu */}
                  <div className="flex items-center justify-start gap-3 text-white/95">
                    <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg border border-[#c69a2f]/45 bg-[#c69a2f]/15 text-[#edd58c]">
                      <svg className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </span>
                    <span className="font-display text-sm sm:text-lg md:text-xl font-bold tracking-wider text-[#edd58c] text-left">
                      {eventTimeFormatted}
                    </span>
                  </div>

                  {/* Tempat / Lokasi */}
                  <div className="flex items-center justify-start gap-3 text-white/95">
                    <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg border border-[#c69a2f]/45 bg-[#c69a2f]/15 text-[#edd58c]">
                      <svg className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </span>
                    <span className="font-display text-sm sm:text-lg md:text-xl font-semibold tracking-wide text-[#f6ecd4] text-left">
                      {venueSummary}
                    </span>
                  </div>
                </div>
              </OrnamentCard>
            </div>
          </div>

          {/* 5. Scroll Indicator: Triple Chevron Animasi Legacy + "GESER KE ATAS" berada mantap di bottom */}
          <div className="mt-8 flex flex-col items-center shrink-0">
            <svg className="arrows-chevron scale-110 sm:scale-125" viewBox="0 0 60 72" aria-hidden>
              <path
                className="a3"
                d="M12.1,31.8L12.1,31.8c-0.3-0.3-0.3-0.7,0-1l17.8-17.8c0.3-0.3,0.7-0.3,1,0l17.1,17.1c0.3,0.3,0.3,0.7,0,1l0,0 c-0.3,0.3-0.7,0.3-1,0L30.8,15c-0.3-0.3-0.7-0.3-1,0L13,31.8C12.8,32.1,12.3,32.1,12.1,31.8z"
              />
              <path
                className="a2"
                d="M12.1,45.7L12.1,45.7c-0.3-0.3-0.3-0.7,0-1L29.8,27c0.3-0.3,0.7-0.3,1,0l17.1,17.1c0.3,0.3,0.3,0.7,0,1l0,0 c-0.3,0.3-0.7,0.3-1,0L30.8,29c-0.3-0.3-0.7-0.3-1,0L13,45.7C12.8,46,12.3,46,12.1,45.7z"
              />
              <path
                className="a1"
                d="M12.1,59.7L12.1,59.7c-0.3-0.3-0.3-0.7,0-1L29.8,41c0.3-0.3,0.7-0.3,1,0l17.1,17.1c0.3,0.3,0.3,0.7,0,1l0,0 c-0.3,0.3-0.7,0.3-1,0L30.8,42.9c-0.3-0.3-0.7-0.3-1,0L13,59.7C12.8,59.9,12.3,59.9,12.1,59.7z"
              />
            </svg>
            <span className="mt-1 font-sans text-[11px] font-semibold uppercase tracking-[0.28em] text-white/90 drop-shadow">
              GESER KE ATAS
            </span>
          </div>
        </section>

        {/* Kartu tamu + QR */}
        <Section className="py-2 sm:py-4">
          <Paper>
            {/* Header Tamu Undangan: Luxury Gold Badge + Elegant Display Typography */}
            <div className="flex flex-col items-center w-full">
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full border border-[#c69a2f]/40 bg-[#c69a2f]/10 text-[#917c52] font-sans font-bold tracking-[0.22em] uppercase text-[clamp(10px,2.8cqw,13px)]">
                Undangan Spesial
              </span>

              <p className="mt-[1cqw] font-wedding text-2xl sm:text-3xl md:text-4xl text-[#917c52] leading-tight drop-shadow-sm">
                Kepada Bapak/Ibu/Saudara/i,
              </p>

              <h2 className="mt-[0.5cqw] font-display italic font-bold text-red-ink break-words leading-tight text-[clamp(26px,8cqw,46px)] drop-shadow-[0_2px_12px_rgba(235,28,39,0.18)]">
                {displayName}
              </h2>

              {displayDepartment && (
                <div className="mt-[0.5cqw] inline-flex items-center gap-2">
                  <span className="h-px w-5 bg-gradient-to-r from-transparent to-[#c69a2f]/60" />
                  <p className="font-sans font-semibold uppercase tracking-wider text-muted text-[clamp(11px,3.2cqw,15px)]">
                    {displayDepartment}
                  </p>
                  <span className="h-px w-5 bg-gradient-to-l from-transparent to-[#c69a2f]/60" />
                </div>
              )}

              {displayAccommodation && (
                <div className="mt-[0.9cqw] inline-flex items-center gap-1.5 rounded-full border border-[#c69a2f]/40 bg-[#c69a2f]/10 px-3 py-0.5 shadow-xs">
                  <span className="font-sans text-[clamp(9.5px,2.5cqw,11.5px)] font-semibold uppercase tracking-wider text-[#917c52]">
                    Akomodasi:
                  </span>
                  <span className="font-sans text-[clamp(9.5px,2.6cqw,12px)] font-bold text-ink">
                    {displayAccommodation}
                  </span>
                </div>
              )}
            </div>

            {/* Paragraf Undangan & QR Lightbox */}
            <div className="flex flex-col items-center w-full mt-[1.4cqw] mb-auto">
              <p className="leading-snug text-ink/90 font-serif text-[clamp(13px,3.7cqw,18px)] max-w-[94%]">
                Dengan penuh rasa hormat &amp; sukacita, kami mengundang Anda untuk berkenan hadir pada agenda{" "}
                <span className="font-bold text-[#917c52]">{event.title}</span>
                {event.subtitle ? ` ${event.subtitle}` : ""}.
              </p>

              <p className="mt-[1.2cqw] font-sans italic text-muted/85 leading-snug text-[clamp(9.5px,2.5cqw,12px)]">
                {absensiEnabled
                  ? absensiCheckIn
                    ? "QR Absensi Anda sudah diproses:"
                    : "Tunjukkan QR ini ke Panitia saat registrasi (jangan di-scan sendiri):"
                  : "Akses QR registrasi akan dibuka oleh panitia saat acara."}
              </p>

              {absensiEnabled && (
                <QrLightbox
                  qrSrc={qr}
                  guestName={displayName}
                  department={displayDepartment ?? undefined}
                  sessionName={showSession ? (displaySession ?? "Sesi 1") : undefined}
                  disabled={Boolean(absensiCheckIn)}
                  claimedLabel="Sudah Check-in"
                />
              )}
            </div>

            {/* Sesi & Status Check-in */}
            <div className="flex flex-col items-center w-full pb-[1cqw]">
              {showSession && (
                <p className="font-sans text-[clamp(12px,3.4cqw,15px)] font-medium text-ink/80">
                  Sesi: <span className="font-bold text-ink">{displaySession ?? "Belum ditentukan"}</span>
                </p>
              )}

              {absensiCheckIn && (
                <div className="mt-[1cqw] inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/90 px-3 py-0.5 shadow-sm">
                  <svg className="h-3 w-3 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  <span className="font-sans font-semibold text-emerald-700 text-[clamp(11px,3cqw,13px)]">
                    Sudah check-in ({shortDate(absensiCheckIn.checkedInAt)})
                    {absensiCheckIn.checkedInBy ? ` • ${absensiCheckIn.checkedInBy}` : ""}
                  </span>
                </div>
              )}
            </div>
          </Paper>
        </Section>

        {/* E-Voucher & Akses Sesi Tambahan (Makan, Gimmick, H+7 — dikontrol Admin) */}
        {extraPasses.length > 0 && (
          <Section>
            <div className="text-center">
              <SectionTitle>E-Voucher &amp; Akses Sesi</SectionTitle>
              <p className="mx-auto mt-2 max-w-md text-xs sm:text-sm font-serif italic text-white/75">
                Tunjukkan QR Code di bawah ini kepada panitia untuk penukaran fasilitas acara.
              </p>
              <QrPassesPanel guestName={displayName} passes={extraPasses} />
            </div>
          </Section>
        )}

        {/* Reservasi + guestbook */}
        <Section>
          <div className="text-center">
            <SectionTitle>Reservasi Kehadiran</SectionTitle>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <RsvpSectionWithPopup
              token={guest.token}
              invitedCount={maxGuestCount}
              allowDelegation={allowDelegation}
              guestName={token === "demo" ? toName : undefined}
              guestDepartment={token === "demo" ? adrDept : undefined}
              initial={
                activeRsvp
                  ? {
                      attendance: activeRsvp.attendance,
                      guestCount: activeRsvp.guestCount,
                      wish: activeRsvp.wish,
                      delegateNik: activeRsvp.delegateNik,
                    }
                  : null
              }
            />

            <OrnamentCard variant="light" className="p-5 sm:p-7 backdrop-blur-md">
              <GuestbookViewer
                initialItems={guestbook.slice(0, 5)}
                eventId={event.id}
                totalCount={guestbook.length}
                currentGuestName={displayName}
              />
            </OrnamentCard>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            {statCards.map((stat) => (
              <OrnamentCard
                key={stat.label}
                variant="dark"
                className="px-4 py-5 text-center"
              >
                <div className="font-display text-3xl font-bold text-[#edd58c] drop-shadow-[0_2px_8px_rgba(237,213,140,0.3)]">
                  {stat.value}
                </div>
                <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-[#a89368]">
                  {stat.label}
                </div>
              </OrnamentCard>
            ))}
          </div>
        </Section>

        {/* Special Guest Star (di atas Section MC) */}
        <Section>
          <div className="text-center w-full">
            <SectionTitle>Special Guest Star</SectionTitle>

            <GuestStarShowcase
              revealed={isGuestStarRevealed}
              revealAtIso={revealAt.toISOString()}
              silhouetteSrc="/media/gueststar-silhouette.png"
              guestStarSrc={isGuestStarRevealed ? "/media/gueststar.png" : undefined}
              guestStarName={isGuestStarRevealed ? "Aldi Taher" : undefined}
              guestStarRole={
                isGuestStarRevealed
                  ? "Aktor, Musisi & Entertainer Indonesia"
                  : undefined
              }
            />
          </div>
        </Section>

        {/* Host */}
        <Section>
          <div className="text-center w-full">
            <SectionTitle>Master of Ceremony</SectionTitle>

            <HostShowcase
              src="/media/hosts.png"
              alt="Yeremia Albert & Fransisca Anggi"
              hosts={[
                { src: "/media/mc-male-tuxedo.png", alt: "Yeremia Albert" },
                { src: "/media/mc-female-gown.png", alt: "Fransisca Anggi" },
              ]}
              hostNames="Yeremia Albert & Fransisca Anggi"
            />
          </div>
        </Section>

        {/* Tanggal + countdown */}
        <Section>
          <div className="text-center">
            <div className="mx-auto flex flex-col items-center">
              <div className="font-display text-3xl font-bold tracking-wider text-[#edd58c] drop-shadow-[0_4px_16px_rgba(198,154,47,0.45)] sm:text-4xl">
                {bigDate(event.eventDate)}
              </div>
              <div className="mt-1.5 flex items-center justify-center gap-2">
                <span className="h-px w-12 bg-gradient-to-r from-transparent to-[#c69a2f]" />
                <span className="h-2 w-2 rotate-45 border border-[#edd58c] bg-[#c69a2f]/40" />
                <span className="h-px w-12 bg-gradient-to-l from-transparent to-[#c69a2f]" />
              </div>
            </div>

            <p className="mt-1 text-sm text-[#edd58c] font-semibold tracking-wide">
              {formatDateId(event.eventDate, true)} WIB
            </p>

            <div className="mx-auto mt-6 max-w-md">
              <Countdown targetIso={event.eventDate.toISOString()} />
            </div>

            <a
              href={calendarUrl(event)}
              target="_blank"
              rel="noreferrer"
              className="btn-shimmer mt-6 inline-flex items-center gap-2 rounded-full border border-[#c69a2f] bg-gradient-to-r from-[#c69a2f] via-[#edd58c] to-[#917c52] px-6 py-2.5 text-xs font-bold tracking-wider uppercase text-black shadow-[0_6px_20px_rgba(198,154,47,0.35)] transition-all duration-300 hover:scale-105 active:scale-95 hover:brightness-110 cursor-pointer"
            >
              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
              </svg>
              Tambah ke Google Kalender
            </a>

            <div className="mx-auto mt-8 max-w-xl">
              <ImageCardLightbox
                src="/media/schedule.png"
                alt="Susunan Acara KNGREAT 2026"
                width={1024}
                height={1224}
                className="w-full"
                enableZoomPan
                downloadFileName="susunan-acara-kngreat-2026.png"
              />
              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-3">
                <p className="text-[11px] font-serif italic text-white/70">
                  Ketuk gambar untuk memperbesar, pinch zoom, &amp; geser susunan acara
                </p>
                <a
                  href="/media/schedule.png"
                  download="susunan-acara-kngreat-2026.png"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#c69a2f]/60 bg-[#c69a2f]/15 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#edd58c] transition hover:bg-[#c69a2f]/30 hover:text-white cursor-pointer"
                >
                  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V3" />
                  </svg>
                  Unduh Susunan Acara
                </a>
              </div>
            </div>
          </div>
        </Section>

        {/* Lokasi */}
        {event.venues.map((venue, index) => (
          <React.Fragment key={venue.id}>
            <Section>
              <div className="text-center">
                <SectionTitle>
                  {event.venues.length > 1
                    ? `Lokasi Acara ${index + 1}`
                    : "Lokasi Acara"}
                </SectionTitle>

                <p className="mt-4 text-sm leading-relaxed text-white/90 font-serif">
                  <strong className="text-[#edd58c] text-base font-sans">{venue.name}</strong>
                  <br />
                  <span className="text-white/70 italic">{venue.address}</span>
                </p>

                {venue.mapsUrl && (
                  <a
                    href={venue.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-shimmer mt-3.5 inline-flex items-center gap-1.5 rounded-full border border-[#c69a2f]/60 bg-[#c69a2f]/20 px-5 py-2 text-xs font-bold uppercase tracking-wider text-[#edd58c] shadow-md transition-all duration-300 hover:scale-105 hover:bg-[#c69a2f]/30 hover:text-white cursor-pointer"
                  >
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    Lihat Peta
                  </a>
                )}

                <div className="mt-5 overflow-hidden rounded-3xl border-2 sm:border-[3px] border-[#c69a2f] shadow-[0_16px_50px_rgba(0,0,0,0.8),0_0_24px_rgba(198,154,47,0.3)]">
                  {venue.embedUrl ? (
                    <iframe
                      src={venue.embedUrl}
                      title={`Peta ${venue.name}`}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      className="h-[300px] w-full border-0"
                    />
                  ) : (
                    <div className="flex h-[200px] items-center justify-center bg-black/40 text-sm font-serif italic text-gray-400">
                      Peta belum tersedia
                    </div>
                  )}
                </div>

                {index === 0 && (
                  <div className="mt-6 w-full">
                    <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#edd58c]">
                      Denah Lokasi &amp; Area Parkir
                    </p>
                    <ImageCardLightbox
                      src="/media/denah-lokasi.png"
                      alt="Denah Lokasi Acara KNGREAT 2026 - Mercure Hotels Karawang"
                      width={1329}
                      height={940}
                      className="w-full"
                      enableZoomPan
                      downloadFileName="denah-lokasi-kngreat-2026.png"
                    />
                    <div className="mt-2.5 flex flex-wrap items-center justify-center gap-3">
                      <p className="text-[11px] font-serif italic text-white/70">
                        Ketuk gambar untuk memperbesar, pinch zoom, &amp; geser denah
                      </p>
                      <a
                        href="/media/denah-lokasi.png"
                        download="denah-lokasi-kngreat-2026.png"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#c69a2f]/60 bg-[#c69a2f]/15 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#edd58c] transition hover:bg-[#c69a2f]/30 hover:text-white cursor-pointer"
                      >
                        <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V3" />
                        </svg>
                        Unduh Denah
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </Section>
          </React.Fragment>
        ))}

        {/* Protokol */}
        <Section>
          <div className="text-center">
            <SectionTitle>Protokol Acara</SectionTitle>
            <p className="mx-auto mt-3 max-w-lg text-sm font-serif italic leading-relaxed text-white/80">
              Demi kelancaran dan kenyamanan bersama, mohon perhatikan ketentuan tata tertib berikut:
            </p>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {protocolItems.map((item) => (
                <OrnamentCard
                  key={item.key}
                  variant="dark"
                  className="flex items-center gap-4 text-left p-4 sm:p-5 transition-transform hover:-translate-y-1"
                >
                  <div className="relative shrink-0">
                    <ImageCardLightbox
                      src={item.image}
                      alt={item.alt}
                      width={120}
                      height={120}
                      className="w-14 h-14 p-1"
                      imageClassName="object-contain"
                      hasOrnament={false}
                    />
                  </div>
                  <p className="text-sm font-serif italic leading-relaxed text-white/95">
                    {item.content}
                  </p>
                </OrnamentCard>
              ))}

              {/* Tumbler & Goodie Bag */}
              <OrnamentCard
                variant="dark"
                className="sm:col-span-2 flex items-center gap-4 text-left p-4 sm:p-5 transition-transform hover:-translate-y-1"
              >
                <div className="relative shrink-0">
                  <ImageCardLightbox
                    src="/media/protocol/tumbler.png"
                    alt="Peserta dianjurkan membawa botol minum (tumbler) dan goodie bag pribadi"
                    width={120}
                    height={120}
                    className="w-14 h-14 p-1"
                    imageClassName="object-contain"
                    hasOrnament={false}
                  />
                </div>
                <p className="text-sm font-serif italic leading-relaxed text-white/95">
                  Peserta dianjurkan membawa{" "}
                  <strong className="font-semibold not-italic text-[#edd58c]">
                    botol minum (tumbler)
                  </strong>{" "}
                  dan{" "}
                  <strong className="font-semibold not-italic text-[#edd58c]">
                    goodie bag pribadi
                  </strong>
                  .
                </p>
              </OrnamentCard>

              {/* Pengambilan Lunch */}
              <OrnamentCard
                variant="dark"
                className="sm:col-span-2 flex flex-col sm:flex-row items-start sm:items-center gap-4 text-left p-4 sm:p-6 transition-transform hover:-translate-y-1"
              >
                <div className="relative shrink-0">
                  <ImageCardLightbox
                    src="/media/protocol/lunch.svg"
                    alt="Ketentuan Pengambilan Lunch"
                    width={120}
                    height={120}
                    className="w-14 h-14 p-1"
                    imageClassName="object-contain"
                    hasOrnament={false}
                    modalDetails={
                      <div>
                        <h4 className="font-cinzel text-sm sm:text-base font-bold uppercase tracking-[0.12em] text-[#edd58c]">
                          Ketentuan Pengambilan Lunch
                        </h4>
                        <ol className="mt-2.5 space-y-2 text-xs sm:text-sm font-serif italic leading-relaxed text-white/95 list-[lower-alpha] pl-5">
                          <li>
                            Sistem penyajian menggunakan{" "}
                            <strong className="font-semibold not-italic text-[#edd58c]">
                              Buffet / Prasmanan
                            </strong>
                            .
                          </li>
                          <li>
                            Setiap peserta hanya berhak atas{" "}
                            <strong className="font-semibold not-italic text-[#edd58c]">
                              1 (satu) <em>lunch plate</em>
                            </strong>{" "}
                            melalui{" "}
                            <strong className="font-semibold not-italic text-[#edd58c]">
                              Scan QR Code
                            </strong>
                            .
                          </li>
                          <li>
                            Dianjurkan mengambil makanan{" "}
                            <strong className="font-semibold not-italic text-[#edd58c]">
                              secukupnya sesuai kebutuhan
                            </strong>
                            .
                          </li>
                          <li>
                            Setelah selesai makan, silakan letakkan piring kotor di{" "}
                            <strong className="font-semibold not-italic text-[#edd58c]">
                              tempat yang telah disediakan
                            </strong>{" "}
                            (
                            <strong className="font-semibold not-italic text-[#f6ad55]">
                              tidak diperkenankan
                            </strong>{" "}
                            menyimpannya di bawah kursi).
                          </li>
                        </ol>
                      </div>
                    }
                  />
                </div>
                <div className="flex-1">
                  <h3 className="font-cinzel text-sm sm:text-base font-bold uppercase tracking-[0.12em] text-[#edd58c]">
                    Ketentuan Pengambilan Lunch
                  </h3>
                  <ol className="mt-2 space-y-1.5 text-sm font-serif italic leading-relaxed text-white/95 list-[lower-alpha] pl-5">
                    <li>
                      Sistem penyajian menggunakan{" "}
                      <strong className="font-semibold not-italic text-[#edd58c]">
                        Buffet / Prasmanan
                      </strong>
                      .
                    </li>
                    <li>
                      Setiap peserta hanya berhak atas{" "}
                      <strong className="font-semibold not-italic text-[#edd58c]">
                        1 (satu) <em>lunch plate</em>
                      </strong>{" "}
                      melalui{" "}
                      <strong className="font-semibold not-italic text-[#edd58c]">
                        Scan QR Code
                      </strong>
                      .
                    </li>
                    <li>
                      Dianjurkan mengambil makanan{" "}
                      <strong className="font-semibold not-italic text-[#edd58c]">
                        secukupnya sesuai kebutuhan
                      </strong>
                      .
                    </li>
                    <li>
                      Setelah selesai makan, silakan letakkan piring kotor di{" "}
                      <strong className="font-semibold not-italic text-[#edd58c]">
                        tempat yang telah disediakan
                      </strong>{" "}
                      (
                      <strong className="font-semibold not-italic text-[#f6ad55]">
                        tidak diperkenankan
                      </strong>{" "}
                      menyimpannya di bawah kursi).
                    </li>
                  </ol>
                </div>
              </OrnamentCard>
            </div>
          </div>
        </Section>

        {/* Footer */}
        <footer className="snap-footer relative z-10 px-4 py-12 text-center border-t border-[#c69a2f]/20 bg-black/70 backdrop-blur-md">
          <a
            href="/doorprize"
            className="mb-5 inline-flex items-center rounded-full border border-[#c69a2f]/40 bg-[#c69a2f]/10 px-4 py-2 text-xs font-bold text-[#edd58c] transition hover:border-[#edd58c]/70 hover:bg-[#c69a2f]/20"
          >
            Cek Pemenang Doorprize
          </a>
          <p className="text-xs text-white/60 font-serif">
            &copy; {new Date().getFullYear()} Nandur Studio. All rights
            reserved.
          </p>
          <p className="mt-1.5 flex items-center justify-center gap-1.5 text-xs text-[#a89368] font-serif">
            <span>Web Invitation by</span>
            <svg
              aria-hidden="true"
              viewBox="0 0 42 24"
              fill="none"
              className="h-5 w-8 shrink-0 text-[#edd58c] animate-arrow-nudge drop-shadow-[0_2px_6px_rgba(237,213,140,0.45)]"
            >
              <path
                d="M3 5C10 2 18 14 27 13C31 12.5 34.5 11.5 38 11"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
              <path
                d="M32.5 7.2L39 11L33.2 15.6"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <a
              href="https://nandurstudio.com/invites/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#edd58c] underline-offset-4 hover:underline cursor-pointer drop-shadow-[0_2px_10px_rgba(237,213,140,0.35)]"
            >
              Nandur Studio Event
            </a>
          </p>
        </footer>
      </main>
    </InvitationShell>
  );
}
