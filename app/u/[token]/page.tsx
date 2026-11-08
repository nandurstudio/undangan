import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { cache } from "react";

import Countdown from "@/components/invitation/Countdown";
import InvitationShell from "@/components/invitation/InvitationShell";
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
      <main
        className="min-h-screen bg-[url(/media/cover_rat2.jpg)] bg-cover bg-center bg-no-repeat"
      >
        {/* Hero Section: Replikasi 100% desain logo_rat_time.png secara dinamis */}
        <section className="snap-section relative flex h-screen h-[100dvh] flex-col items-center justify-between px-4 pt-10 pb-6 sm:pt-14 sm:pb-8 overflow-hidden">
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
        <Section>
          <Paper>
            <p className="text-sm text-muted">Kepada Bapak/Ibu/Saudara/i,</p>
            <p className="mt-2 font-display text-3xl italic text-red-ink sm:text-4xl">
              {guest.name}
            </p>
            {guest.department && (
              <p className="mt-1 text-sm text-muted">{guest.department}</p>
            )}

            <p className="mx-auto mt-6 max-w-md text-sm leading-relaxed text-ink">
              Dengan senang hati, kami mengundang Anda untuk hadir di acara{" "}
              <strong>{event.title}</strong>
              {event.subtitle ? ` ${event.subtitle}` : ""}.
            </p>

            <p className="mt-5 text-sm text-ink">
              Silakan tunjukkan QR Code di bawah ini untuk memasuki tempat
              acara:
            </p>

            <div className="mx-auto mt-4 w-fit rounded-2xl border border-black/10 bg-white p-3 shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qr}
                alt={`QR Code ${guest.name}`}
                width={220}
                height={220}
                className="h-auto w-[220px]"
              />
            </div>

            <p className="mt-3 text-xs text-muted">
              Sesi: {guest.session?.name ?? "Belum ditentukan"}
            </p>

            {guest.checkIns.length > 0 && (
              <p className="mt-2 inline-block rounded-full bg-leaf/15 px-4 py-1.5 text-xs font-semibold text-leaf">
                Sudah check-in pada {shortDate(guest.checkIns[0].checkedInAt)}
              </p>
            )}
          </Paper>
        </Section>

        {/* Reservasi + guestbook */}
        <Section>
          <div className="text-center">
            <SectionTitle>Reservasi Kehadiran</SectionTitle>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl bg-white/85 p-5 shadow-sm backdrop-blur-sm sm:p-6">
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
            </div>

            <div className="rounded-2xl bg-white/85 p-5 shadow-sm backdrop-blur-sm sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-muted">
                  Buku Tamu
                </h3>
                <span className="rounded-full bg-cream px-3 py-1 text-xs font-semibold text-ink">
                  {guestbook.length} ucapan
                </span>
              </div>

              <div className="mt-4 max-h-[420px] space-y-4 overflow-y-auto pr-1">
                {guestbook.length === 0 && (
                  <p className="text-sm text-muted">
                    Belum ada ucapan. Jadilah yang pertama!
                  </p>
                )}

                {guestbook.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-black/5 bg-white p-3.5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-sm text-ink">
                        {item.guest.name}
                      </strong>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                          attendanceClass[item.attendance]
                        }`}
                      >
                        {attendanceLabel[item.attendance]}
                      </span>
                    </div>
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink/90">
                      {item.wish}
                    </p>
                    <p className="mt-1.5 text-[11px] text-muted">
                      {shortDate(item.updatedAt)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {statCards.map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl bg-white/85 px-3 py-4 text-center shadow-sm backdrop-blur-sm"
              >
                <div className="font-display text-2xl text-ink">
                  {stat.value}
                </div>
                <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* Host */}
        <Section>
          <div className="text-center">
            <SectionTitle>Master of Ceremony</SectionTitle>

            <div className="mx-auto mt-6 max-w-xl overflow-hidden rounded-2xl shadow-lg">
              <Image
                src="/media/hosts.png"
                alt="Host acara"
                width={900}
                height={600}
                sizes="(max-width: 768px) 100vw, 576px"
                className="h-auto w-full"
              />
            </div>

            <p className="mt-6 font-display text-3xl italic text-red-ink sm:text-4xl">
              {event.hostNames}
            </p>
            {event.quote && (
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink/80">
                {event.quote}
              </p>
            )}
          </div>
        </Section>

        {/* Tanggal + countdown */}
        <Section>
          <div className="text-center">
            <div
              className="bg-[url(/media/separator.png)] bg-contain bg-top bg-no-repeat pb-14 font-display text-4xl text-white drop-shadow-[3px_3px_3px_#917c52] sm:text-5xl"
            >
              {bigDate(event.eventDate)}
            </div>

            <p className="mt-2 text-sm text-ink">
              {formatDateId(event.eventDate, true)} WIB
            </p>

            <div className="mx-auto mt-6 max-w-md">
              <Countdown targetIso={event.eventDate.toISOString()} />
            </div>

            <a
              href={calendarUrl(event)}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-block rounded-xl bg-[#181818] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-black"
            >
              Tambah ke Google Kalender
            </a>

            <div className="mx-auto mt-8 max-w-xl overflow-hidden rounded-2xl shadow-lg">
              <Image
                src="/media/schedule.png"
                alt="Susunan acara"
                width={1200}
                height={1600}
                sizes="(max-width: 768px) 100vw, 576px"
                className="h-auto w-full"
              />
            </div>
          </div>
        </Section>

        {/* Lokasi */}
        {event.venues.map((venue, index) => (
          <Section key={venue.id}>
            <div className="text-center">
              <SectionTitle>Lokasi {index + 1}</SectionTitle>

              <p className="mt-4 text-sm leading-relaxed text-ink">
                <strong>{venue.name}</strong>
                <br />
                {venue.address}
              </p>

              {venue.mapsUrl && (
                <a
                  href={venue.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-block rounded-xl bg-[#181818] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-black"
                >
                  Lihat Peta
                </a>
              )}

              <div className="mt-5 overflow-hidden rounded-2xl border border-black/10 shadow-sm">
                {venue.embedUrl ? (
                  <iframe
                    src={venue.embedUrl}
                    title={`Peta ${venue.name}`}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="h-[300px] w-full border-0"
                  />
                ) : (
                  <div className="flex h-[200px] items-center justify-center bg-white/70 text-sm text-muted">
                    Peta belum tersedia
                  </div>
                )}
              </div>
            </div>
          </Section>
        ))}

        {/* Protokol */}
        <Section>
          <div className="text-center">
            <SectionTitle>Protokol</SectionTitle>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-ink/80">
              Demi kelancaran acara, mohon mengikuti ketentuan yang sudah
              ditetapkan panitia berikut ini.
            </p>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {protocolItems.map((item) => (
                <div
                  key={item.text}
                  className="rounded-2xl bg-white/85 p-5 shadow-sm backdrop-blur-sm"
                >
                  <Image
                    src={item.image}
                    alt=""
                    width={72}
                    height={72}
                    className="mx-auto h-16 w-16 object-contain"
                  />
                  <p className="mt-3 text-sm leading-relaxed text-ink">
                    {item.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </Section>

        {/* Footer */}
        <footer className="px-4 py-10 text-center">
          <p className="text-xs text-ink/70">
            &copy; {new Date().getFullYear()} Nandur Studio. All rights
            reserved.
          </p>
          <p className="mt-1 text-xs text-muted">
            Web Invitation by{" "}
            <a
              href="https://www.nandurstudio.com"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-ink underline-offset-2 hover:underline"
            >
              Nandur Studio Event
            </a>
          </p>
        </footer>
      </main>
    </InvitationShell>
  );
}
