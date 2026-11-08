import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import React, { cache } from "react";

import Countdown from "@/components/invitation/Countdown";
import GoldenSeparator from "@/components/invitation/GoldenSeparator";
import ImageCardLightbox from "@/components/invitation/ImageCardLightbox";
import InvitationShell from "@/components/invitation/InvitationShell";
import OrnamentCard from "@/components/invitation/OrnamentCard";
import QrLightbox from "@/components/invitation/QrLightbox";
import RsvpForm from "@/components/invitation/RsvpForm";
import Section, {
  Paper,
  SectionTitle,
} from "@/components/invitation/Section";
import {
  attendanceClass,
  attendanceLabel,
  getGuestbook,
  getInvitationByToken,
  getLiveStats,
} from "@/lib/invitation";
import { qrDataUrl } from "@/lib/qr";
import { formatDateId } from "@/lib/utils";

export const dynamic = "force-dynamic";

type PageParams = { params: Promise<{ token: string }> };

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
    image: "/media/protocol/tumbler.png",
    text: "Wajib membawa tumbler untuk yang sedang tidak berpuasa",
  },
  {
    image: "/media/protocol/team.png",
    text: "Gunakan dresscode sesuai ketentuan berupa monokrom (hitam-putih)",
  },
  {
    image: "/media/protocol/voucher.png",
    text: "Siapkan tiket virtual ini sebagai akses masuk",
  },
  {
    image: "/media/protocol/qr-scan.png",
    text: "Tunjukkan QR Code saat melakukan registrasi",
  },
];

export async function generateMetadata({
  params,
}: PageParams): Promise<Metadata> {
  const { token } = await params;
  const guest = await getGuest(token);

  if (!guest) {
    return { title: "Undangan tidak ditemukan" };
  }

  return {
    title: `${guest.event.title} — ${guest.name}`,
    description: guest.event.quote ?? undefined,
  };
}

export default async function InvitationPage({ params }: PageParams) {
  const { token } = await params;
  const guest = await getGuest(token);

  if (!guest) {
    notFound();
  }

  const { event } = guest;
  const [guestbook, stats, qr] = await Promise.all([
    getGuestbook(event.id),
    getLiveStats(event.id),
    qrDataUrl(
      `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/scan?t=${guest.token}`,
    ),
  ]);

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

  return (
    <InvitationShell>
      <main className="relative min-h-screen bg-[#0d0f12] text-white">
        {/* Luxury Dark Obsidian & Radial Gold Ambient Lighting */}
        <div className="fixed inset-0 pointer-events-none z-0">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[600px] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#00afef]/15 via-transparent to-transparent blur-2xl" />
          <div className="absolute top-1/3 left-1/4 w-[480px] h-[480px] bg-[radial-gradient(circle,_var(--tw-gradient-stops))] from-[#c69a2f]/10 via-transparent to-transparent blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-[radial-gradient(circle,_var(--tw-gradient-stops))] from-[#00afef]/8 via-transparent to-transparent blur-3xl" />
          {/* Subtle noise/texture overlay */}
          <div className="absolute inset-0 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:32px_32px] opacity-[0.035]" />
        </div>

        {/* Hero Section: Replikasi 100% desain logo_rat_time.png secara dinamis */}
        <section className="snap-section relative z-10 flex h-screen h-[100dvh] flex-col items-center justify-between px-4 pt-10 pb-6 sm:pt-14 sm:pb-8 overflow-hidden">
          {/* Main Hero Content (Tengah Layar) */}
          <div className="my-auto w-full max-w-xl flex flex-col items-center text-center">
            <div className="animate-hero-pulse flex flex-col items-center w-full">
              {/* 1. Header Lockup: Emblem + RAT YEAR + HOST + CARE & GROWTH */}
              <div className="flex items-center justify-center gap-4 sm:gap-6">
                <div className="relative h-24 w-24 sm:h-32 sm:w-32 md:h-36 md:w-36 shrink-0 drop-shadow-[0_6px_20px_rgba(0,175,239,0.4)]">
                  <Image
                    src="/media/emblem.png"
                    alt="Emblem"
                    fill
                    priority
                    sizes="(max-width: 640px) 96px, 144px"
                    className="object-contain"
                  />
                </div>

                <div className="flex flex-col text-left justify-center">
                  <span className="font-sans text-4xl sm:text-6xl md:text-7xl font-black italic tracking-normal text-[#00afef] leading-none drop-shadow-[0_3px_12px_rgba(0,175,239,0.45)]">
                    RAT {eventYear}
                  </span>
                  <span className="mt-2 sm:mt-2.5 font-sans text-sm sm:text-lg md:text-xl font-extrabold uppercase tracking-tight text-[#0099e8] leading-tight drop-shadow-sm">
                    {event.hostNames}
                  </span>
                  <span className="mt-1 sm:mt-1.5 font-sans text-xs sm:text-sm md:text-base font-bold uppercase tracking-[0.28em] text-[#009ae8] leading-tight">
                    CARE &amp; GROWTH
                  </span>
                </div>
              </div>

              {/* 2. Judul Acara: RAPAT ANGGOTA TAHUNAN (Font Wedding Alex Brush, 1 Baris Elegan) */}
              <h1 className="mt-6 sm:mt-8 font-wedding text-4xl sm:text-6xl md:text-7xl font-normal text-white whitespace-nowrap drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)] tracking-wide leading-tight">
                {event.title}
              </h1>

              {/* 3. Subjudul Acara: Periode Tahun Buku 2025 */}
              {event.subtitle && (
                <p className="mt-1 font-sans text-xs sm:text-sm md:text-base uppercase tracking-[0.28em] font-semibold text-white/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] whitespace-nowrap">
                  {event.subtitle}
                </p>
              )}

              {/* 4. Detail Acara Dinamis (Tanggal, Waktu, Tempat - Rata Kiri & Sejajar) */}
              <div className="mt-8 sm:mt-10 flex flex-col items-start gap-4 sm:gap-5 w-fit mx-auto px-4">
                {/* Tanggal */}
                <div className="flex items-center justify-start gap-3.5 sm:gap-4 text-white/95">
                  <div className="relative h-6 w-6 sm:h-7 sm:w-7 shrink-0 drop-shadow">
                    <Image
                      src="/media/icon_date.png"
                      alt="Tanggal"
                      fill
                      sizes="(max-width: 640px) 24px, 28px"
                      className="object-contain brightness-110"
                    />
                  </div>
                  <span className="font-sans text-base sm:text-lg md:text-xl font-semibold tracking-wide text-[#eadbda] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] whitespace-nowrap text-left">
                    {eventDateFormatted}
                  </span>
                </div>

                {/* Waktu */}
                <div className="flex items-center justify-start gap-3.5 sm:gap-4 text-white/95">
                  <div className="relative h-6 w-6 sm:h-7 sm:w-7 shrink-0 drop-shadow">
                    <Image
                      src="/media/icon_time.png"
                      alt="Waktu"
                      fill
                      sizes="(max-width: 640px) 24px, 28px"
                      className="object-contain brightness-110"
                    />
                  </div>
                  <span className="font-sans text-base sm:text-lg md:text-xl font-semibold tracking-wide text-[#a7dcf3] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] whitespace-nowrap text-left">
                    {eventTimeFormatted}
                  </span>
                </div>

                {/* Tempat / Lokasi */}
                <div className="flex items-center justify-start gap-3.5 sm:gap-4 text-white/95">
                  <div className="relative h-6 w-6 sm:h-7 sm:w-7 shrink-0 drop-shadow">
                    <Image
                      src="/media/icon_venue.png"
                      alt="Lokasi"
                      fill
                      sizes="(max-width: 640px) 24px, 28px"
                      className="object-contain brightness-110"
                    />
                  </div>
                  <span className="font-sans text-base sm:text-lg md:text-xl font-semibold tracking-wide text-[#ecc5c0] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] whitespace-nowrap text-left">
                    {venueSummary}
                  </span>
                </div>
              </div>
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

              <p className="mt-[1cqw] font-wedding text-2xl sm:text-3xl md:text-4xl text-[#00afef] leading-tight drop-shadow-sm">
                Kepada Bapak/Ibu/Saudara/i,
              </p>

              <h2 className="mt-[0.5cqw] font-display italic font-bold text-red-ink break-words leading-tight text-[clamp(26px,8cqw,46px)] drop-shadow-[0_2px_12px_rgba(235,28,39,0.18)]">
                {guest.name}
              </h2>

              {guest.department && (
                <div className="mt-[0.5cqw] inline-flex items-center gap-2">
                  <span className="h-px w-5 bg-gradient-to-r from-transparent to-[#c69a2f]/60" />
                  <p className="font-sans font-semibold uppercase tracking-wider text-muted text-[clamp(11px,3.2cqw,15px)]">
                    {guest.department}
                  </p>
                  <span className="h-px w-5 bg-gradient-to-l from-transparent to-[#c69a2f]/60" />
                </div>
              )}
            </div>

            {/* Paragraf Undangan & QR Lightbox */}
            <div className="flex flex-col items-center w-full my-auto py-[1cqw]">
              <p className="leading-snug text-ink/90 font-serif text-[clamp(13px,3.7cqw,18px)] max-w-[94%]">
                Dengan penuh rasa hormat &amp; sukacita, kami mengundang Anda untuk berkenan hadir pada agenda{" "}
                <span className="font-bold text-[#0099e8]">{event.title}</span>
                {event.subtitle ? ` ${event.subtitle}` : ""}.
              </p>

              <p className="mt-[1.5cqw] font-sans text-muted leading-snug text-[clamp(11px,3.2cqw,15px)]">
                Akses virtual — silakan tunjukkan QR Code berikut saat registrasi:
              </p>

              <QrLightbox
                qrSrc={qr}
                guestName={guest.name}
                sessionName={guest.session?.name ?? "Sesi 1"}
              />
            </div>

            {/* Sesi & Status Check-in */}
            <div className="flex flex-col items-center w-full pb-[1cqw]">
              <p className="font-sans text-[clamp(12px,3.4cqw,15px)] font-medium text-ink/80">
                Sesi: <span className="font-bold text-ink">{guest.session?.name ?? "Belum ditentukan"}</span>
              </p>

              {guest.checkIns.length > 0 && (
                <div className="mt-[1cqw] inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/90 px-3 py-0.5 shadow-sm">
                  <svg className="h-3 w-3 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  <span className="font-sans font-semibold text-emerald-700 text-[clamp(11px,3cqw,13px)]">
                    Sudah check-in ({shortDate(guest.checkIns[0].checkedInAt)})
                  </span>
                </div>
              )}
            </div>
          </Paper>
        </Section>

        {/* Separator Emas */}
        <GoldenSeparator />

        {/* Reservasi + guestbook */}
        <Section>
          <div className="text-center">
            <SectionTitle>Reservasi Kehadiran</SectionTitle>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <OrnamentCard variant="light" className="p-5 sm:p-7 backdrop-blur-md">
              <RsvpForm
                token={guest.token}
                invitedCount={guest.invitedCount}
                initial={
                  guest.rsvp
                    ? {
                        attendance: guest.rsvp.attendance,
                        guestCount: guest.rsvp.guestCount,
                        wish: guest.rsvp.wish,
                        delegateNik: guest.rsvp.delegateNik,
                      }
                    : null
                }
              />
            </OrnamentCard>

            <OrnamentCard variant="light" className="p-5 sm:p-7 backdrop-blur-md">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-wedding text-2xl font-bold tracking-normal text-[#917c52]">
                  Buku Tamu
                </h3>
                <span className="rounded-full border border-[#c69a2f]/40 bg-[#f6ecd4] px-3.5 py-1 text-xs font-bold text-[#735118]">
                  {guestbook.length} ucapan
                </span>
              </div>

              <div className="mt-4 max-h-[420px] space-y-4 overflow-y-auto pr-1">
                {guestbook.length === 0 && (
                  <p className="text-sm text-gray-500 py-6 text-center">
                    Belum ada ucapan. Jadilah yang pertama!
                  </p>
                )}

                {guestbook.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-gray-100 bg-[#fffdfa] p-4 shadow-sm hover:border-[#c69a2f]/40 transition-colors"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-sm text-gray-900 font-bold">
                        {item.guest.name}
                      </strong>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                          attendanceClass[item.attendance]
                        }`}
                      >
                        {attendanceLabel[item.attendance]}
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-gray-700">
                      {item.wish}
                    </p>
                    <p className="mt-2 text-[11px] font-medium text-gray-400">
                      {shortDate(item.updatedAt)}
                    </p>
                  </div>
                ))}
              </div>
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

        {/* Separator Emas */}
        <GoldenSeparator />

        {/* Host */}
        <Section>
          <div className="text-center">
            <SectionTitle>Master of Ceremony</SectionTitle>

            {/* Host Picture: Sesuai instruksi User, karena host adalah gambar PNG transparan,
                TIDAK BOLEH ditambahkan frame border/kotak. Ditampilkan borderless & alami dengan drop-shadow elegan. */}
            <div className="mx-auto mt-6 max-w-sm sm:max-w-md flex justify-center">
              <Image
                src="/media/hosts.png"
                alt="Host acara"
                width={500}
                height={560}
                priority
                className="h-auto w-auto max-h-[460px] object-contain drop-shadow-[0_16px_36px_rgba(0,0,0,0.85)] filter"
              />
            </div>

            <p className="mt-6 font-display text-3xl italic text-[#edd58c] sm:text-4xl drop-shadow-[0_2px_12px_rgba(237,213,140,0.35)]">
              {event.hostNames}
            </p>
            {event.quote && (
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-white/80 font-serif italic">
                &ldquo;{event.quote}&rdquo;
              </p>
            )}
          </div>
        </Section>

        {/* Separator Emas */}
        <GoldenSeparator />

        {/* Tanggal + countdown */}
        <Section>
          <div className="text-center">
            <div
              className="bg-[url(/media/separator.png)] bg-contain bg-top bg-no-repeat pb-14 font-display text-4xl text-[#edd58c] drop-shadow-[0_4px_16px_rgba(198,154,47,0.4)] sm:text-5xl"
            >
              {bigDate(event.eventDate)}
            </div>

            <p className="mt-2 text-sm text-[#00afef] font-semibold tracking-wide">
              {formatDateId(event.eventDate, true)} WIB
            </p>

            <div className="mx-auto mt-6 max-w-md">
              <Countdown targetIso={event.eventDate.toISOString()} />
            </div>

            <a
              href={calendarUrl(event)}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#c69a2f] bg-gradient-to-r from-[#c69a2f] via-[#edd58c] to-[#917c52] px-6 py-2.5 text-xs font-bold tracking-wider uppercase text-black shadow-[0_6px_20px_rgba(198,154,47,0.35)] transition-all duration-200 hover:scale-105 active:scale-95 hover:brightness-110"
            >
              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
              </svg>
              Tambah ke Google Kalender
            </a>

            <div className="mx-auto mt-8 max-w-xl">
              <ImageCardLightbox
                src="/media/schedule.png"
                alt="Susunan Acara RAT 2026"
                width={1200}
                height={1600}
                className="w-full"
              />
            </div>
          </div>
        </Section>

        {/* Lokasi */}
        {event.venues.map((venue, index) => (
          <React.Fragment key={venue.id}>
            <GoldenSeparator />
            <Section>
              <div className="text-center">
                <SectionTitle>Lokasi {index + 1}</SectionTitle>

                <p className="mt-4 text-sm leading-relaxed text-white/90">
                  <strong className="text-[#edd58c] text-base">{venue.name}</strong>
                  <br />
                  <span className="text-white/70">{venue.address}</span>
                </p>

                {venue.mapsUrl && (
                  <a
                    href={venue.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3.5 inline-flex items-center gap-1.5 rounded-full border border-[#00afef]/60 bg-[#00afef]/15 px-5 py-2 text-xs font-bold uppercase tracking-wider text-[#a7dcf3] transition hover:bg-[#00afef]/25 hover:text-white"
                  >
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    Lihat Peta
                  </a>
                )}

                <div className="mt-5 overflow-hidden rounded-3xl border border-[#c69a2f]/30 shadow-[0_12px_40px_rgba(0,0,0,0.6)]">
                  {venue.embedUrl ? (
                    <iframe
                      src={venue.embedUrl}
                      title={`Peta ${venue.name}`}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      className="h-[300px] w-full border-0"
                    />
                  ) : (
                    <div className="flex h-[200px] items-center justify-center bg-black/40 text-sm text-gray-400">
                      Peta belum tersedia
                    </div>
                  )}
                </div>
              </div>
            </Section>
          </React.Fragment>
        ))}

        {/* Separator Emas */}
        <GoldenSeparator />

        {/* Protokol */}
        <Section>
          <div className="text-center">
            <SectionTitle>Protokol Acara</SectionTitle>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-white/70">
              Demi kelancaran &amp; kenyamanan bersama, mohon mengikuti ketentuan tata tertib berikut:
            </p>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {protocolItems.map((item) => (
                <OrnamentCard
                  key={item.text}
                  variant="dark"
                  className="flex items-center gap-4 text-left p-4 sm:p-5 transition-transform hover:-translate-y-1"
                >
                  <div className="relative shrink-0">
                    <ImageCardLightbox
                      src={item.image}
                      alt={item.text}
                      width={120}
                      height={120}
                      className="w-16 h-16 rounded-2xl bg-black/40 p-2"
                      imageClassName="object-contain"
                      hasOrnament={false}
                    />
                  </div>
                  <p className="text-sm font-medium leading-relaxed text-white/90">
                    {item.text}
                  </p>
                </OrnamentCard>
              ))}
            </div>
          </div>
        </Section>

        {/* Footer */}
        <footer className="relative z-10 px-4 py-12 text-center border-t border-[#c69a2f]/20 bg-black/60 backdrop-blur-md">
          <p className="text-xs text-white/60">
            &copy; {new Date().getFullYear()} Nandur Studio. All rights
            reserved.
          </p>
          <p className="mt-1 text-xs text-[#a89368]">
            Web Invitation by{" "}
            <a
              href="https://www.nandurstudio.com"
              target="_blank"
              rel="noreferrer"
              className="font-bold text-[#edd58c] underline-offset-4 hover:underline"
            >
              Nandur Studio Event
            </a>
          </p>
        </footer>
      </main>
    </InvitationShell>
  );
}
