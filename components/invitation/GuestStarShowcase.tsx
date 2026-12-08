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

      {/* Portrait / Silhouette Image */}
      <div
        className={cn(
          "relative z-10 mx-auto flex items-center justify-center transition-all duration-1000 ease-out",
          isVisible
            ? "opacity-100 translate-y-0 scale-100"
            : "opacity-0 translate-y-8 scale-95",
        )}
      >
        <Image
          src={activeSrc}
          alt={revealed && guestStarName ? guestStarName : "Mystery Guest Star"}
          width={364}
          height={710}
          sizes="(max-width: 640px) 70vw, 340px"
          className={cn(
            "h-auto w-auto max-w-[220px] sm:max-w-[270px] md:max-w-[300px] max-h-[46dvh] sm:max-h-[54dvh] object-contain select-none transition-all duration-700",
            revealed
              ? "drop-shadow-[0_20px_45px_rgba(0,0,0,0.92)] hover:scale-[1.02]"
              : "drop-shadow-[0_0_28px_rgba(198,154,47,0.35)]",
          )}
        />

        {!revealed && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="font-cinzel text-5xl sm:text-6xl font-black text-[#edd58c]/75 drop-shadow-[0_4px_20px_rgba(0,0,0,0.95)] animate-pulse">
              ?
            </span>
          </div>
        )}
      </div>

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

        <p className="mx-auto mt-2 max-w-md text-xs sm:text-sm leading-relaxed text-white/80 font-serif italic px-4">
          {revealed && guestStarRole
            ? guestStarRole
            : "Nantikan penampilan spesial bintang tamu kejutan yang akan terungkap pada 14 Desember 2026 pukul 13.00 WIB."}
        </p>
      </div>
    </div>
  );
}
