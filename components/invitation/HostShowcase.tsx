"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface HostMember {
  src: string;
  alt: string;
}

interface HostShowcaseProps {
  src: string;
  alt: string;
  hosts?: HostMember[];
  hostNames: string;
  quote?: string | null;
}

export default function HostShowcase({
  src,
  alt,
  hosts,
  hostNames,
  quote,
}: HostShowcaseProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      {
        threshold: 0.2,
        rootMargin: "0px",
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative flex flex-col items-center justify-center w-full max-w-xl mx-auto py-2"
    >
      {/* 1. Latar Belakang: Golden Sunray Radiance & Ambient Glow */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none -z-0">
        {/* Soft Radial Core Gold Flare */}
        <div
          className={cn(
            "absolute w-[320px] h-[320px] sm:w-[480px] sm:h-[480px] rounded-full bg-[radial-gradient(circle,_rgba(237,213,140,0.22)_0%,_rgba(198,154,47,0.12)_45%,_transparent_75%)] blur-2xl transition-all duration-1000",
            isVisible ? "scale-100 opacity-100" : "scale-75 opacity-0"
          )}
        />

        {/* Rotating Sunray Blades (Tipis & Mewah) */}
        <div
          className={cn(
            "absolute w-[340px] h-[340px] sm:w-[500px] sm:h-[500px] rounded-full transition-opacity duration-1000 animate-[spin_60s_linear_infinite]",
            isVisible ? "opacity-70" : "opacity-0"
          )}
          style={{
            background:
              "repeating-conic-gradient(from 0deg, rgba(237, 213, 140, 0.08) 0deg 15deg, transparent 15deg 30deg)",
            maskImage:
              "radial-gradient(circle, black 30%, transparent 70%)",
            WebkitMaskImage:
              "radial-gradient(circle, black 30%, transparent 70%)",
          }}
        />

        {/* Counter-rotating Subtle Secondary Rays */}
        <div
          className={cn(
            "absolute w-[300px] h-[300px] sm:w-[440px] sm:h-[440px] rounded-full transition-opacity duration-1000 animate-[spin_40s_linear_infinite_reverse]",
            isVisible ? "opacity-50" : "opacity-0"
          )}
          style={{
            background:
              "repeating-conic-gradient(from 10deg, rgba(255, 230, 160, 0.06) 0deg 10deg, transparent 10deg 25deg)",
            maskImage:
              "radial-gradient(circle, black 25%, transparent 68%)",
            WebkitMaskImage:
              "radial-gradient(circle, black 25%, transparent 68%)",
          }}
        />

        {/* 2. Floating Golden Glitters & Sparkles */}
        {isVisible && (
          <div className="absolute inset-0 pointer-events-none">
            {/* Glitter 1 */}
            <span
              className="absolute top-[18%] left-[16%] h-1.5 w-1.5 rounded-full bg-[#fcedbe] shadow-[0_0_8px_#edd58c] animate-ping"
              style={{ animationDuration: "2.8s" }}
            />
            {/* Glitter 2 (Diamond Star) */}
            <span
              className="absolute top-[28%] right-[18%] h-2 w-2 rotate-45 bg-[#edd58c] shadow-[0_0_10px_#edd58c] animate-pulse"
              style={{ animationDuration: "2.2s" }}
            />
            {/* Glitter 3 */}
            <span
              className="absolute bottom-[35%] left-[12%] h-2 w-2 rounded-full bg-[#fbd472] shadow-[0_0_12px_#c69a2f] animate-pulse"
              style={{ animationDuration: "3.4s" }}
            />
            {/* Glitter 4 */}
            <span
              className="absolute top-[45%] right-[10%] h-1.5 w-1.5 rounded-full bg-[#edd58c] shadow-[0_0_8px_#edd58c] animate-ping"
              style={{ animationDuration: "3.1s" }}
            />
            {/* Glitter 5 (Star shimmer) */}
            <span
              className="absolute bottom-[22%] right-[22%] h-2 w-2 rotate-45 bg-[#fff3cf] shadow-[0_0_12px_#fcedbe] animate-pulse"
              style={{ animationDuration: "2.5s" }}
            />
          </div>
        )}
      </div>

      {/* 3. Host Image: Borderless, Natural PNG, Ukuran Lebih Besar & On-Visible Rise-in Animation */}
      <div
        className={cn(
          "relative z-10 mx-auto flex items-end justify-center transition-all duration-1000 ease-out",
          isVisible
            ? "opacity-100 translate-y-0 scale-100"
            : "opacity-0 translate-y-10 scale-95"
        )}
      >
        {hosts && hosts.length > 0 ? (
          <div className="flex items-end justify-center -space-x-6 sm:-space-x-10">
            {hosts.map((member, idx) => (
              <Image
                key={member.src}
                src={member.src}
                alt={member.alt}
                width={520}
                height={1320}
                priority
                sizes="(max-width: 640px) 44vw, 280px"
                className={cn(
                  "w-auto object-contain drop-shadow-[0_22px_45px_rgba(0,0,0,0.92)] filter transition-transform duration-500 hover:scale-[1.02]",
                  idx === 0
                    ? "h-[34dvh] sm:h-[48dvh] md:h-[52dvh] z-10"
                    : "h-[32dvh] sm:h-[45dvh] md:h-[49dvh] z-20"
                )}
              />
            ))}
          </div>
        ) : (
          <Image
            src={src}
            alt={alt}
            width={640}
            height={720}
            priority
            sizes="(max-width: 640px) 82vw, 560px"
            className="h-auto w-auto max-w-[260px] sm:max-w-[380px] md:max-w-[460px] max-h-[44dvh] sm:max-h-[58dvh] object-contain drop-shadow-[0_22px_45px_rgba(0,0,0,0.92)] filter transition-transform duration-500 hover:scale-[1.02]"
          />
        )}
      </div>

      {/* 4. Host Names & Quote with On-Visible Fade-in Delay */}
      <div
        className={cn(
          "relative z-10 text-center mt-3 sm:mt-5 px-3 transition-all duration-1000 delay-300 ease-out",
          isVisible
            ? "opacity-100 translate-y-0"
            : "opacity-0 translate-y-6"
        )}
      >
        {hostNames.includes(" & ") ? (
          <div className="flex flex-col items-center text-center font-cinzel text-lg font-bold uppercase tracking-[0.12em] text-[#edd58c] sm:text-2xl md:text-3xl drop-shadow-[0_2px_14px_rgba(237,213,140,0.45)] leading-snug">
            <span>{hostNames.split(" & ")[0]}</span>
            <span className="my-0.5 text-base sm:text-xl md:text-2xl text-[#c69a2f]">
              &amp;
            </span>
            <span>{hostNames.split(" & ").slice(1).join(" & ")}</span>
          </div>
        ) : (
          <p className="font-cinzel text-lg font-bold uppercase tracking-[0.12em] text-[#edd58c] sm:text-2xl md:text-3xl drop-shadow-[0_2px_14px_rgba(237,213,140,0.45)] leading-snug">
            {hostNames}
          </p>
        )}

        {quote && (
          <p className="mx-auto mt-2 sm:mt-3 max-w-md text-xs sm:text-sm leading-relaxed text-white/85 font-serif italic drop-shadow-sm px-4">
            &ldquo;{quote}&rdquo;
          </p>
        )}
      </div>
    </div>
  );
}

