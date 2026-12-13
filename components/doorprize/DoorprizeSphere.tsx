"use client";

import { useState } from "react";

import { DoorprizeSphere2D } from "./DoorprizeSphere2D";
import { DoorprizeSphere3D } from "./DoorprizeSphere3D";

interface DoorprizeSphereProps {
  spinning: boolean;
  droppedCount?: number;
  isQuotaFull?: boolean;
  size?: number;
  onPullLever?: () => void;
  onJamLever?: () => void;
  topRightSlot?: React.ReactNode;
}

export function DoorprizeSphere({
  spinning,
  droppedCount = 0,
  isQuotaFull = false,
  size = 320,
  onPullLever,
  onJamLever,
  topRightSlot,
}: DoorprizeSphereProps) {
  const [mode, setMode] = useState<"3D" | "2D">(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem("doorprize_sphere_mode");
      if (saved === "2D" || saved === "3D") return saved;
    }
    return "3D";
  });

  const handleSelectMode = (next: "3D" | "2D") => {
    setMode(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("doorprize_sphere_mode", next);
    }
  };

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <div className="inline-flex rounded-lg border border-white/10 bg-white/[0.04] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => handleSelectMode("3D")}
            className={`rounded-md px-3 py-1 font-medium transition ${
              mode === "3D"
                ? "bg-amber-400 text-slate-950 shadow"
                : "text-white/60 hover:text-white"
            }`}
          >
            3D Mode
          </button>
          <button
            type="button"
            onClick={() => handleSelectMode("2D")}
            className={`rounded-md px-3 py-1 font-medium transition ${
              mode === "2D"
                ? "bg-amber-400 text-slate-950 shadow"
                : "text-white/60 hover:text-white"
            }`}
          >
            2D Mode
          </button>
        </div>
        {topRightSlot}
      </div>

      {mode === "3D" ? (
        <DoorprizeSphere3D
          spinning={spinning}
          droppedCount={droppedCount}
          isQuotaFull={isQuotaFull}
          size={size}
          onPullLever={onPullLever}
          onJamLever={onJamLever}
        />
      ) : (
        <DoorprizeSphere2D
          spinning={spinning}
          droppedCount={droppedCount}
          isQuotaFull={isQuotaFull}
          size={Math.min(size, 280)}
          onPullLever={onPullLever}
          onJamLever={onJamLever}
        />
      )}
    </div>
  );
}
