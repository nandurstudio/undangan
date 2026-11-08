"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

export default function InvitationShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const [opened, setOpened] = useState(false);
  const [closing, setClosing] = useState(false);
  const [isTorn, setIsTorn] = useState(false);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const tearAudioRef = useRef<HTMLAudioElement | null>(null);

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

  // Cinematic Smooth Section-by-Section Snapping Controller
  // Menggunakan RAF + custom cubic-bezier (easeInOutCubic) untuk glide yang halus seperti sutra di Desktop
  useEffect(() => {
    if (!opened) return;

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
  }, [opened]);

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
    // 1. Play realistic calm & smooth paper tearing sound effect instantly
    if (tearAudioRef.current) {
      tearAudioRef.current.currentTime = 0;
      tearAudioRef.current.volume = 0.85;
      tearAudioRef.current.play().catch(() => {});
    }

    // 2. Trigger realistic perforation rip split on right easy-tear line
    setIsTorn(true);

    // 3. Beri jeda waktu yang cukup agar efek sobekan terasa nyata dan tidak tabrakan dengan musik
    // Setelah sobekan selesai lepas (~1.1 detik), mulai alunan musik pernikahan secara lembut
    window.setTimeout(() => {
      if (audioRef.current) {
        audioRef.current.volume = 0;
        audioRef.current
          .play()
          .then(() => {
            setPlaying(true);
            // Smooth volume fade-in untuk musik
            let vol = 0;
            const fadeInTimer = window.setInterval(() => {
              vol += 0.05;
              if (audioRef.current && vol <= 0.8) {
                audioRef.current.volume = Number(vol.toFixed(2));
              } else {
                window.clearInterval(fadeInTimer);
              }
            }, 60);
          })
          .catch(() => setPlaying(false));
      }
    }, 1150);

    // 4. Transisi penutup halaman cover secara sinematik & tenang (tidak terburu-buru)
    window.setTimeout(() => {
      setClosing(true);
    }, 1300);

    window.setTimeout(() => {
      setOpened(true);
    }, 2000);
  }

  function toggleMusic() {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    } else {
      audio.pause();
      setPlaying(false);
    }
  }

  return (
    <div className="relative">
      <audio ref={audioRef} src="/audio/music.mp3" loop preload="auto" />
      <audio ref={tearAudioRef} src="/audio/paper-tear.wav" preload="auto" />

      <div className={opened ? "" : "h-screen overflow-hidden"}>{children}</div>

      {!opened && (
        <div
          className={`fixed inset-0 z-50 flex h-dvh w-full items-center justify-center overflow-hidden bg-cover bg-center px-4 py-2 sm:px-6 transition-all duration-700 ${
            closing
              ? "pointer-events-none opacity-0 blur-md scale-105"
              : "opacity-100 scale-100"
          }`}
          style={{ backgroundImage: "url(/media/cover.jpg)" }}
        >
          {/* Subtle dark backdrop & romantic radial vignette */}
          <div className="absolute inset-0 bg-black/25 backdrop-blur-[2px]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-transparent via-black/10 to-black/60 pointer-events-none" />

          {/* Modal Container: Flex column fitting viewport height strictly without scrolling */}
          <div className="relative z-10 flex h-full max-h-[98dvh] w-full max-w-7xl flex-col items-center justify-between text-center select-text px-4 pt-3 pb-6 sm:pb-8">
            
            {/* Top Section: "The Wedding of" tepat 50% di tengah antara batas atas layar dan tiket */}
            <div className="flex flex-1 items-center justify-center shrink-0 z-20 cursor-text select-text py-2">
              <div className="space-y-1">
                <span className="block font-wedding text-5xl text-gold-soft drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)] sm:text-6xl md:text-7xl lg:text-8xl leading-none">
                  The Wedding of
                </span>
                <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.3em] text-white/90 drop-shadow sm:text-xs md:text-sm">
                  Undangan Spesial & Kehadiran
                </p>
              </div>
            </div>

            {/* Center Ticket: 3D Perspective Card Container with Floating Animation & Realistic Paper Tear Split */}
            <div className="shrink-0 w-full max-w-4xl md:max-w-5xl lg:max-w-6xl xl:max-w-7xl flex items-center justify-center my-auto py-1 sm:py-2 [perspective:1100px]">
              {/* Floating ambient animation wrapper with realistic 3D floor shadow */}
              <div className="w-full flex items-center justify-center relative">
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
                  className={`group relative aspect-[4000/1294] w-full max-h-[58dvh] md:max-h-[62dvh] lg:max-h-[66dvh] flex items-center justify-center will-change-transform touch-none select-none bg-transparent ${
                    isDragging ? "cursor-grabbing" : "cursor-grab"
                  }`}
                >
                  {/* --- SISI KIRI TIKET (Left Torn Piece) --- */}
                  <div
                    style={{
                      clipPath: "polygon(0% 0%, 74% 0%, 73.7% 14%, 74.3% 28%, 73.8% 42%, 74.2% 56%, 73.7% 70%, 74.3% 84%, 74% 100%, 0% 100%)",
                      transform: isTorn
                        ? "translate3d(-35px, 15px, 20px) rotate(-2deg)"
                        : "none",
                      opacity: isTorn ? 0 : 1,
                      transition: isTorn
                        ? "transform 1.25s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.9s cubic-bezier(0.4, 0, 1, 1) 0.35s"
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

                    {/* Left Shimmer Glare & Dynamic Surface Shading */}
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
                      <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-white/0 via-white/35 to-white/0 transition-transform duration-1000 ease-out group-hover:translate-x-full pointer-events-none" />
                      {/* Dynamic 3D lighting reflection sheen */}
                      <div
                        style={{
                          background: `radial-gradient(circle at ${50 - tilt.rotateY * 2.5}% ${50 - tilt.rotateX * 2.5}%, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 60%)`,
                          opacity: isHovering || isDragging ? 1 : 0,
                        }}
                        className="absolute inset-0 transition-opacity duration-300 pointer-events-none"
                      />
                      {/* Ambient surface light & shadow reacting to tilt angle */}
                      <div
                        style={{
                          background: `linear-gradient(${115 + tilt.rotateY * 3}deg, rgba(255,255,255,0.08) 0%, transparent 45%, rgba(0,0,0,0.12) 100%)`,
                          opacity: isHovering || isDragging ? 0.9 : 0.35,
                        }}
                        className="absolute inset-0 transition-opacity duration-300 pointer-events-none"
                      />
                    </div>
                  </div>

                  {/* --- SISI KANAN TIKET (Right Torn Piece - Stub Perforasi 74%) --- */}
                  <div
                    style={{
                      clipPath: "polygon(74% 0%, 100% 0%, 100% 100%, 74% 100%, 74.3% 84%, 73.7% 70%, 74.2% 56%, 73.8% 42%, 74.3% 28%, 73.7% 14%)",
                      transform: isTorn
                        ? "translate3d(150px, -45px, 80px) rotate(18deg) scale(0.95)"
                        : "none",
                      opacity: isTorn ? 0 : 1,
                      transition: isTorn
                        ? "transform 1.2s cubic-bezier(0.2, 0.8, 0.25, 1), opacity 0.85s cubic-bezier(0.4, 0, 1, 1) 0.35s"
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

                    {/* Right Shimmer Glare & Dynamic Surface Shading */}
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
                      <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-white/0 via-white/35 to-white/0 transition-transform duration-1000 ease-out group-hover:translate-x-full pointer-events-none" />
                      {/* Dynamic 3D lighting reflection sheen */}
                      <div
                        style={{
                          background: `radial-gradient(circle at ${50 - tilt.rotateY * 2.5}% ${50 - tilt.rotateX * 2.5}%, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 60%)`,
                          opacity: isHovering || isDragging ? 1 : 0,
                        }}
                        className="absolute inset-0 transition-opacity duration-300 pointer-events-none"
                      />
                      {/* Ambient surface light & shadow reacting to tilt angle */}
                      <div
                        style={{
                          background: `linear-gradient(${115 + tilt.rotateY * 3}deg, rgba(255,255,255,0.08) 0%, transparent 45%, rgba(0,0,0,0.12) 100%)`,
                          opacity: isHovering || isDragging ? 0.9 : 0.35,
                        }}
                        className="absolute inset-0 transition-opacity duration-300 pointer-events-none"
                      />
                    </div>
                  </div>

                  {/* Kilatan Cahaya Lembut Persis di Garis Perforasi Sobekan Kanan (74%) */}
                  {isTorn && (
                    <div
                      style={{ left: "74%" }}
                      className="absolute inset-y-0 w-1 -translate-x-1/2 bg-amber-200/90 shadow-[0_0_20px_6px_rgba(255,235,160,0.8)] animate-pulse pointer-events-none z-30"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Actions Section: Di dasar (bottom) agar mudah dijangkau jempol saat mobile */}
            <div className="flex flex-1 flex-col items-center justify-end shrink-0 z-20 w-full pt-2">
              <div className="flex flex-col items-center w-full space-y-2">
                {/* Callout Notice: Tanpa frame, tulisan italic kecil, cursor text (bukan link) */}
                <p className="cursor-text select-text font-sans text-[11px] sm:text-xs text-amber-200/90 italic tracking-wide drop-shadow-md">
                  * Wajib konfirmasi reservasi kehadiran
                </p>

                {/* Wedding-Style Interactive Open Button: Estetik, Mewah, Ergonomis */}
                <button
                  type="button"
                  onClick={openInvitation}
                  className="cursor-pointer group relative flex w-full max-w-[270px] sm:max-w-[300px] md:max-w-[340px] items-center justify-center gap-3 overflow-hidden rounded-full border border-amber-300/60 bg-gradient-to-r from-[#211b15]/95 via-[#4a3726]/95 to-[#211b15]/95 px-7 py-3 sm:py-3.5 md:py-4 text-xs sm:text-sm md:text-base font-semibold tracking-widest text-amber-100 shadow-[0_12px_35px_rgba(0,0,0,0.65),0_0_25px_rgba(198,154,47,0.35)] ring-1 ring-amber-400/20 backdrop-blur-md transition-all duration-300 hover:border-amber-300 hover:shadow-[0_15px_40px_rgba(198,154,47,0.5)] hover:scale-[1.02] active:scale-95"
                >
                  {/* Shimmer light animation effect */}
                  <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full" />

                  {/* Glowing pulse ring */}
                  <span className="absolute -inset-px rounded-full bg-gradient-to-r from-amber-500/0 via-amber-400/30 to-amber-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                  {/* Envelope icon */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="h-4 w-4 md:h-5 md:w-5 fill-amber-300 transition-transform duration-300 group-hover:scale-110 drop-shadow"
                  >
                    <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
                  </svg>

                  <span className="font-serif tracking-[0.2em] uppercase text-xs sm:text-sm md:text-sm drop-shadow">
                    Buka Undangan
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {opened && (
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={playing ? "Matikan musik" : "Nyalakan musik"}
          className="cursor-pointer fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#181818]/85 text-white shadow-lg backdrop-blur transition hover:bg-black"
        >
          {playing ? (
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="currentColor"
            >
              <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
            </svg>
          ) : (
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="currentColor"
            >
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>
      )}
    </div>
  );
}
