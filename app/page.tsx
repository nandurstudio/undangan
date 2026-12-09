import type { Metadata } from "next";
import Link from "next/link";

import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "KNGREAT 2026 — Digital Invitation & Event Telemetry | Nandur Studio",
  description:
    "Platform undangan digital eksklusif, RSVP real-time, QR Check-in, dan Live Display oleh Nandur Studio Invites.",
};

function pct(part: number, total: number): string {
  if (!total) return "0%";
  return `${(Math.round((part / total) * 1000) / 10).toFixed(1)}%`;
}

export default async function Home() {
  const activeEvent = await prisma.event.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true, subtitle: true, venue: true, eventDate: true },
  });

  const [totalGuests, sentCount, openedCount, hadirCount, checkedInCount] = activeEvent
    ? await Promise.all([
        prisma.guest.count({ where: { eventId: activeEvent.id } }),
        prisma.guest.count({ where: { eventId: activeEvent.id, sentAt: { not: null } } }),
        prisma.guest.count({
          where: { eventId: activeEvent.id, firstOpenedAt: { not: null } },
        }),
        prisma.guest.count({
          where: { eventId: activeEvent.id, rsvp: { is: { attendance: "HADIR" } } },
        }),
        prisma.guest.count({
          where: { eventId: activeEvent.id, checkIns: { some: { category: "ABSENSI" } } },
        }),
      ])
    : [0, 0, 0, 0, 0];

  const eventDateText = activeEvent?.eventDate
    ? new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Jakarta",
      }).format(new Date(activeEvent.eventDate))
    : "Senin, 14 Desember 2026";

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#0b0d12] px-4 py-10 text-[#f6ecd4] sm:px-6 sm:py-14">
      {/* Subtle Ambient Gold Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(198,154,47,0.16),transparent_42%),radial-gradient(circle_at_80%_85%,rgba(237,213,140,0.12),transparent_45%)]"
      />

      <div className="relative z-10 mx-auto max-w-5xl space-y-8">
        {/* Hero Ad & Brand Banner */}
        <section className="rounded-3xl border border-[#c69a2f]/40 bg-[#14171f]/90 p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop-blur-md sm:p-10">
          <p className="font-sans text-[11px] font-bold uppercase tracking-[0.28em] text-[#c69a2f]">
            Powered by Nandur Studio &bull; Nandur Invites
          </p>
          <h1 className="mt-3 font-serif text-3xl font-bold tracking-wide text-[#edd58c] sm:text-5xl">
            {activeEvent?.title ?? "KNGREAT 2026"}{" "}
            <span className="font-normal italic text-[#f6ecd4]">
              {activeEvent?.subtitle ?? "GRAMMY"}
            </span>
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#d7ceb8] sm:text-base">
            Undangan digital interaktif dengan tiket 3D, RSVP real-time, QR Check-in 4 sesi, dan
            dashboard monitoring terpusat.{" "}
            <strong className="text-[#edd58c]">
              Butuh undangan digital untuk acara perusahaan, gala dinner, atau pernikahan Anda?
            </strong>
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a
              href="https://nandurstudio.com/invites/"
              target="_blank"
              rel="noopener noreferrer"
              className="animate-nandur-teeter inline-flex items-center gap-2 rounded-full border border-[#edd58c]/60 bg-gradient-to-r from-[#c69a2f] via-[#edd58c] to-[#b58a24] px-7 py-3 text-xs font-extrabold uppercase tracking-wider text-[#0b0d12] shadow-[0_10px_28px_rgba(198,154,47,0.35)] transition hover:brightness-110"
            >
              <span>Buat Undangan di Nandur Studio / Invites</span>
              <span aria-hidden="true">&rarr;</span>
            </a>
            <Link
              href="/live"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-3 text-xs font-semibold text-white/85 transition hover:border-[#c69a2f]/50 hover:text-[#edd58c]"
            >
              Live Display
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-3 text-xs font-semibold text-white/85 transition hover:border-[#c69a2f]/50 hover:text-[#edd58c]"
            >
              Admin Dashboard
            </Link>
          </div>

          <p className="mt-4 text-xs text-[#a89368]">
            {eventDateText} &bull; {activeEvent?.venue ?? "Mercure Hotel Karawang"}
          </p>
        </section>

        {/* Live Telemetry Section */}
        <section className="rounded-3xl border border-white/10 bg-[#14171f]/85 p-6 shadow-xl backdrop-blur-md sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#c69a2f]">
                Live Event Telemetry
              </p>
              <h2 className="mt-0.5 font-serif text-xl font-bold text-white">
                Statistik Undangan &amp; Kehadiran Real-Time
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              Live Database
            </span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              { label: "Total Tamu", val: totalGuests, sub: "Terdaftar", cls: "text-white" },
              {
                label: "Terkirim (Sent)",
                val: sentCount,
                sub: pct(sentCount, totalGuests),
                cls: "text-emerald-300",
              },
              {
                label: "Dibuka",
                val: openedCount,
                sub: pct(openedCount, totalGuests),
                cls: "text-sky-300",
              },
              {
                label: "Konfirmasi Join",
                val: hadirCount,
                sub: pct(hadirCount, totalGuests),
                cls: "text-[#edd58c]",
              },
              {
                label: "Check-in Lokasi",
                val: checkedInCount,
                sub: pct(checkedInCount, totalGuests),
                cls: "text-purple-300",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-white/10 bg-black/35 p-4 text-center"
              >
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/50">
                  {item.label}
                </p>
                <p className={`mt-1 font-display text-2xl font-bold sm:text-3xl ${item.cls}`}>
                  {item.val}
                </p>
                <p className="mt-0.5 text-[11px] text-white/45">{item.sub}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              { label: "Progres Pengiriman (Sent)", val: sentCount, color: "bg-emerald-400" },
              { label: "Tingkat Pembukaan Undangan", val: openedCount, color: "bg-sky-400" },
              { label: "Konfirmasi Hadir (RSVP)", val: hadirCount, color: "bg-[#edd58c]" },
            ].map((bar) => {
              const p = totalGuests ? Math.min(100, Math.round((bar.val / totalGuests) * 1000) / 10) : 0;
              return (
                <div
                  key={bar.label}
                  className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-white/70">{bar.label}</span>
                    <span className="font-bold text-[#edd58c]">{p}%</span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full ${bar.color}`}
                      style={{ width: `${p}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Footer */}
        <footer className="text-center text-xs text-white/55">
          <p>
            Ingin sistem undangan seperti ini? Hubungi{" "}
            <a
              href="https://nandurstudio.com/invites/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#edd58c] underline-offset-4 hover:underline"
            >
              nandurstudio.com/invites
            </a>
          </p>
        </footer>
      </div>
    </main>
  );
}
