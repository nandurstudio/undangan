"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";

export interface CandidateGuest {
  id: string;
  name: string;
  nik: string | null;
  department: string | null;
}

interface DoorprizeGridDrawProps {
  candidates: CandidateGuest[];
  spinning: boolean;
  winners: CandidateGuest[];
  drawCount: number;
}

function getGridColsClass(count: number) {
  if (count <= 3) return "grid-cols-1 sm:grid-cols-3";
  if (count <= 5) return "grid-cols-2 sm:grid-cols-3 md:grid-cols-5";
  if (count <= 10) return "grid-cols-2 sm:grid-cols-5";
  return "grid-cols-2 sm:grid-cols-5 lg:grid-cols-10";
}

export function DoorprizeGridDraw({
  candidates,
  spinning,
  winners,
  drawCount,
}: DoorprizeGridDrawProps) {
  const [slots, setSlots] = useState<CandidateGuest[]>([]);
  const [activeIndices, setActiveIndices] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!spinning || candidates.length === 0) return;

    const pickSlots = () => {
      const next: CandidateGuest[] = [];
      for (let i = 0; i < drawCount; i++) {
        next.push(candidates[Math.floor(Math.random() * candidates.length)]);
      }
      setSlots(next);

      const highlighted = new Set<number>();
      const highlightCount = Math.max(1, Math.ceil(drawCount * 0.25));
      for (let i = 0; i < highlightCount; i++) {
        highlighted.add(Math.floor(Math.random() * drawCount));
      }
      setActiveIndices(highlighted);
    };

    pickSlots();
    const timer = setInterval(pickSlots, 90);
    return () => clearInterval(timer);
  }, [spinning, candidates, drawCount]);

  const colsClass = getGridColsClass(drawCount);

  if (winners.length > 0) {
    return (
      <div className="w-full">
        <div className="mb-3 flex items-center justify-center gap-2 text-amber-300">
          <Sparkles className="h-5 w-5" />
          <span className="text-sm font-semibold uppercase tracking-wider">
            {winners.length} Pemenang Terpilih
          </span>
        </div>
        <div className={`grid gap-1.5 ${colsClass}`}>
          {winners.map((w, idx) => (
            <div
              key={w.id}
              className="min-h-[64px] rounded-xl border border-amber-400/60 bg-gradient-to-br from-amber-500/20 via-amber-500/5 to-transparent p-2.5 shadow-[0_0_20px_rgba(245,158,11,0.18)]"
            >
              <div className="flex items-center justify-between text-[10px] font-semibold text-amber-300">
                <span>#{idx + 1}</span>
                <span className="font-mono">{w.nik ?? "-"}</span>
              </div>
              <p className="mt-1 truncate text-xs font-semibold text-white">{w.name}</p>
              <p className="truncate text-[10px] text-white/60">{w.department ?? "-"}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Before draw starts: show empty/blurred placeholder slots (same size as winner)
  if (!spinning) {
    return (
      <div className={`grid w-full gap-1.5 ${colsClass}`}>
        {Array.from({ length: drawCount }, (_, idx) => (
          <div
            key={idx}
            className="min-h-[64px] rounded-xl border border-white/10 bg-white/[0.03] p-2.5"
          >
            <div className="flex items-center justify-between text-[10px] text-white/30">
              <span>#{idx + 1}</span>
              <span className="font-mono blur-[2px]">K000••••</span>
            </div>
            <p className="mt-1 truncate text-xs font-semibold text-white/30 blur-[3px] select-none">
              Nama Peserta
            </p>
            <p className="truncate text-[10px] text-white/20 blur-[2px] select-none">
              Department
            </p>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={`grid w-full gap-1.5 ${colsClass}`}>
      {slots.map((guest, idx) => {
        const isLit = activeIndices.has(idx);
        return (
          <div
            key={`${guest?.id ?? idx}-${idx}`}
            className={`min-h-[64px] rounded-xl border p-2.5 transition-all duration-75 ${
              isLit
                ? "scale-[1.03] border-amber-400 bg-amber-500/25 shadow-[0_0_16px_rgba(245,158,11,0.45)]"
                : "border-white/10 bg-white/[0.04]"
            }`}
          >
            <div className="flex items-center justify-between text-[10px] text-amber-300/80">
              <span>#{idx + 1}</span>
              <span className="font-mono">{guest?.nik ?? "—"}</span>
            </div>
            <p className="mt-1 truncate text-xs font-semibold text-white">
              {guest?.name ?? "—"}
            </p>
            <p className="truncate text-[10px] text-white/50">
              {guest?.department ?? "—"}
            </p>
          </div>
        );
      })}
    </div>
  );
}
