import React from "react";

export default function GoldenSeparator({ className = "" }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center gap-3 w-full max-w-md mx-auto select-none py-1 sm:py-2 ${className}`}>
      {/* Garis Gradasi Kiri Emas */}
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#c69a2f]/70 to-[#edd58c]" />

      {/* Ornamen Tengah: Diamond & Starburst Lux */}
      <div className="flex items-center gap-1.5 shrink-0">
        <span className="h-1 w-1 rotate-45 bg-[#c69a2f]/80" />
        <div className="relative flex items-center justify-center h-5 w-5">
          {/* Diamond Luar */}
          <div className="h-3 w-3 rotate-45 border border-[#edd58c] bg-[#1a1814] shadow-[0_0_10px_rgba(237,213,140,0.6)]" />
          {/* Diamond Dalam */}
          <div className="absolute h-1.5 w-1.5 rotate-45 bg-[#c69a2f]" />
        </div>
        <span className="h-1 w-1 rotate-45 bg-[#c69a2f]/80" />
      </div>

      {/* Garis Gradasi Kanan Emas */}
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#c69a2f]/70 to-[#edd58c]" />
    </div>
  );
}

