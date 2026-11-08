import React from "react";

interface GoldenSeparatorProps {
  className?: string;
  variant?: "top" | "bottom";
}

export default function GoldenSeparator({
  className = "",
  variant = "top",
}: GoldenSeparatorProps) {
  if (variant === "bottom") {
    // Variasi Bawah: Crest Tiara / Fleur-de-lis Style dengan filigree & triple star
    return (
      <div
        className={`relative flex items-center justify-center gap-3 w-full max-w-lg mx-auto select-none py-1 sm:py-2 ${className}`}
        aria-hidden="true"
      >
        {/* Garis Kiri Dobel Emas */}
        <div className="flex-1 flex flex-col gap-0.5 justify-center">
          <span className="h-[1.5px] w-full bg-gradient-to-r from-transparent via-[#c69a2f]/80 to-[#edd58c]" />
          <span className="h-[0.5px] w-4/5 ml-auto bg-gradient-to-r from-transparent via-[#edd58c]/40 to-[#c69a2f]/60" />
        </div>

        {/* Ornamen Tengah: Filigree Crest & Triple Diamond Star (Grammy / Oscar Trophy Motif) */}
        <div className="flex items-center gap-2 shrink-0 px-1">
          {/* Sayap Ornamen Kiri */}
          <svg className="w-5 h-5 text-[#c69a2f]" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C8 6 3 9 1 14c2 0 5-1 7-3-1 3-1 6 1 8 1-3 3-5 5-7-1 4 0 7 2 9 0-3 1-6 2-8-2-3-4-7-6-11z" opacity="0.85" />
          </svg>

          {/* Center Medallion */}
          <div className="relative flex items-center justify-center h-6 w-6">
            <div className="absolute h-4 w-4 rotate-45 border border-[#edd58c] bg-[#161410] shadow-[0_0_12px_rgba(237,213,140,0.7)]" />
            <div className="absolute h-2.5 w-2.5 rotate-45 bg-gradient-to-br from-[#edd58c] to-[#c69a2f]" />
            <span className="absolute h-1 w-1 rounded-full bg-white shadow-[0_0_6px_#ffffff]" />
          </div>

          {/* Sayap Ornamen Kanan (Mirror) */}
          <svg className="w-5 h-5 text-[#c69a2f] scale-x-[-1]" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C8 6 3 9 1 14c2 0 5-1 7-3-1 3-1 6 1 8 1-3 3-5 5-7-1 4 0 7 2 9 0-3 1-6 2-8-2-3-4-7-6-11z" opacity="0.85" />
          </svg>
        </div>

        {/* Garis Kanan Dobel Emas */}
        <div className="flex-1 flex flex-col gap-0.5 justify-center">
          <span className="h-[1.5px] w-full bg-gradient-to-l from-transparent via-[#c69a2f]/80 to-[#edd58c]" />
          <span className="h-[0.5px] w-4/5 mr-auto bg-gradient-to-l from-transparent via-[#edd58c]/40 to-[#c69a2f]/60" />
        </div>
      </div>
    );
  }

  // Variasi Atas: Archway Royal Header dengan Central Diamond & Winged Rays
  return (
    <div
      className={`relative flex items-center justify-center gap-2.5 w-full max-w-lg mx-auto select-none py-1 sm:py-2 ${className}`}
      aria-hidden="true"
    >
      {/* Garis Gradasi Kiri Emas */}
      <div className="flex-1 flex items-center">
        <span className="h-px w-full bg-gradient-to-r from-transparent via-[#c69a2f]/70 to-[#edd58c]" />
        <span className="h-1.5 w-1.5 rounded-full bg-[#edd58c]/80 -mr-0.5 shadow-[0_0_4px_#edd58c]" />
      </div>

      {/* Ornamen Tengah: Archway Diamond & Flourish */}
      <div className="flex items-center gap-1.5 shrink-0">
        <span className="h-1 w-1 rotate-45 bg-[#c69a2f]/80" />
        <span className="h-1.5 w-1.5 rotate-45 bg-[#edd58c]" />

        <div className="relative flex items-center justify-center h-6 w-6">
          {/* Diamond Luar */}
          <div className="h-3.5 w-3.5 rotate-45 border border-[#edd58c] bg-[#1a1814] shadow-[0_0_10px_rgba(237,213,140,0.6)]" />
          {/* Diamond Tengah */}
          <div className="absolute h-2 w-2 rotate-45 bg-[#c69a2f]" />
          {/* Inti Cahaya */}
          <div className="absolute h-0.5 w-0.5 rounded-full bg-white" />
        </div>

        <span className="h-1.5 w-1.5 rotate-45 bg-[#edd58c]" />
        <span className="h-1 w-1 rotate-45 bg-[#c69a2f]/80" />
      </div>

      {/* Garis Gradasi Kanan Emas */}
      <div className="flex-1 flex items-center">
        <span className="h-1.5 w-1.5 rounded-full bg-[#edd58c]/80 -ml-0.5 shadow-[0_0_4px_#edd58c]" />
        <span className="h-px w-full bg-gradient-to-l from-transparent via-[#c69a2f]/70 to-[#edd58c]" />
      </div>
    </div>
  );
}
