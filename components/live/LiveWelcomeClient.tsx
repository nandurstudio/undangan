"use client";

import { Maximize2, QrCode, Shield, Sparkles, Video, Volume2, VolumeX } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

type LiveEvent = {
  id: string;
  title: string;
  subtitle: string | null;
  hostNames: string;
  venue: string | null;
  eventDate: string;
};

type LiveStats = {
  totalInvited: number;
  attendingResponses: number;
  estimatedGuests: number;
  checkedInGuests: number;
};

type LiveCheckIn = {
  id: string;
  checkedInAt: string;
  guestCount: number;
  guest: {
    id: string;
    name: string;
    department: string | null;
  };
};

type LiveWish = {
  id: string;
  attendance: "MENUNGGU" | "HADIR" | "TIDAK_HADIR" | "DIWAKILKAN";
  wish: string | null;
  updatedAt: string;
  guest: {
    name: string;
    department: string | null;
  };
};

function toEmbedUrl(rawUrl: string): { kind: "iframe" | "video" | "none"; src: string } {
  const url = rawUrl.trim();
  if (!url) return { kind: "none", src: "" };

  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) {
    return { kind: "video", src: url };
  }

  try {
    const parsed = new URL(url);
    if (
      parsed.hostname.includes("youtube.com") ||
      parsed.hostname.includes("youtu.be")
    ) {
      let videoId = "";
      if (parsed.hostname.includes("youtu.be")) {
        videoId = parsed.pathname.replace("/", "");
      } else if (parsed.pathname.startsWith("/embed/")) {
        videoId = parsed.pathname.replace("/embed/", "");
      } else if (parsed.pathname.startsWith("/shorts/")) {
        videoId = parsed.pathname.replace("/shorts/", "");
      } else {
        videoId = parsed.searchParams.get("v") ?? "";
      }
      if (videoId) {
        return {
          kind: "iframe",
          src: `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&loop=1&playlist=${videoId}&rel=0`,
        };
      }
    }
  } catch {
    // Fallback below
  }

  return { kind: "iframe", src: url };
}

function formatClockWib(date: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(date);
}

function formatShortTime(iso: string) {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

function playWelcomeChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [587.33, 880]; // D5 -> A5
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      osc.connect(gain);
      gain.connect(ctx.destination);
      const start = ctx.currentTime + idx * 0.12;
      gain.gain.setValueAtTime(0.06, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
      osc.start(start);
      osc.stop(start + 0.35);
    });
  } catch {
    // Ignore autoplay audio restrictions
  }
}

export default function LiveWelcomeClient({
  initialEvent,
  initialStats,
  initialCheckIns,
  initialWishes,
  initialVideoUrl,
}: {
  initialEvent: LiveEvent;
  initialStats: LiveStats;
  initialCheckIns: LiveCheckIn[];
  initialWishes: LiveWish[];
  initialVideoUrl: string;
}) {
  const [eventData, setEventData] = useState<LiveEvent>(initialEvent);
  const [stats, setStats] = useState<LiveStats>(initialStats);
  const [checkIns, setCheckIns] = useState<LiveCheckIn[]>(initialCheckIns);
  const [wishes, setWishes] = useState<LiveWish[]>(initialWishes);
  const [welcomeBanner, setWelcomeBanner] = useState<LiveCheckIn | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [clockText, setClockText] = useState("--:--:--");

  const [videoUrl, setVideoUrl] = useState(initialVideoUrl);
  const [draftVideoUrl, setDraftVideoUrl] = useState(initialVideoUrl);
  const [showVideoConfig, setShowVideoConfig] = useState(false);

  const lastCheckInIdRef = useRef<string | null>(
    initialCheckIns[0]?.id ?? null,
  );
  const soundEnabledRef = useRef(soundEnabled);
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  // Restore saved video URL from localStorage if query param wasn't provided
  useEffect(() => {
    if (initialVideoUrl) return;
    const timer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem("kngreat_live_video_url");
        if (saved) {
          setVideoUrl(saved);
          setDraftVideoUrl(saved);
        }
      } catch {
        // Ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialVideoUrl]);

  // Live WIB Clock
  useEffect(() => {
    const updateClock = () => setClockText(formatClockWib(new Date()));
    const init = window.setTimeout(updateClock, 0);
    const timer = window.setInterval(updateClock, 1000);
    return () => {
      window.clearTimeout(init);
      window.clearInterval(timer);
    };
  }, []);

  const pollLive = useCallback(async () => {
    try {
      const res = await fetch("/api/live", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (!data.ok) return;

      if (data.event) setEventData(data.event);
      setStats(data.stats);
      setCheckIns(data.recentCheckIns);
      setWishes(data.recentWishes);

      const newest: LiveCheckIn | undefined = data.recentCheckIns?.[0];
      if (newest && newest.id !== lastCheckInIdRef.current) {
        lastCheckInIdRef.current = newest.id;
        setWelcomeBanner(newest);
        if (soundEnabledRef.current) {
          playWelcomeChime();
        }
        window.setTimeout(() => {
          setWelcomeBanner((curr) => (curr?.id === newest.id ? null : curr));
        }, 6000);
      }
    } catch {
      // Retry next interval
    }
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      void pollLive();
    }, 2500);
    return () => window.clearInterval(interval);
  }, [pollLive]);

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen();
    } else {
      void document.exitFullscreen();
    }
  }

  function saveVideoConfig(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = draftVideoUrl.trim();
    setVideoUrl(cleaned);
    try {
      if (cleaned) {
        window.localStorage.setItem("kngreat_live_video_url", cleaned);
      } else {
        window.localStorage.removeItem("kngreat_live_video_url");
      }
    } catch {
      // Ignore storage errors
    }
    setShowVideoConfig(false);
  }

  const latestGuest = checkIns[0] ?? null;
  const embedded = toEmbedUrl(videoUrl);
  const eventYear = String(new Date(eventData.eventDate).getFullYear());
  const eventTitleWithYear = eventData.title.includes(eventYear)
    ? eventData.title
    : `${eventData.title} ${eventYear}`;

  return (
    <main className="min-h-dvh bg-[#0d0f12] text-white flex flex-col justify-between p-4 sm:p-6 overflow-x-clip">
      {/* Spotlight Overlay Saat Tamu Baru Scan */}
      {welcomeBanner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-fade-up">
          <div className="w-full max-w-2xl rounded-3xl border-2 border-[#edd58c] bg-gradient-to-b from-[#1a1d24] to-[#0d0f12] p-8 sm:p-12 text-center shadow-[0_0_80px_rgba(198,154,47,0.45)]">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#c69a2f]/60 bg-[#c69a2f]/20 px-4 py-1 text-xs font-bold uppercase tracking-[0.28em] text-[#edd58c]">
              Selamat Datang
            </span>
            <h2 className="mt-5 font-cinzel text-3xl sm:text-5xl font-black uppercase tracking-wide text-white drop-shadow">
              {welcomeBanner.guest.name}
            </h2>
            {welcomeBanner.guest.department && (
              <p className="mt-2 font-sans text-base sm:text-xl font-semibold tracking-wider text-[#edd58c]">
                {welcomeBanner.guest.department}
              </p>
            )}
            <p className="mt-4 font-serif italic text-sm text-white/75">
              Terima kasih telah hadir di {eventTitleWithYear} &bull;{" "}
              {formatShortTime(welcomeBanner.checkedInAt)} WIB
            </p>
          </div>
        </div>
      )}

      {/* Header Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#c69a2f]/30 bg-[#14171d]/95 px-5 py-3.5">
        <div className="flex items-center gap-3.5">
          <div className="relative h-11 w-11 shrink-0">
            <Image
              src="/media/emblem.png"
              alt="Emblem"
              fill
              sizes="44px"
              className="object-contain"
            />
          </div>
          <div>
            <h1 className="font-cinzel text-lg sm:text-2xl font-bold uppercase tracking-[0.14em] text-[#edd58c] leading-none">
              {eventTitleWithYear}
            </h1>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/65">
              {eventData.hostNames} &bull; {eventData.venue ?? "Mercure Hotel Karawang"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Live Counters */}
          <div className="flex items-center gap-2 rounded-xl border border-[#c69a2f]/30 bg-black/40 px-3.5 py-2">
            <div className="text-center pr-3 border-r border-white/10">
              <div className="font-display text-xl font-bold text-[#edd58c] leading-none">
                {stats.checkedInGuests}
              </div>
              <div className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-white/55">
                Hadir
              </div>
            </div>
            <div className="text-center pr-3 border-r border-white/10">
              <div className="font-display text-xl font-bold text-emerald-400 leading-none">
                {stats.estimatedGuests}
              </div>
              <div className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-white/55">
                RSVP
              </div>
            </div>
            <div className="text-center">
              <div className="font-display text-xl font-bold text-white/90 leading-none">
                {stats.totalInvited}
              </div>
              <div className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-white/55">
                Tamu
              </div>
            </div>
          </div>

          {/* Clock */}
          <div className="rounded-xl border border-white/10 bg-black/40 px-3.5 py-2 font-mono text-sm font-bold text-[#edd58c]">
            {clockText} WIB
          </div>

          {/* Controls & Shortcuts */}
          <a
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white/80 hover:border-[#c69a2f]/50 hover:text-[#edd58c]"
          >
            <Shield className="h-3.5 w-3.5 text-[#edd58c]" />
            <span>Admin</span>
          </a>
          <a
            href="/scan"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white/80 hover:border-emerald-400/50 hover:text-emerald-300"
          >
            <QrCode className="h-3.5 w-3.5 text-emerald-300" />
            <span>Scanner</span>
          </a>
          <button
            type="button"
            onClick={() => setSoundEnabled((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white/80 hover:bg-white/10 cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-emerald-300" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-white/45" />
            )}
            <span>{soundEnabled ? "Suara: ON" : "Suara: OFF"}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowVideoConfig((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#c69a2f]/40 bg-[#c69a2f]/15 px-3 py-2 text-xs font-semibold text-[#edd58c] hover:bg-[#c69a2f]/25 cursor-pointer"
          >
            <Video className="h-3.5 w-3.5" />
            <span>Video Embed</span>
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white/80 hover:bg-white/10 cursor-pointer"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span>Fullscreen</span>
          </button>
        </div>
      </header>

      {/* Video Config Bar (Collapsible) */}
      {showVideoConfig && (
        <form
          onSubmit={saveVideoConfig}
          className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-[#c69a2f]/40 bg-[#14171d] p-4"
        >
          <input
            type="url"
            value={draftVideoUrl}
            onChange={(e) => setDraftVideoUrl(e.target.value)}
            placeholder="Tempel link YouTube (contoh: https://www.youtube.com/watch?v=...) atau URL .mp4"
            className="flex-1 min-w-[260px] rounded-xl border border-white/15 bg-black/50 px-4 py-2 text-xs text-white outline-none focus:border-[#edd58c]"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#edd58c] px-4 py-2 text-xs font-bold text-black hover:brightness-110"
          >
            Terapkan Video
          </button>
          <button
            type="button"
            onClick={() => {
              setDraftVideoUrl("");
              setVideoUrl("");
              window.localStorage.removeItem("kngreat_live_video_url");
              setShowVideoConfig(false);
            }}
            className="rounded-xl border border-white/15 px-3 py-2 text-xs text-white/70 hover:bg-white/10"
          >
            Reset
          </button>
        </form>
      )}

      {/* Main Content Grid */}
      <div className="my-4 flex-1 grid gap-4 lg:grid-cols-12">
        {/* Kolom Kiri: Welcome Banner + Video Embed */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {/* Welcome Card */}
          <div className="rounded-3xl border border-[#c69a2f]/40 bg-gradient-to-br from-[#171b22] via-[#12141a] to-[#0d0f12] p-5 sm:p-6 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.25em] text-[#edd58c]">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                Live Welcoming
              </span>
              {latestGuest && (
                <span className="text-xs text-white/55">
                  Check-in pukul {formatShortTime(latestGuest.checkedInAt)} WIB
                </span>
              )}
            </div>

            {latestGuest ? (
              <div className="mt-3">
                <p className="font-serif italic text-sm text-white/70">
                  Selamat datang kepada:
                </p>
                <h2 className="mt-1 font-cinzel text-2xl sm:text-4xl font-black uppercase tracking-wide text-white">
                  {latestGuest.guest.name}
                </h2>
                {latestGuest.guest.department && (
                  <p className="mt-1 text-sm font-semibold text-[#edd58c]">
                    {latestGuest.guest.department}
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-3">
                <h2 className="font-cinzel text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[#edd58c]">
                  Selamat Datang di {eventTitleWithYear}
                </h2>
                <p className="mt-1 text-sm text-white/70 font-serif italic">
                  Silakan melakukan registrasi QR Code di meja penerima tamu.
                </p>
              </div>
            )}
          </div>

          {/* Video Embed 16:9 */}
          <div className="relative flex-1 min-h-[260px] aspect-video w-full overflow-hidden rounded-3xl border border-[#c69a2f]/35 bg-black shadow-2xl">
            {embedded.kind === "iframe" ? (
              <iframe
                src={embedded.src}
                title="Event Video"
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                className="h-full w-full border-0"
              />
            ) : embedded.kind === "video" ? (
              <video
                src={embedded.src}
                autoPlay
                loop
                muted
                playsInline
                controls
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="relative flex h-full w-full flex-col items-center justify-center bg-cover bg-center p-6 text-center"
                style={{ backgroundImage: "url(/media/cover-paper.jpg)" }}
              >
                <div className="absolute inset-0 bg-black/55" />
                <div className="relative z-10 flex flex-col items-center">
                  <Image
                    src="/media/emblem.png"
                    alt="KNGREAT 2026 — GRAMMY"
                    width={220}
                    height={220}
                    className="h-auto w-36 sm:w-44 object-contain drop-shadow-[0_6px_20px_rgba(0,0,0,0.85)]"
                  />
                  <p className="mt-4 font-calligraphic italic text-2xl sm:text-3xl text-[#edd58c]">
                    Gathering of Remarkable Achievements
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowVideoConfig(true)}
                    className="mt-4 rounded-full border border-[#c69a2f]/50 bg-black/60 px-4 py-1.5 text-xs font-semibold text-[#edd58c] hover:bg-[#c69a2f]/20"
                  >
                    + Sematkan Video YouTube / MP4
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Kolom Kanan: Check-in Terbaru & Buku Tamu */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Check-in Terbaru */}
          <section className="rounded-3xl border border-[#c69a2f]/30 bg-[#14171d] p-4 sm:p-5">
            <h3 className="font-cinzel text-sm font-bold uppercase tracking-wider text-[#edd58c] pb-2.5 border-b border-white/10">
              Tamu Baru Tiba ({stats.checkedInGuests})
            </h3>
            <div className="mt-3 space-y-2 max-h-[240px] overflow-y-auto scrollbar-thin pr-1">
              {checkIns.length === 0 ? (
                <p className="text-xs text-white/50 italic">
                  Belum ada tamu yang check-in.
                </p>
              ) : (
                checkIns.map((c, idx) =>
                  idx === 0 ? (
                    <div
                      key={c.id}
                      className="rounded-2xl border border-[#c69a2f]/65 bg-gradient-to-r from-[#c69a2f]/20 via-[#1a1d24] to-[#14171d] px-3.5 py-2.5 shadow-[0_8px_24px_rgba(198,154,47,0.18)]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#edd58c]/40 bg-[#c69a2f]/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#edd58c]">
                          <Sparkles className="h-2.5 w-2.5" />
                          Tamu Terakhir Tiba
                        </span>
                        <span className="text-[11px] font-bold text-[#edd58c]">
                          {formatShortTime(c.checkedInAt)} WIB
                        </span>
                      </div>
                      <p className="mt-1 truncate font-cinzel text-base sm:text-lg font-extrabold uppercase tracking-wide text-white">
                        {c.guest.name}
                      </p>
                      <p className="truncate text-[11px] font-medium text-[#edd58c]/85">
                        {c.guest.department ?? "Umum"}
                      </p>
                    </div>
                  ) : (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/5 bg-black/35 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs sm:text-sm font-semibold text-white">
                          {c.guest.name}
                        </p>
                        <p className="truncate text-[11px] text-white/55">
                          {c.guest.department ?? "Umum"}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] font-semibold text-[#edd58c]">
                        {formatShortTime(c.checkedInAt)}
                      </span>
                    </div>
                  ),
                )
              )}
            </div>
          </section>

          {/* Buku Tamu & Ucapan Live */}
          <section className="flex-1 rounded-3xl border border-[#c69a2f]/30 bg-[#14171d] p-4 sm:p-5 flex flex-col">
            <h3 className="font-cinzel text-sm font-bold uppercase tracking-wider text-[#edd58c] pb-2.5 border-b border-white/10">
              Buku Tamu &amp; Ucapan
            </h3>
            <div className="mt-3 flex-1 space-y-2.5 max-h-[300px] overflow-y-auto scrollbar-thin pr-1">
              {wishes.length === 0 ? (
                <p className="text-xs text-white/50 italic">
                  Belum ada ucapan tamu.
                </p>
              ) : (
                wishes.map((w) => (
                  <div
                    key={w.id}
                    className="rounded-2xl border border-[#c69a2f]/20 bg-black/40 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#edd58c]">
                        {w.guest.name}
                      </span>
                      {w.guest.department && (
                        <span className="text-[10px] text-white/50 truncate">
                          {w.guest.department}
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 font-serif italic text-xs leading-relaxed text-white/85">
                      &ldquo;{w.wish}&rdquo;
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
