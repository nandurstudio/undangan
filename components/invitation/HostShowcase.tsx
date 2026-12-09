"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
  const [activeHost, setActiveHost] = useState<HostMember | null>(null);
  const [modalStyle, setModalStyle] = useState<React.CSSProperties>({});
  const [backdropOpacity, setBackdropOpacity] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const activeTriggerRef = useRef<HTMLButtonElement | null>(null);

  const openHostLightbox = (member: HostMember, triggerEl: HTMLButtonElement) => {
    if (isAnimating) return;
    activeTriggerRef.current = triggerEl;
    const rect = triggerEl.getBoundingClientRect();

    setIsAnimating(true);
    setBackdropOpacity(0);
    setModalStyle({
      position: "fixed",
      top: `${rect.top}px`,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      opacity: 1,
      transition: "none",
    });
    setActiveHost(member);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const aspect = rect.width / Math.max(1, rect.height);
        let targetHeight = Math.min(vh * 0.74, Math.max(rect.height * 1.6, 420));
        let targetWidth = targetHeight * aspect;
        if (targetWidth > vw * 0.86) {
          targetWidth = vw * 0.86;
          targetHeight = targetWidth / Math.max(0.2, aspect);
        }
        const targetLeft = (vw - targetWidth) / 2;
        const targetTop = Math.max(20, (vh - targetHeight) / 2 - 14);

        setBackdropOpacity(1);
        setModalStyle({
          position: "fixed",
          top: `${targetTop}px`,
          left: `${targetLeft}px`,
          width: `${targetWidth}px`,
          height: `${targetHeight}px`,
          opacity: 1,
          transition: "all 0.48s cubic-bezier(0.16, 1, 0.3, 1)",
        });
        window.setTimeout(() => setIsAnimating(false), 480);
      });
    });
  };

  const closeHostLightbox = useCallback(() => {
    if (isAnimating) return;
    setIsAnimating(true);
    setBackdropOpacity(0);

    if (activeTriggerRef.current) {
      const rect = activeTriggerRef.current.getBoundingClientRect();
      setModalStyle({
        position: "fixed",
        top: `${rect.top}px`,
        left: `${rect.left}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
        opacity: 1,
        transition: "all 0.42s cubic-bezier(0.25, 1, 0.5, 1)",
      });
    } else {
      setModalStyle((prev) => ({
        ...prev,
        opacity: 0,
        transform: "scale(0.8)",
        transition: "all 0.3s ease",
      }));
    }

    window.setTimeout(() => {
      setActiveHost(null);
      activeTriggerRef.current = null;
      setIsAnimating(false);
    }, 420);
  }, [isAnimating]);

  useEffect(() => {
    if (!activeHost) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeHostLightbox();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeHost, closeHostLightbox]);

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
            {hosts.map((member, idx) => {
              const isZoomed = activeHost?.src === member.src;
              return (
                <button
                  key={member.src}
                  type="button"
                  onClick={(e) => openHostLightbox(member, e.currentTarget)}
                  aria-label={`Lihat foto ${member.alt}`}
                  className={cn(
                    "cursor-pointer bg-transparent border-0 p-0 focus:outline-none",
                    idx === 0 ? "z-10" : "z-20",
                    isZoomed ? "opacity-0" : "opacity-100",
                  )}
                >
                  <Image
                    src={member.src}
                    alt={member.alt}
                    width={520}
                    height={1320}
                    priority
                    sizes="(max-width: 640px) 44vw, 280px"
                    className={cn(
                      "w-auto object-contain drop-shadow-[0_22px_45px_rgba(0,0,0,0.92)] filter",
                      idx === 0
                        ? "h-[34dvh] sm:h-[48dvh] md:h-[52dvh]"
                        : "h-[32dvh] sm:h-[45dvh] md:h-[49dvh]",
                    )}
                  />
                </button>
              );
            })}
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

      {/* Enlarged Transparent PNG Portrait Lightbox (FLIP zoom-in/out dari posisi elemen tanpa fade opacity) */}
      {activeHost &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeHost.alt}
            onClick={closeHostLightbox}
            className="fixed inset-0 z-[9999] cursor-pointer"
          >
            {/* Dark Blurry Backdrop terpisah agar tidak memudarkan gambar yang sedang zoom */}
            <div
              style={{
                opacity: backdropOpacity,
                transition: "opacity 0.35s ease",
              }}
              className="pointer-events-none absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <div
              style={modalStyle}
              className="pointer-events-none flex flex-col items-center justify-center"
            >
              <div
                style={{
                  opacity: backdropOpacity,
                  transform: `translate(-50%, -50%) scale(${backdropOpacity ? 1 : 0.65})`,
                  transition: "opacity 0.42s ease, transform 0.42s ease",
                }}
                className="pointer-events-none absolute left-1/2 top-1/2 h-[340px] w-[340px] sm:h-[460px] sm:w-[460px] rounded-full bg-[radial-gradient(circle,_rgba(237,213,140,0.45)_0%,_rgba(198,154,47,0.18)_45%,_transparent_72%)] blur-2xl"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeHost.src}
                alt={activeHost.alt}
                style={{
                  filter: backdropOpacity
                    ? "drop-shadow(0 0 36px rgba(237,213,140,0.45))"
                    : "drop-shadow(0 22px 45px rgba(0,0,0,0.92))",
                  transition: "filter 0.42s ease",
                }}
                className="relative z-10 h-full w-full object-contain"
              />
              <p
                style={{ opacity: backdropOpacity, transition: "opacity 0.25s ease" }}
                className="pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-3 z-10 whitespace-nowrap rounded-full border border-[#c69a2f]/50 bg-black/70 px-5 py-1.5 font-cinzel text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-[#edd58c] backdrop-blur-sm"
              >
                {activeHost.alt}
              </p>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

