"use client";

import { useEffect, useRef, useState } from "react";
import GoldenSeparator from "@/components/invitation/GoldenSeparator";
import { cn } from "@/lib/utils";

export default function Section({
  id,
  children,
  className,
  showSeparators = true,
}: {
  id?: string;
  children: React.ReactNode;
  className?: string;
  showSeparators?: boolean;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    // IntersectionObserver untuk trigger animasi in / out saat discroll
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      {
        threshold: 0.15, // Aktif ketika 15% section terlihat di layar
        rootMargin: "0px",
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id={id}
      className={cn(
        "snap-section relative flex min-h-screen min-h-[100dvh] flex-col justify-between items-center px-3.5 py-5 sm:px-6 sm:py-8 overflow-x-clip transition-all duration-700 ease-out",
        isVisible
          ? "opacity-100 translate-y-0 scale-100 blur-0"
          : "opacity-20 translate-y-6 scale-[0.985] blur-[1px]",
        className,
      )}
    >
      {/* Top Separator (di dalam viewport snapping page) */}
      {showSeparators ? (
        <div className="w-full shrink-0">
          <GoldenSeparator variant="top" className="opacity-90" />
        </div>
      ) : (
        <div className="shrink-0 h-2" />
      )}

      {/* Main Content Page */}
      <div className="mx-auto w-full max-w-3xl my-auto transition-transform duration-700 ease-out flex flex-col justify-center">
        {children}
      </div>

      {/* Bottom Separator (di dalam viewport snapping page) */}
      {showSeparators ? (
        <div className="w-full shrink-0">
          <GoldenSeparator variant="bottom" className="opacity-90" />
        </div>
      ) : (
        <div className="shrink-0 h-2" />
      )}
    </section>
  );
}

export function Paper({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative mx-auto flex flex-col items-center justify-center select-text w-full",
        className,
      )}
    >
      {/* Kontainer Kertas: Di mobile mengisi lebar layar secara nyaman (w-[92vw]), di desktop proporsional */}
      <div className="@container relative w-[92vw] max-w-[430px] sm:max-w-[480px] md:max-w-[540px] lg:max-w-[580px] aspect-[985/1790] max-h-[84vh] flex flex-col items-center justify-center">
        {/* Gambar Kertas di Layer Belakang (Akurat 100% Mengisi Kontainer) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/paper.png"
          alt="Paper Background"
          className="pointer-events-none absolute inset-0 h-full w-full object-fill drop-shadow-[0_16px_48px_rgba(0,0,0,0.7)] select-none"
        />

        {/* Konten Teks di Dalam Lembar Kertas:
            Tape selotip terletak di y: 0 - 7.5% dari tinggi kertas (= ~13.6% dari lebar kertas/cqw).
            Dengan pt-[16cqw], teks dijamin berada mutlak di bawah selotip tanpa pernah tumpang tindih. */}
        <div className="relative z-10 flex h-full w-full flex-col items-center justify-between px-[8cqw] pt-[16cqw] pb-[7cqw] text-center">
          {children}
        </div>
      </div>
    </div>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 mb-2 px-2">
      <h2 className="font-cinzel text-xl font-bold uppercase tracking-[0.14em] text-[#edd58c] sm:text-2xl md:text-3xl drop-shadow-[0_2px_12px_rgba(198,154,47,0.35)]">
        {children}
      </h2>
      <div className="h-0.5 w-16 bg-gradient-to-r from-transparent via-[#c69a2f] to-transparent" />
    </div>
  );
}
