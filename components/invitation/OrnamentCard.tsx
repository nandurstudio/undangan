import React from "react";
import { cn } from "@/lib/utils";

interface OrnamentCardProps {
  children: React.ReactNode;
  className?: string;
  variant?: "dark" | "light";
  glow?: boolean;
}

export default function OrnamentCard({
  children,
  className = "",
  variant = "dark",
  glow = true,
}: OrnamentCardProps) {
  const isDark = variant === "dark";

  return (
    <div
      className={cn(
        "relative rounded-3xl p-5 sm:p-7 transition-all duration-300",
        isDark
          ? "bg-gradient-to-b from-[#1c1f25]/90 via-[#14161a]/95 to-[#0e1013] text-white border border-[#c69a2f]/30"
          : "bg-gradient-to-b from-[#fffefc] to-[#fbf8f0] text-gray-900 border border-[#c69a2f]/35",
        glow && isDark && "shadow-[0_12px_40px_rgba(0,0,0,0.6),0_0_24px_rgba(198,154,47,0.08)]",
        glow && !isDark && "shadow-[0_14px_44px_rgba(0,0,0,0.2),0_0_20px_rgba(198,154,47,0.12)]",
        className,
      )}
    >
      {/* Corner Ornaments */}
      {/* Top Left */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 border-t-2 border-l-2 border-[#edd58c]/70 rounded-tl-sm" />
      <div className="pointer-events-none absolute top-3.5 left-3.5 h-1 w-1 bg-[#edd58c] rotate-45 shadow-[0_0_6px_rgba(237,213,140,0.8)]" />

      {/* Top Right */}
      <div className="pointer-events-none absolute top-2.5 right-2.5 h-4 w-4 border-t-2 border-r-2 border-[#edd58c]/70 rounded-tr-sm" />
      <div className="pointer-events-none absolute top-3.5 right-3.5 h-1 w-1 bg-[#edd58c] rotate-45 shadow-[0_0_6px_rgba(237,213,140,0.8)]" />

      {/* Bottom Left */}
      <div className="pointer-events-none absolute bottom-2.5 left-2.5 h-4 w-4 border-b-2 border-l-2 border-[#edd58c]/70 rounded-bl-sm" />
      <div className="pointer-events-none absolute bottom-3.5 left-3.5 h-1 w-1 bg-[#edd58c] rotate-45 shadow-[0_0_6px_rgba(237,213,140,0.8)]" />

      {/* Bottom Right */}
      <div className="pointer-events-none absolute bottom-2.5 right-2.5 h-4 w-4 border-b-2 border-r-2 border-[#edd58c]/70 rounded-br-sm" />
      <div className="pointer-events-none absolute bottom-3.5 right-3.5 h-1 w-1 bg-[#edd58c] rotate-45 shadow-[0_0_6px_rgba(237,213,140,0.8)]" />

      {/* Konten Card */}
      <div className="relative z-10 flex flex-col h-full">{children}</div>
    </div>
  );
}

