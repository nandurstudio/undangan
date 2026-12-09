"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

type TearPhase = "idle" | "slicing" | "split" | "fadeSlice" | "fadePaper";

const PAPER_GRAIN_SVG =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.9'/%3E%3C/svg%3E\")";

/**
 * Overlay permukaan tiket: glare bertekstur kertas kasar (generated paper grain) dan shading 3D dinamis.
 */
function TicketSurfaceOverlay({
  tilt,
  active,
}: {
  tilt: { rotateX: number; rotateY: number };
  active: boolean;
}) {
  const lightX = 50 - tilt.rotateY * 2.5;
  const lightY = 50 - tilt.rotateX * 2.5;

  return (
    <div
      aria-hidden="true"
      style={{
        WebkitMaskImage: "url(/media/ticket.png)",
        maskImage: "url(/media/ticket.png)",
        WebkitMaskSize: "contain",
        maskSize: "contain",
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        maskPosition: "center",
      }}
      className="absolute inset-0 pointer-events-none overflow-hidden bg-transparent"
    >
      {/* 1. Hover Shimmer Sweep */}
      <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-white/0 via-white/30 to-white/0 transition-transform duration-1000 ease-out group-hover:translate-x-full pointer-events-none" />

      {/* 2. Dynamic 3D Glare dengan Tekstur Kertas Kasar (Generated Paper Grain) */}
      <div
        style={{
          opacity: active ? 1 : 0,
        }}
        className="absolute inset-0 transition-opacity duration-300 pointer-events-none"
      >
        <div
          style={{
            background: `radial-gradient(circle at ${lightX}% ${lightY}%, rgba(255,248,230,0.3) 0%, rgba(255,235,190,0.1) 34%, rgba(255,255,255,0) 64%)`,
          }}
          className="absolute inset-0"
        />
        {/* Paper grain memecah pantulan glare agar terasa berserat kertas kasar */}
        <div
          style={{
            backgroundImage: PAPER_GRAIN_SVG,
            backgroundRepeat: "repeat",
            backgroundSize: "180px 180px",
            mixBlendMode: "overlay",
            WebkitMaskImage: `radial-gradient(circle at ${lightX}% ${lightY}%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.35) 38%, rgba(0,0,0,0) 68%)`,
            maskImage: `radial-gradient(circle at ${lightX}% ${lightY}%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.35) 38%, rgba(0,0,0,0) 68%)`,
            opacity: 0.5,
          }}
          className="absolute inset-0"
        />
      </div>

      {/* 3. Ambient surface light & shadow reacting to tilt angle */}
      <div
        style={{
          background: `linear-gradient(${115 + tilt.rotateY * 3}deg, rgba(255,255,255,0.08) 0%, transparent 45%, rgba(0,0,0,0.12) 100%)`,
          opacity: active ? 0.9 : 0.35,
        }}
        className="absolute inset-0 transition-opacity duration-300 pointer-events-none"
      />
    </div>
  );
}

export default function InvitationShell({
  children,
  token,
}: {
  children: React.ReactNode;
  token?: string;
}) {
  const [opened, setOpened] = useState(false);
  const [pageReady, setPageReady] = useState(false);
  const hasTrackedOpenRef = useRef(false);
  const [closing, setClosing] = useState(false);
  const [tearPhase, setTearPhase] = useState<TearPhase>("idle");
  const isTorn = tearPhase !== "idle";
  const isSplit =
    tearPhase === "split" || tearPhase === "fadeSlice" || tearPhase === "fadePaper";
  const isPaperFading = tearPhase === "fadePaper";
  const [playing, setPlaying] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(false);
  const [scrollMode, setScrollMode] = useState<"snap" | "smooth">("smooth");
  const [showTrackInfo, setShowTrackInfo] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem("kngreat_scroll_mode");
        if (saved === "smooth" || saved === "snap") {
          setScrollMode(saved);
        }
      } catch {
        // Ignore
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.scrollMode = scrollMode;
    try {
      window.localStorage.setItem("kngreat_scroll_mode", scrollMode);
    } catch {
      // Ignore
    }
  }, [scrollMode]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const tearAudioRef = useRef<HTMLAudioElement | null>(null);
  const timeoutsRef = useRef<number[]>([]);
  const fadeRafRef = useRef<number | null>(null);
  const trackTimerRef = useRef<number | null>(null);

  // Deteksi full load halaman (resources + fonts) sebelum tombol Buka Undangan aktif
  useEffect(() => {
    let done = false;
    const markReady = () => {
      if (done) return;
      done = true;
      setPageReady(true);
    };

    const waitFontsAndMark = () => {
      if (document.fonts?.ready) {
        document.fonts.ready.then(markReady).catch(markReady);
      } else {
        markReady();
      }
    };

    if (document.readyState === "complete") {
      waitFontsAndMark();
    } else {
      window.addEventListener("load", waitFontsAndMark, { once: true });
    }

    const fallbackTimer = window.setTimeout(markReady, 5000);
    return () => {
      window.removeEventListener("load", waitFontsAndMark);
      window.clearTimeout(fallbackTimer);
    };
  }, []);

  function triggerTrackInfo() {
    if (trackTimerRef.current !== null) {
      window.clearTimeout(trackTimerRef.current);
    }
    setShowTrackInfo(true);
    trackTimerRef.current = window.setTimeout(() => {
      setShowTrackInfo(false);
      trackTimerRef.current = null;
    }, 4200);
  }

  function fadeAudioTo(targetVol: number, durationMs: number, onComplete?: () => void) {
    const audio = audioRef.current;
    if (!audio) return;
    if (fadeRafRef.current !== null) {
      cancelAnimationFrame(fadeRafRef.current);
      fadeRafRef.current = null;
    }
    const startVol = audio.volume;
    const startTime = performance.now();
    const step = (now: number) => {
      const progress = Math.min((now - startTime) / durationMs, 1);
      // Smooth ease-in-out volume curve
      const ease = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      if (audioRef.current) {
        audioRef.current.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * ease));
      }
      if (progress < 1) {
        fadeRafRef.current = requestAnimationFrame(step);
      } else {
        fadeRafRef.current = null;
        onComplete?.();
      }
    };
    fadeRafRef.current = requestAnimationFrame(step);
  }

  // Interactive Drag, Pinch Zoom & 3D Tilt State
  const [scale, setScale] = useState(1);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const [floatY, setFloatY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovering, setIsHovering] = useState(false);

  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const translateStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const touchDistRef = useRef<number | null>(null);
  const initialTouchCenterRef = useRef<{ x: number; y: number } | null>(null);
  const initialScaleRef = useRef<number>(1);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Desktop Mouse Tilt & Drag Handlers: Menggunakan RAF (RequestAnimationFrame) & Linear Interpolation agar ultra smooth tanpa jitter
  const targetTiltRef = useRef<{ rotateX: number; rotateY: number }>({ rotateX: 0, rotateY: 0 });
  const currentTiltRef = useRef<{ rotateX: number; rotateY: number }>({ rotateX: 0, rotateY: 0 });
  const targetFloatYRef = useRef<number>(0);
  const currentFloatYRef = useRef<number>(0);
  const rafIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!opened) return;
    const onScroll = () => {
      const y = window.scrollY;
      const atBottom =
        window.innerHeight + y >= document.documentElement.scrollHeight - 140;
      setIsAtBottom(atBottom);
      setShowScrollTop(y > 320 && !atBottom);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [opened]);

  // Cinematic Smooth Section-by-Section Snapping Controller
  // Menggunakan RAF + custom cubic-bezier (easeInOutCubic) untuk glide yang halus seperti sutra di Desktop
  useEffect(() => {
    if (!opened || scrollMode !== "snap") return;

    let isAnimating = false;
    let animRafId: number | null = null;

    const easeInOutCubic = (t: number) => {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    };

    const smoothScrollTo = (to: number, duration = 850) => {
      if (animRafId) cancelAnimationFrame(animRafId);
      const startY = window.scrollY;
      const distance = to - startY;
      if (Math.abs(distance) < 2) {
        window.scrollTo(0, to);
        isAnimating = false;
        return;
      }

      isAnimating = true;
      const startTime = performance.now();

      const step = (currentTime: number) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const ease = easeInOutCubic(progress);

        window.scrollTo(0, startY + distance * ease);

        if (progress < 1) {
          animRafId = requestAnimationFrame(step);
        } else {
          window.scrollTo(0, to);
          // Beri jeda kecil agar momentum scroll selesai
          setTimeout(() => {
            isAnimating = false;
          }, 120);
        }
      };

      animRafId = requestAnimationFrame(step);
    };

    const navigateToSection = (direction: "down" | "up") => {
      const snapTargets = Array.from(
        document.querySelectorAll<HTMLElement>(".snap-section, .snap-footer")
      );
      if (snapTargets.length === 0) return;

      const currentScroll = window.scrollY;
      let currentIndex = 0;
      let minDistance = Infinity;

      snapTargets.forEach((sec, idx) => {
        const top = sec.offsetTop;
        const dist = Math.abs(top - currentScroll);
        if (dist < minDistance) {
          minDistance = dist;
          currentIndex = idx;
        }
      });

      let targetIndex = currentIndex;
      if (direction === "down" && currentIndex < snapTargets.length - 1) {
        targetIndex = currentIndex + 1;
      } else if (direction === "up" && currentIndex > 0) {
        targetIndex = currentIndex - 1;
      }

      const targetTop = snapTargets[targetIndex].offsetTop;
      smoothScrollTo(targetTop, 900);
    };

    const handleWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement;
      if (target && target.closest(".overflow-y-auto")) {
        return;
      }

      // Deteksi delta yang signifikan
      if (Math.abs(e.deltaY) < 18) return;

      e.preventDefault();
      if (isAnimating) return;

      if (e.deltaY > 0) {
        navigateToSection("down");
      } else {
        navigateToSection("up");
      }
    };

    window.addEventListener("wheel", handleWheel, { passive: false });

    return () => {
      window.removeEventListener("wheel", handleWheel);
      if (animRafId) cancelAnimationFrame(animRafId);
    };
  }, [opened, scrollMode]);

  useEffect(() => {
    document.body.style.overflow = opened ? "" : "hidden";

    return () => {
      document.body.style.overflow = "";
    };
  }, [opened]);

  // Handle desktop mouse wheel zoom
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheelNative = (e: WheelEvent) => {
      e.preventDefault();
      const delta = -e.deltaY * 0.002;
      setScale((prev) => Math.min(Math.max(Number((prev + delta).toFixed(2)), 0.8), 3));
    };

    el.addEventListener("wheel", handleWheelNative, { passive: false });
    return () => {
      el.removeEventListener("wheel", handleWheelNative);
    };
  }, []);

  // Continuous RAF loop: Mengatur Idle Floating sinewave & Hover 3D Tilt dengan continuous Lerp blending
  useEffect(() => {
    const updateLoop = (now: number) => {
      if (!isTorn) {
        if (!isHovering && !isDragging) {
          // Idle floating alami berbasis gelombang sinus
          targetFloatYRef.current = Math.sin(now * 0.0016) * 7.5;
          targetTiltRef.current = {
            rotateX: Math.sin(now * 0.0013) * 0.8,
            rotateY: Math.cos(now * 0.0011) * 0.8,
          };
        } else if (isHovering && !isDragging) {
          // Saat di-hover, perlahan lerp floatY ke posisi stabil (0)
          targetFloatYRef.current = 0;
        }

        // Lerp transisi tilt & floatY untuk kontinuitas pergerakan yang mulus dari posisi manapun
        currentTiltRef.current.rotateX += (targetTiltRef.current.rotateX - currentTiltRef.current.rotateX) * 0.09;
        currentTiltRef.current.rotateY += (targetTiltRef.current.rotateY - currentTiltRef.current.rotateY) * 0.09;
        currentFloatYRef.current += (targetFloatYRef.current - currentFloatYRef.current) * 0.07;

        setTilt({
          rotateX: Number(currentTiltRef.current.rotateX.toFixed(2)),
          rotateY: Number(currentTiltRef.current.rotateY.toFixed(2)),
        });
        setFloatY(Number(currentFloatYRef.current.toFixed(2)));
      }

      rafIdRef.current = requestAnimationFrame(updateLoop);
    };

    rafIdRef.current = requestAnimationFrame(updateLoop);

    return () => {
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    };
  }, [isHovering, isDragging, isTorn]);

  const handleMouseMove = (e: React.MouseEvent) => {
    const el = containerRef.current;
    if (!el) return;

    if (isDragging) {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      setTranslate({
        x: translateStartRef.current.x + dx,
        y: translateStartRef.current.y + dy,
      });

      targetTiltRef.current = {
        rotateX: Math.max(Math.min(-dy * 0.03, 6), -6),
        rotateY: Math.max(Math.min(dx * 0.03, 6), -6),
      };
      return;
    }

    // Hitung posisi kursor terhadap batas tiket secara aman
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const y = Math.max(0, Math.min(e.clientY - rect.top, rect.height));

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    // Normalisasi sudut tilt dinamis dengan efek tekanan fisik (tekanan pada sisi kartu membuatnya tenggelam)
    const normX = (x - centerX) / centerX;
    const normY = (y - centerY) / centerY;

    targetTiltRef.current = {
      rotateX: Number((normY * 9.5).toFixed(2)),
      rotateY: Number((-normX * 12.0).toFixed(2)),
    };
  };

  const handleMouseEnter = () => {
    setIsHovering(true);
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    setIsDragging(false);
    targetTiltRef.current = { rotateX: 0, rotateY: 0 };
    setScale(1);
    setTranslate({ x: 0, y: 0 });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    translateStartRef.current = { ...translate };
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    targetTiltRef.current = { rotateX: 0, rotateY: 0 };
    setScale(1);
    setTranslate({ x: 0, y: 0 });
  };

  // Mobile Touch handlers (Pan & Pinch Zoom dengan 2 jari)
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      // 1 Finger Tap Hold: Efek 3D fisik tenggelam pada titik sentuh
      const el = containerRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const x = e.touches[0].clientX - rect.left;
        const y = e.touches[0].clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const rotateY = -((x - centerX) / centerX) * 12;
        const rotateX = ((y - centerY) / centerY) * 9.5;
        targetTiltRef.current = { rotateX, rotateY };
        setIsHovering(true);
      }
    } else if (e.touches.length === 2) {
      // 2 Fingers: Drag & Pinch Zoom Aktif
      setIsDragging(true);
      const touchCenter = {
        x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
        y: (e.touches[0].clientY + e.touches[1].clientY) / 2,
      };
      dragStartRef.current = touchCenter;
      translateStartRef.current = { ...translate };

      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      touchDistRef.current = dist;
      initialScaleRef.current = scale;
      initialTouchCenterRef.current = touchCenter;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      // 1 Jari memicu efek 3D tekanan mengikuti posisi jari
      const el = containerRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const x = e.touches[0].clientX - rect.left;
        const y = e.touches[0].clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const rotateY = -((x - centerX) / centerX) * 12;
        const rotateX = ((y - centerY) / centerY) * 9.5;
        targetTiltRef.current = { rotateX, rotateY };
      }
    } else if (e.touches.length === 2 && touchDistRef.current !== null) {
      // 2 Jari: Geser (drag) dan Pinch Zoom secara bersamaan
      const currentCenter = {
        x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
        y: (e.touches[0].clientY + e.touches[1].clientY) / 2,
      };
      const dx = currentCenter.x - dragStartRef.current.x;
      const dy = currentCenter.y - dragStartRef.current.y;
      setTranslate({
        x: translateStartRef.current.x + dx,
        y: translateStartRef.current.y + dy,
      });

      // Zoom calculation
      const currentDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const factor = currentDist / touchDistRef.current;
      const newScale = Math.min(Math.max(Number((initialScaleRef.current * factor).toFixed(2)), 0.8), 3.5);
      setScale(newScale);

      // Efek 3D dinamis saat 2 jari drag
      targetTiltRef.current = {
        rotateX: Math.max(Math.min(dy * 0.05, 10), -10),
        rotateY: Math.max(Math.min(-dx * 0.05, 10), -10),
      };
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    setIsHovering(false);
    touchDistRef.current = null;
    initialTouchCenterRef.current = null;
    targetTiltRef.current = { rotateX: 0, rotateY: 0 };
    // Auto reset posisi, scale & kemiringan 3D saat dilepas
    setScale(1);
    setTranslate({ x: 0, y: 0 });
  };

  function openInvitation() {
    if (!pageReady || tearPhase !== "idle") return;

    if (token && token !== "demo" && !hasTrackedOpenRef.current) {
      hasTrackedOpenRef.current = true;
      void fetch("/api/invitation/open", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
        keepalive: true,
      }).catch(() => {});
    }

    // 1. Play realistic paper tearing sound effect
    if (tearAudioRef.current) {
      tearAudioRef.current.currentTime = 0;
      tearAudioRef.current.volume = 0.85;
      tearAudioRef.current.play().catch(() => { });
    }

    // 2. Sequence: papper utuh -> slice -> kepotong -> fade effect slice -> fade kertas -> page kebuka
    setTearPhase("slicing");

    const schedule = (fn: () => void, ms: number) => {
      const id = window.setTimeout(fn, ms);
      timeoutsRef.current.push(id);
    };

    // Kepotong (kertas terbelah di garis perforasi 74%)
    schedule(() => {
      setTearPhase("split");
    }, 420);

    // Fade effect slice (garis slice memudar lebih dulu)
    schedule(() => {
      setTearPhase("fadeSlice");
    }, 920);

    // Fade kertas + mulai alunan musik lembut
    schedule(() => {
      setTearPhase("fadePaper");

      if (audioRef.current) {
        audioRef.current.volume = 0;
        audioRef.current
          .play()
          .then(() => {
            setPlaying(true);
            fadeAudioTo(0.8, 950);
            triggerTrackInfo();
          })
          .catch(() => setPlaying(false));
      }
    }, 1320);

    // Page kebuka (cover memudar & halaman undangan tampil)
    schedule(() => {
      setClosing(true);
    }, 1850);

    schedule(() => {
      setOpened(true);
    }, 2550);
  }

  function toggleMusic() {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused || !playing) {
      if (audio.paused) audio.volume = 0;
      audio
        .play()
        .then(() => {
          setPlaying(true);
          fadeAudioTo(0.8, 700);
          triggerTrackInfo();
        })
        .catch(() => setPlaying(false));
    } else {
      setPlaying(false);
      setShowTrackInfo(false);
      fadeAudioTo(0, 550, () => {
        audioRef.current?.pause();
      });
    }
  }

  return (
    <div className="relative">
      <audio
        ref={audioRef}
        src="/audio/music.m4a"
        loop
        preload="auto"
        onEnded={() => {
          const audio = audioRef.current;
          if (audio && playing) {
            audio.currentTime = 0;
            void audio.play().catch(() => {});
          }
        }}
      />
      <audio ref={tearAudioRef} src="/audio/paper-tear.mp3" preload="auto" />

      <div className={opened ? "" : "h-screen overflow-hidden"}>{children}</div>

      {!opened && (
        <div
          className={`fixed inset-0 z-50 flex h-dvh w-full items-center justify-center overflow-hidden bg-cover bg-center px-4 py-2 sm:px-6 transition-all duration-700 ${closing
            ? "pointer-events-none opacity-0 blur-md scale-105"
            : "opacity-100 scale-100"
            }`}
          style={{ backgroundImage: "url(/media/cover-paper.jpg)" }}
        >
          {/* Subtle dark backdrop & romantic radial vignette */}
          <div className="absolute inset-0 bg-black/25 backdrop-blur-[2px]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-transparent via-black/10 to-black/60 pointer-events-none" />

          {/* Modal Container: Smart proportional spacing (justify-evenly + max-h) agar seimbang di layar tinggi & aman di layar pendek */}
          <div className="relative z-10 flex h-full max-h-[82dvh] sm:max-h-[92dvh] w-full max-w-7xl flex-col items-center justify-evenly gap-2 text-center select-text px-3 py-2 sm:px-6 sm:py-4">

            {/* Top Section: Heading & Subtitle (shrink-0 agar selalu proporsional) */}
            <div className="flex shrink-0 items-center justify-center z-20 cursor-text select-text py-0.5 px-2">
              <div className="space-y-1">
                <span className="block font-cinzel text-[clamp(1.45rem,min(6.2vw,6.8dvh),3.75rem)] font-bold uppercase tracking-[0.12em] text-[#f6ecd4] drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)] leading-tight">
                  You Are Invited
                </span>
                <p className="font-sans text-[10px] sm:text-xs md:text-sm font-semibold uppercase tracking-[0.2em] sm:tracking-[0.28em] text-[#edd58c]/90 drop-shadow">
                  Undangan Resmi &bull; KNGREAT 2026
                </p>
              </div>
            </div>

            {/* Center Ticket: Ukuran mengikuti sisa tinggi & lebar layar secara proporsional */}
            <div className="relative z-30 flex min-h-0 shrink w-full max-w-4xl md:max-w-5xl lg:max-w-6xl xl:max-w-7xl items-center justify-center py-1 [perspective:1100px]">
              {/* Wrapper ukuran tiket mengikuti sisa tinggi layar secara proporsional */}
              <div
                style={{
                  width: "min(100%, calc((100dvh - 205px) * 4000 / 1294))",
                }}
                className="relative flex items-center justify-center"
              >
                {/* Dynamic 3D Physical Floor Shadow (berada di belakang tiket dan bereaksi dinamis terhadap sudut tilt) */}
                <div
                  aria-hidden="true"
                  style={{
                    transform: `translate3d(${translate.x - tilt.rotateY * 2.2}px, ${translate.y + floatY * 0.4 + 26 + tilt.rotateX * 1.5}px, -60px) scale(${isDragging ? 0.92 : 0.96}) rotateX(60deg) rotateZ(${-tilt.rotateY * 0.35}deg)`,
                    opacity: isTorn ? 0 : 0.45,
                    filter: "blur(20px)",
                    transition: isTorn ? "opacity 0.6s ease-out" : "none",
                  }}
                  className="absolute inset-x-12 -bottom-7 h-16 pointer-events-none rounded-[50%] bg-black/85 will-change-transform z-0"
                />

                <div
                  ref={containerRef}
                  onMouseEnter={handleMouseEnter}
                  onMouseMove={handleMouseMove}
                  onMouseLeave={handleMouseLeave}
                  onMouseDown={handleMouseDown}
                  onMouseUp={handleMouseUp}
                  onTouchStart={handleTouchStart}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                  style={{
                    transform: isTorn
                      ? "scale(1.04)"
                      : `translate3d(${translate.x}px, ${translate.y + floatY}px, ${isDragging ? -12 : 0}px) scale(${isDragging ? scale * 0.985 : scale}) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
                    transformStyle: "preserve-3d",
                    transition: isTorn
                      ? "transform 0.4s ease-out"
                      : "none",
                  }}
                  className={`group relative aspect-[4000/1294] w-full flex items-center justify-center will-change-transform touch-none select-none bg-transparent ${isDragging ? "cursor-grabbing" : "cursor-grab"
                    }`}
                >
                  {/* --- SISI KIRI TIKET (Left Torn Piece) --- */}
                  <div
                    style={{
                      clipPath: "polygon(0% 0%, 74% 0%, 73.7% 14%, 74.3% 28%, 73.8% 42%, 74.2% 56%, 73.7% 70%, 74.3% 84%, 74% 100%, 0% 100%)",
                      transform: isSplit
                        ? "translate3d(-32px, 12px, 20px) rotate(-2deg)"
                        : "none",
                      opacity: isPaperFading ? 0 : 1,
                      transition: isPaperFading
                        ? "transform 1.1s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.55s ease-out"
                        : isSplit
                          ? "transform 0.75s cubic-bezier(0.2, 0.8, 0.2, 1)"
                          : "none",
                    }}
                    className="absolute inset-0 flex items-center justify-center will-change-transform"
                  >
                    <Image
                      src="/media/ticket.png"
                      alt="Tiket Undangan Kiri"
                      fill
                      priority
                      draggable={false}
                      sizes="(max-width: 768px) 100vw, (max-width: 1440px) 90vw, 1300px"
                      className="object-contain drop-shadow-[0_12px_22px_rgba(0,0,0,0.28)] drop-shadow-[0_3px_6px_rgba(0,0,0,0.16)] pointer-events-none select-none"
                    />

                    {/* Left Emboss, Paper-Grain Glare & Dynamic Surface Shading */}
                    <TicketSurfaceOverlay
                      tilt={tilt}
                      active={isHovering || isDragging}
                    />
                  </div>

                  {/* --- SISI KANAN TIKET (Right Torn Piece - Stub Perforasi 74%) --- */}
                  <div
                    style={{
                      clipPath: "polygon(74% 0%, 100% 0%, 100% 100%, 74% 100%, 74.3% 84%, 73.7% 70%, 74.2% 56%, 73.8% 42%, 74.3% 28%, 73.7% 14%)",
                      transform: isSplit
                        ? "translate3d(130px, -36px, 60px) rotate(14deg) scale(0.95)"
                        : "none",
                      opacity: isPaperFading ? 0 : 1,
                      transition: isPaperFading
                        ? "transform 1.1s cubic-bezier(0.2, 0.8, 0.25, 1), opacity 0.55s ease-out"
                        : isSplit
                          ? "transform 0.75s cubic-bezier(0.2, 0.8, 0.25, 1)"
                          : "none",
                    }}
                    className="absolute inset-0 flex items-center justify-center will-change-transform"
                  >
                    <Image
                      src="/media/ticket.png"
                      alt="Tiket Undangan Kanan"
                      fill
                      priority
                      draggable={false}
                      sizes="(max-width: 768px) 100vw, (max-width: 1440px) 90vw, 1300px"
                      className="object-contain drop-shadow-[0_12px_22px_rgba(0,0,0,0.28)] drop-shadow-[0_3px_6px_rgba(0,0,0,0.16)] pointer-events-none select-none"
                    />

                    {/* Right Emboss, Paper-Grain Glare & Dynamic Surface Shading */}
                    <TicketSurfaceOverlay
                      tilt={tilt}
                      active={isHovering || isDragging}
                    />
                  </div>

                  {/* Efek Slash Tajam di Kedua Ujung di Garis Perforasi 74% */}
                  {isTorn && (
                    <div
                      aria-hidden="true"
                      style={{
                        left: "74%",
                        animation: "slice-sweep 0.42s cubic-bezier(0.22, 1, 0.36, 1) forwards",
                        opacity: tearPhase === "fadeSlice" || tearPhase === "fadePaper" ? 0 : 1,
                        transition: "opacity 0.4s ease-out",
                        filter: "drop-shadow(0 0 8px rgba(255,235,160,0.9))",
                      }}
                      className="absolute top-[4%] bottom-[4%] w-[5px] -translate-x-1/2 pointer-events-none z-30"
                    >
                      <div
                        style={{
                          clipPath: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)",
                        }}
                        className="h-full w-full bg-gradient-to-b from-amber-200/70 via-[#fffdf2] to-amber-200/70"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Actions Section: Selalu menempel di dasar layar tanpa terpotong */}
            <div className="flex shrink-0 flex-col items-center justify-end z-20 w-full pt-1 pb-1">
              <div className="flex flex-col items-center w-full space-y-1.5">
                {/* Callout Notice: Tanpa frame, tulisan italic kecil, cursor text (bukan link) */}
                <p className="cursor-text select-text font-sans text-[11px] sm:text-xs text-amber-200/90 italic tracking-wide drop-shadow-md">
                  * Wajib konfirmasi reservasi kehadiran
                </p>

                {/* Wedding-Style Interactive Open Button: Estetik, Mewah, Ergonomis */}
                <button
                  type="button"
                  onClick={openInvitation}
                  disabled={!pageReady || isTorn}
                  className="cursor-pointer group relative flex w-full max-w-[270px] sm:max-w-[300px] md:max-w-[340px] items-center justify-center gap-3 overflow-hidden rounded-full border border-amber-300/60 bg-gradient-to-r from-[#211b15]/95 via-[#4a3726]/95 to-[#211b15]/95 px-7 py-2.5 sm:py-3 md:py-3.5 text-xs sm:text-sm md:text-base font-semibold tracking-widest text-amber-100 shadow-[0_12px_35px_rgba(0,0,0,0.65),0_0_25px_rgba(198,154,47,0.35)] ring-1 ring-amber-400/20 backdrop-blur-md transition-all duration-300 hover:border-amber-300 hover:shadow-[0_15px_40px_rgba(198,154,47,0.5)] hover:scale-[1.02] active:scale-95 disabled:cursor-wait disabled:opacity-70"
                >
                  {/* Shimmer light animation effect */}
                  <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full" />

                  {/* Glowing pulse ring */}
                  <span className="absolute -inset-px rounded-full bg-gradient-to-r from-amber-500/0 via-amber-400/30 to-amber-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                  {/* Envelope or loading spinner icon */}
                  {!pageReady ? (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      className="h-4 w-4 md:h-5 md:w-5 animate-spin text-amber-300"
                    >
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                      <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" />
                    </svg>
                  ) : (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      className="h-4 w-4 md:h-5 md:w-5 fill-amber-300 transition-transform duration-300 group-hover:scale-110 drop-shadow"
                    >
                      <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
                    </svg>
                  )}

                  <span className="font-serif tracking-[0.2em] uppercase text-xs sm:text-sm md:text-sm drop-shadow">
                    {!pageReady ? "Memuat Undangan..." : "Buka Undangan"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {opened && (
        <>
          {/* Toggle Scroll Snap vs Smooth Scroll (di belakang Scroll-to-Top, muncul/sembunyi dari balik disc) */}
          <button
            type="button"
            onClick={() =>
              setScrollMode((prev) => (prev === "snap" ? "smooth" : "snap"))
            }
            aria-label={`Mode scroll saat ini: ${scrollMode === "snap" ? "Snap" : "Smooth"}. Ketuk untuk ubah.`}
            title={`Mode scroll: ${scrollMode === "snap" ? "Snap per bagian (ketuk untuk Smooth)" : "Smooth bebas (ketuk untuk Snap)"}`}
            aria-hidden={!(opened && showScrollTop)}
            tabIndex={opened && showScrollTop ? 0 : -1}
            className={`fixed bottom-[7.35rem] right-6 z-30 flex h-10 w-10 items-center justify-center rounded-full border shadow-[0_8px_24px_rgba(0,0,0,0.65)] backdrop-blur transition-all duration-300 ease-out ${
              scrollMode === "snap"
                ? "border-[#edd58c]/80 bg-[#1e1a10]/95 text-[#edd58c]"
                : "border-[#c69a2f]/55 bg-[#181818]/95 text-[#edd58c]/90"
            } ${
              opened && showScrollTop
                ? "cursor-pointer opacity-100 translate-y-0 scale-100 hover:bg-[#2a2314] hover:scale-105 active:scale-95"
                : "pointer-events-none opacity-0 translate-y-24 scale-75"
            }`}
          >
            {scrollMode === "snap" ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="4" y="4" width="16" height="6" rx="1.5" />
                <rect x="4" y="14" width="16" height="6" rx="1.5" />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 3v18" />
                <path d="M8 7l4-4 4 4" />
                <path d="M8 17l4 4 4-4" />
              </svg>
            )}
          </button>

          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Kembali ke atas"
            title="Kembali ke atas"
            aria-hidden={!(opened && showScrollTop)}
            tabIndex={opened && showScrollTop ? 0 : -1}
            className={`fixed bottom-[5.25rem] right-6 z-[35] flex h-10 w-10 items-center justify-center rounded-full border border-[#c69a2f]/60 bg-[#181818]/95 text-[#edd58c] shadow-[0_8px_24px_rgba(0,0,0,0.65)] backdrop-blur transition-all duration-300 ease-out ${
              opened && showScrollTop
                ? "cursor-pointer opacity-100 translate-y-0 scale-100 hover:bg-[#c69a2f]/25 hover:scale-105 active:scale-95"
                : "pointer-events-none opacity-0 translate-y-14 scale-75"
            }`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 15l-6-6-6 6" />
            </svg>
          </button>

          <div
            aria-hidden={isAtBottom}
            className={`fixed bottom-5 right-5 z-40 flex items-center select-none transition-all duration-300 ease-out ${
              isAtBottom
                ? "pointer-events-none opacity-0 translate-y-3 scale-90"
                : "opacity-100 translate-y-0 scale-100"
            }`}
          >
            {/* Slide-out Track Info Banner dari balik Cover Disc */}
            <div
              aria-hidden={!showTrackInfo}
              className={`pointer-events-none mr-0 flex h-14 flex-col justify-center rounded-l-[3px] border border-r-0 border-white/15 bg-[#121214]/92 px-3.5 text-left shadow-[0_10px_28px_rgba(0,0,0,0.85)] backdrop-blur-md transition-all duration-500 ease-out overflow-hidden ${
                showTrackInfo
                  ? "max-w-[220px] sm:max-w-[260px] opacity-100 translate-x-0"
                  : "max-w-0 px-0 border-0 opacity-0 translate-x-6"
              }`}
            >
              <span className="truncate font-sans text-[11px] font-bold tracking-wide text-white">
                Musik Instrumen Pengiring MC
              </span>
              <span className="truncate font-sans text-[10px] text-white/65">
                AudioAIY &bull; Stage Background Music
              </span>
            </div>

            <button
              type="button"
              onClick={toggleMusic}
              aria-label={playing ? "Matikan musik" : "Nyalakan musik"}
              title={playing ? "Matikan musik" : "Nyalakan musik"}
              className="group cursor-pointer relative z-20 flex items-center transition-transform duration-300 hover:scale-105 active:scale-95"
            >
              {/* Album Cover Sleeve (Kotak dengan radius kecil natural tanpa border gold) */}
              <span className="relative z-20 flex h-14 w-14 overflow-hidden rounded-[3px] border border-white/10 bg-[#121214] shadow-[4px_0_16px_rgba(0,0,0,0.85),0_10px_24px_rgba(0,0,0,0.9)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/audio/music-cover.jpg"
                  alt="Cover lagu"
                  className="h-full w-full object-cover select-none"
                  draggable={false}
                />
                {/* Subtle sleeve edge sheen & realistic cardboard spine highlight */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/35 via-transparent to-white/15"
                />
                {/* Play/Pause indicator overlay on sleeve */}
                <span
                  className={`pointer-events-none absolute inset-0 flex items-center justify-center bg-black/45 text-white transition-opacity duration-200 ${
                    playing ? "opacity-0 group-hover:opacity-100" : "opacity-100"
                  }`}
                >
                  {playing ? (
                    <svg
                      aria-hidden
                      viewBox="0 0 24 24"
                      className="h-5 w-5 drop-shadow"
                      fill="currentColor"
                    >
                      <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
                    </svg>
                  ) : (
                    <svg
                      aria-hidden
                      viewBox="0 0 24 24"
                      className="h-5 w-5 translate-x-0.5 drop-shadow"
                      fill="currentColor"
                    >
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  )}
                </span>
              </span>

              {/* Piringan Hitam (Black Vinyl Disc) dengan Cover di Tengah & Lubang Dalam */}
              <span
                className={`relative z-10 -ml-7 flex h-[52px] w-[52px] transition-transform duration-500 ${
                  playing ? "translate-x-0" : "-translate-x-2"
                }`}
              >
                <span
                  style={{
                    backgroundImage:
                      "repeating-radial-gradient(circle, rgba(255,255,255,0.08) 0px, rgba(255,255,255,0.08) 1px, rgba(12,12,14,0.96) 1px, rgba(12,12,14,0.96) 3.5px)",
                    animationPlayState: playing ? "running" : "paused",
                  }}
                  className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-white/15 bg-[#0e0e10] shadow-[0_8px_22px_rgba(0,0,0,0.85)] animate-[spin_5s_linear_infinite]"
                >
                  {/* Kilau optik piringan hitam */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full bg-[conic-gradient(from_40deg,transparent_0deg,rgba(255,255,255,0.16)_35deg,transparent_80deg,transparent_180deg,rgba(255,255,255,0.12)_215deg,transparent_260deg)]"
                  />
                  {/* Label cover lagu bundar di tengah piringan */}
                  <span className="relative h-6 w-6 overflow-hidden rounded-full border border-white/25 shadow-inner">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/audio/music-cover.jpg"
                      alt=""
                      aria-hidden="true"
                      className="h-full w-full object-cover select-none"
                      draggable={false}
                    />
                  </span>
                  {/* Lubang tengah piringan hitam */}
                  <span className="pointer-events-none absolute h-2 w-2 rounded-full border border-white/30 bg-[#0b0a09] shadow-sm" />
                </span>
              </span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
