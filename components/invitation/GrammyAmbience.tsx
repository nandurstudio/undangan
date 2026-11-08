"use client";

import React, { memo, useEffect, useState } from "react";

// Ikon Alat Musik & Trophy Style Grammy Awards (Trumpet, Lyre, Gramophone, Saxophone, Trophy)
const GramophoneIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-full h-full drop-shadow-[0_0_8px_rgba(237,213,140,0.4)]">
    <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
  </svg>
);

const TrumpetIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-full h-full drop-shadow-[0_0_8px_rgba(237,213,140,0.4)]">
    <path d="M21 4H18v3h-2V5h-2v2h-2V5h-2v2H8.5C5.5 7 3 9.5 3 12.5S5.5 18 8.5 18H10v-2H8.5C6.6 16 5 14.4 5 12.5S6.6 9 8.5 9H10v2h2V9h2v2h2V9h2v3h3l1.5-4L21 4z" />
  </svg>
);

const LyreHarpIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-full h-full drop-shadow-[0_0_8px_rgba(237,213,140,0.4)]">
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9v-6h2v6zm4 0h-2v-6h2v6zm-2-8c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z" />
  </svg>
);

const GrammyTrophyIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-full h-full drop-shadow-[0_0_10px_rgba(237,213,140,0.5)]">
    <path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94A5.01 5.01 0 0011 15.9V19H7v2h10v-2h-4v-3.1a5.01 5.01 0 003.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z" />
  </svg>
);

const SaxophoneIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-full h-full drop-shadow-[0_0_8px_rgba(237,213,140,0.4)]">
    <path d="M16 2v2c0 2.21-1.79 4-4 4s-4 1.79-4 4v5c0 2.21 1.79 4 4 4h4c1.1 0 2-.9 2-2v-3h-2v3h-4c-1.1 0-2-.9-2-2v-5c0-1.1.9-2 2-2s4-1.79 4-4V2h-2z" />
  </svg>
);

function GrammyAmbienceComponent() {
  const [scrollY, setScrollY] = useState(0);

  // Parallax Scroll Tracking menggunakan RequestAnimationFrame (RAF) agar 60fps tanpa lagging
  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrollY(window.scrollY);
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Parallax Multipliers (kecepatan berbeda untuk efek depth 3D mendalam)
  const offsetFast = scrollY * -0.16;
  const offsetMedium = scrollY * -0.09;
  const offsetSlow = scrollY * -0.04;
  const offsetReverse = scrollY * 0.08;

  return (
    <div
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* 1. LAYER PARALLAX CEPAT (Floating Glitters & Sparkles) */}
      <div
        className="absolute inset-0 will-change-transform"
        style={{ transform: `translate3d(0, ${offsetFast}px, 0)` }}
      >
        <span className="absolute top-[14%] left-[22%] h-1.5 w-1.5 rounded-full bg-[#fcedbe] shadow-[0_0_8px_#edd58c] animate-ping [animation-duration:3.2s]" />
        <span className="absolute top-[28%] right-[16%] h-2 w-2 rotate-45 bg-[#edd58c] shadow-[0_0_10px_#edd58c] animate-pulse [animation-duration:2.4s]" />
        <span className="absolute top-[44%] left-[34%] h-1.5 w-1.5 rounded-full bg-[#ffffff] shadow-[0_0_8px_#ffffff] animate-ping [animation-duration:4s]" />
        <span className="absolute top-[58%] right-[24%] h-2 w-2 rotate-45 bg-[#c69a2f] shadow-[0_0_8px_#c69a2f] animate-pulse [animation-duration:3.6s]" />
        <span className="absolute top-[72%] left-[18%] h-1.5 w-1.5 rounded-full bg-[#fcedbe] shadow-[0_0_8px_#edd58c] animate-ping [animation-duration:2.9s]" />
        <span className="absolute top-[86%] right-[32%] h-2 w-2 rotate-45 bg-[#edd58c] shadow-[0_0_10px_#edd58c] animate-pulse [animation-duration:3.1s]" />
        <span className="absolute top-[96%] left-[25%] h-1.5 w-1.5 rounded-full bg-[#ffffff] shadow-[0_0_6px_#edd58c] animate-ping [animation-duration:3.7s]" />
      </div>

      {/* 2. LAYER PARALLAX SEDANG (Instrumen Musik Grammy Awards Kiri & Kanan) */}
      <div
        className="absolute inset-0 will-change-transform"
        style={{ transform: `translate3d(0, ${offsetMedium}px, 0)` }}
      >
        {/* Kiri */}
        <div className="absolute top-[8%] -left-2 sm:left-4 w-10 h-10 sm:w-14 sm:h-14 text-[#edd58c]/25 rotate-[-15deg] animate-[bounce_8s_infinite]">
          <GramophoneIcon />
        </div>
        <div className="absolute top-[38%] left-1 sm:left-6 w-9 h-9 sm:w-12 sm:h-12 text-[#c69a2f]/20 rotate-[12deg] animate-[pulse_6s_infinite]">
          <TrumpetIcon />
        </div>
        <div className="absolute top-[68%] -left-1 sm:left-5 w-10 h-10 sm:w-14 sm:h-14 text-[#edd58c]/25 rotate-[-8deg] animate-[bounce_10s_infinite]">
          <GrammyTrophyIcon />
        </div>
        <div className="absolute top-[88%] left-2 sm:left-7 w-8 h-8 sm:w-11 sm:h-11 text-[#c69a2f]/20 rotate-[20deg] animate-[pulse_7s_infinite]">
          <SaxophoneIcon />
        </div>

        {/* Kanan */}
        <div className="absolute top-[12%] -right-2 sm:right-4 w-10 h-10 sm:w-14 sm:h-14 text-[#edd58c]/25 rotate-[18deg] animate-[bounce_9s_infinite]">
          <GrammyTrophyIcon />
        </div>
        <div className="absolute top-[42%] right-1 sm:right-6 w-10 h-10 sm:w-13 sm:h-13 text-[#c69a2f]/20 rotate-[-14deg] animate-[pulse_5s_infinite]">
          <LyreHarpIcon />
        </div>
        <div className="absolute top-[72%] -right-1 sm:right-5 w-9 h-9 sm:w-12 sm:h-12 text-[#edd58c]/25 rotate-[15deg] animate-[bounce_7s_infinite]">
          <TrumpetIcon />
        </div>
        <div className="absolute top-[90%] right-2 sm:right-8 w-8 h-8 sm:w-11 sm:h-11 text-[#c69a2f]/20 rotate-[-10deg] animate-[pulse_8s_infinite]">
          <GramophoneIcon />
        </div>
      </div>

      {/* 3. LAYER PARALLAX LAMBAT / REVERSE (Golden Radial Orbs & Ambient Shimmer) */}
      <div
        className="absolute inset-0 will-change-transform"
        style={{ transform: `translate3d(0, ${offsetSlow}px, 0)` }}
      >
        {/* Orb 1: Golden Top Left */}
        <div className="absolute top-[12%] left-[6%] w-52 h-52 sm:w-80 sm:h-80 rounded-full bg-[radial-gradient(circle,_rgba(237,213,140,0.13)_0%,_transparent_70%)] blur-2xl animate-[pulse_9s_infinite]" />
        {/* Orb 2: Warm Amber Middle Right */}
        <div className="absolute top-[46%] right-[5%] w-60 h-60 sm:w-96 sm:h-96 rounded-full bg-[radial-gradient(circle,_rgba(198,154,47,0.11)_0%,_transparent_70%)] blur-3xl animate-[pulse_11s_infinite]" />
        {/* Orb 3: Soft Cyan/Gold Fusion Bottom Left */}
        <div className="absolute bottom-[15%] left-[10%] w-64 h-64 sm:w-[420px] sm:h-[420px] rounded-full bg-[radial-gradient(circle,_rgba(237,213,140,0.1)_0%,_transparent_70%)] blur-3xl animate-[pulse_8s_infinite]" />
      </div>

      {/* Layer Glitters Tambahan Bergerak Berlawanan (Reverse Parallax) */}
      <div
        className="absolute inset-0 will-change-transform"
        style={{ transform: `translate3d(0, ${offsetReverse}px, 0)` }}
      >
        <span className="absolute top-[22%] right-[28%] h-2 w-2 rotate-45 bg-[#edd58c] shadow-[0_0_10px_#edd58c] animate-pulse [animation-duration:2.8s]" />
        <span className="absolute top-[48%] left-[16%] h-2 w-2 rotate-45 bg-[#fcedbe] shadow-[0_0_8px_#c69a2f] animate-pulse [animation-duration:3.4s]" />
        <span className="absolute top-[76%] right-[20%] h-1.5 w-1.5 rounded-full bg-[#fcedbe] shadow-[0_0_8px_#edd58c] animate-ping [animation-duration:3.1s]" />
      </div>
    </div>
  );
}

export const GrammyAmbience = memo(GrammyAmbienceComponent);
export default GrammyAmbience;
