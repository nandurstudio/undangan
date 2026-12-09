"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface GuestStarShowcaseProps {
  revealed: boolean;
  revealAtIso: string;
  silhouetteSrc: string;
  guestStarSrc?: string;
  guestStarName?: string;
  guestStarRole?: string;
}

const BURST_SYMBOLS = ["♪", "♫", "?", "✦", "★", "♬", "✧", "♩"] as const;

type FloatingIcon = {
  id: number;
  symbol: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
  rot: number;
  scale: number;
  dur: number;
};

export default function GuestStarShowcase({
  revealed,
  revealAtIso,
  silhouetteSrc,
  guestStarSrc,
  guestStarName,
  guestStarRole,
}: GuestStarShowcaseProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [tapPop, setTapPop] = useState(false);
  const [bursts, setBursts] = useState<FloatingIcon[]>([]);
  const nextIdRef = useRef(1);

  function handleInteractiveTap() {
    setTapPop(true);
    window.setTimeout(() => setTapPop(false), 180);

    const count = 16;
    const spawned: FloatingIcon[] = Array.from({ length: count }, (_, idx) => {
      const id = nextIdRef.current++;
      // Radial burst dari belakang tengah badan menyebar luas keluar layar
      const angle = ((idx / count) * Math.PI * 2) + (Math.random() - 0.5) * 0.35;
      const dist = 220 + Math.random() * 240;
      const dur = 1.35 + Math.random() * 0.45;
      return {
        id,
        symbol: BURST_SYMBOLS[(id + idx) % BURST_SYMBOLS.length],
        x: 50 + (Math.random() - 0.5) * 10,
        y: 44 + (Math.random() - 0.5) * 10,
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist - 45,
        rot: (Math.random() - 0.5) * 180,
        scale: 1 + Math.random() * 0.7,
        dur,
      };
    });

    setBursts((prev) => [...prev.slice(-48), ...spawned]);
    window.setTimeout(() => {
      const ids = new Set(spawned.map((s) => s.id));
      setBursts((prev) => prev.filter((b) => !ids.has(b.id)));
    }, 1900);
  }

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.2 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Auto-refresh tepat saat waktu reveal Hari-H pukul 13.00 WIB tiba
  useEffect(() => {
    if (revealed) return;
    const targetMs = new Date(revealAtIso).getTime();
    const delay = targetMs - Date.now();

    if (delay <= 0) {
      router.refresh();
      return;
    }

    // Batasi setTimeout maks 24 jam agar aman dari overflow 32-bit
    if (delay <= 86_400_000) {
      const timer = window.setTimeout(() => {
        router.refresh();
      }, delay + 250);
      return () => window.clearTimeout(timer);
    }
  }, [revealed, revealAtIso, router]);

  const activeSrc = revealed && guestStarSrc ? guestStarSrc : silhouetteSrc;

  return (
    <div
      ref={containerRef}
      className="relative flex flex-col items-center justify-center w-full max-w-xl mx-auto py-2"
    >
      {/* Golden Sunray & Mystery Spotlight Background */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none -z-0">
        <div
          className={cn(
            "absolute w-[300px] h-[300px] sm:w-[440px] sm:h-[440px] rounded-full bg-[radial-gradient(circle,_rgba(237,213,140,0.22)_0%,_rgba(198,154,47,0.1)_45%,_transparent_75%)] blur-2xl transition-all duration-1000",
            isVisible ? "scale-100 opacity-100" : "scale-75 opacity-0",
          )}
        />
        <div
          className={cn(
            "absolute w-[320px] h-[320px] sm:w-[460px] sm:h-[460px] rounded-full transition-opacity duration-1000 animate-[spin_55s_linear_infinite]",
            isVisible ? "opacity-65" : "opacity-0",
          )}
          style={{
            background:
              "repeating-conic-gradient(from 0deg, rgba(237, 213, 140, 0.08) 0deg 14deg, transparent 14deg 28deg)",
            maskImage: "radial-gradient(circle, black 28%, transparent 70%)",
            WebkitMaskImage:
              "radial-gradient(circle, black 28%, transparent 70%)",
          }}
        />
      </div>

      {/* Badge Status */}
      <div className="relative z-10 mb-3 inline-flex items-center gap-2 rounded-full border border-[#c69a2f]/50 bg-[#c69a2f]/15 px-4 py-1 backdrop-blur-sm">
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            revealed
              ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
              : "bg-[#edd58c] animate-pulse shadow-[0_0_8px_#edd58c]",
          )}
        />
        <span className="font-sans text-[10px] sm:text-xs font-bold uppercase tracking-[0.22em] text-[#edd58c]">
          {revealed ? "Now Revealed" : "Reveal • Hari-H 13.00 WIB"}
        </span>
      </div>

      {/* Floating Melodies / ? / Stars Burst di belakang siluet (independen dari scale button agar bebas stutter) */}
      <div className="pointer-events-none absolute inset-0 overflow-visible z-0">
        {bursts.map((b) => (
          <span
            key={b.id}
            style={
              {
                left: `${b.x}%`,
                top: `${b.y}%`,
                "--burst-dx": `${b.dx}px`,
                "--burst-dy": `${b.dy}px`,
                "--burst-rot": `${b.rot}deg`,
                "--burst-scale": b.scale,
                textShadow: "0 0 12px rgba(237,213,140,0.8)",
                animation: `gueststar-burst ${b.dur.toFixed(2)}s cubic-bezier(0.22, 1, 0.36, 1) forwards`,
              } as React.CSSProperties
            }
            className="absolute will-change-transform font-bold text-2xl sm:text-3xl text-[#edd58c] select-none"
          >
            {b.symbol}
          </span>
        ))}
      </div>

      {/* Portrait / Silhouette Image (Interactive Tap-Tap-Tap Burst) */}
      <button
        type="button"
        onClick={handleInteractiveTap}
        aria-label="Ketuk Guest Star"
        className={cn(
          "relative z-10 mx-auto flex items-center justify-center bg-transparent border-0 p-0 cursor-pointer focus:outline-none transition-all duration-300 ease-out",
          isVisible
            ? tapPop
              ? "opacity-100 translate-y-0 scale-[1.06]"
              : "opacity-100 translate-y-0 scale-100"
            : "opacity-0 translate-y-8 scale-95",
        )}
      >
        <Image
          src={activeSrc}
          alt={revealed && guestStarName ? guestStarName : "Mystery Guest Star"}
          width={364}
          height={710}
          sizes="(max-width: 640px) 70vw, 340px"
          style={
            revealed
              ? {
                  maskImage: "linear-gradient(to bottom, black 76%, transparent 100%)",
                  WebkitMaskImage: "linear-gradient(to bottom, black 76%, transparent 100%)",
                }
              : {
                  maskImage:
                    "radial-gradient(ellipse 84% 86% at 50% 42%, black 58%, transparent 96%)",
                  WebkitMaskImage:
                    "radial-gradient(ellipse 84% 86% at 50% 42%, black 58%, transparent 96%)",
                }
          }
          className={cn(
            "relative z-10 h-auto w-auto max-w-[220px] sm:max-w-[270px] md:max-w-[300px] max-h-[46dvh] sm:max-h-[54dvh] object-contain select-none transition-transform duration-300 hover:scale-[1.03]",
            revealed
              ? "drop-shadow-[0_20px_45px_rgba(0,0,0,0.92)]"
              : "",
          )}
        />

        {!revealed && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
            <span className="font-cinzel text-5xl sm:text-6xl font-black text-[#edd58c]/75 drop-shadow-[0_4px_20px_rgba(0,0,0,0.95)] animate-pulse">
              ?
            </span>
          </div>
        )}
      </button>

      <style jsx>{`
        @keyframes gueststar-burst {
          0% {
            opacity: 0;
            transform: translate3d(-50%, -50%, 0) scale(0.4) rotate(0deg);
          }
          15% {
            opacity: 1;
          }
          75% {
            opacity: 0.85;
          }
          100% {
            opacity: 0;
            transform: translate3d(calc(-50% + var(--burst-dx)), calc(-50% + var(--burst-dy)), 0) scale(var(--burst-scale)) rotate(var(--burst-rot));
          }
        }
      `}</style>

      {/* Guest Star Name & Description */}
      <div
        className={cn(
          "relative z-10 text-center mt-4 transition-all duration-1000 delay-200 ease-out",
          isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5",
        )}
      >
        <p className="font-cinzel text-xl font-bold uppercase tracking-[0.14em] text-[#edd58c] sm:text-3xl md:text-4xl drop-shadow-[0_2px_14px_rgba(237,213,140,0.45)] leading-tight">
          {revealed && guestStarName ? guestStarName : "Mystery Guest Star"}
        </p>

        {revealed && guestStarRole && (
          <p className="mx-auto mt-2 max-w-md text-xs sm:text-sm leading-relaxed text-white/80 font-serif italic px-4">
            {guestStarRole}
          </p>
        )}
      </div>
    </div>
  );
}
