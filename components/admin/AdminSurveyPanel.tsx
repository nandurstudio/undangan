"use client";

import { Download, RefreshCw, Search, Star } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

type SurveyRow = {
  id: string;
  guestId: string;
  token: string;
  name: string;
  nik: string | null;
  department: string | null;
  venueRating: number;
  programRating: number;
  cateringRating: number;
  gimmickRating: number;
  overallRating: number;
  impression: string | null;
  improvement: string | null;
  updatedAt: string;
};

type SurveySummary = {
  totalGuests: number;
  totalResponses: number;
  responseRate: number;
  averages: {
    venueRating: number;
    programRating: number;
    cateringRating: number;
    gimmickRating: number;
    overallRating: number;
  };
};

const SCORE_LABELS: Record<number, { short: string; cls: string }> = {
  1: { short: "STP", cls: "border-rose-400/45 bg-rose-500/15 text-rose-300" },
  2: { short: "TP", cls: "border-orange-400/45 bg-orange-500/15 text-orange-300" },
  3: { short: "CP", cls: "border-white/40 bg-white/10 text-white" },
  4: { short: "P", cls: "border-emerald-400/45 bg-emerald-500/15 text-emerald-300" },
  5: { short: "SP", cls: "border-[#edd58c]/65 bg-[#c69a2f]/20 text-[#edd58c]" },
};

const QUESTION_META = [
  { key: "venueRating", label: "1. Venue Acara" },
  { key: "programRating", label: "2. Rangkaian Acara" },
  { key: "cateringRating", label: "3. Konsumsi" },
  { key: "gimmickRating", label: "4. Gimmick" },
  { key: "overallRating", label: "5. Keseluruhan" },
] as const;

export default function AdminSurveyPanel() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<SurveySummary>({
    totalGuests: 0,
    totalResponses: 0,
    responseRate: 0,
    averages: {
      venueRating: 0,
      programRating: 0,
      cateringRating: 0,
      gimmickRating: 0,
      overallRating: 0,
    },
  });
  const [rows, setRows] = useState<SurveyRow[]>([]);

  const loadSurvey = useCallback(async (qStr: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/survey?q=${encodeURIComponent(qStr)}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setSummary(data.summary);
        setRows(data.responses);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadSurvey(query);
    }, 220);
    return () => clearTimeout(t);
  }, [query, loadSurvey]);

  return (
    <div className="space-y-4">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-7">
        <div className="rounded-2xl border border-[#c69a2f]/35 bg-[#14171d] p-3.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-white/55">
            Responden
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#edd58c]">
            {summary.totalResponses}
            <span className="ml-1 text-xs font-normal text-white/50">
              / {summary.totalGuests}
            </span>
          </p>
          <p className="mt-0.5 text-[11px] text-emerald-300 font-semibold">
            {summary.responseRate}% partisipasi
          </p>
        </div>

        {QUESTION_META.map((q) => {
          const val = summary.averages[q.key];
          return (
            <div
              key={q.key}
              className="rounded-2xl border border-white/10 bg-[#14171d] p-3.5"
            >
              <p className="truncate text-[10px] font-bold uppercase tracking-wider text-white/55">
                {q.label}
              </p>
              <div className="mt-1 flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-[#edd58c] text-[#edd58c]" />
                <span className="text-2xl font-extrabold text-white">
                  {val ? val.toFixed(2) : "0.00"}
                </span>
                <span className="text-[11px] text-white/45">/ 5</span>
              </div>
            </div>
          );
        })}

        <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#14171d] p-3.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-white/55">
            Skala
          </p>
          <p className="text-[11px] leading-snug text-white/75">
            1 STP • 2 TP • 3 CP • 4 P • 5 SP
          </p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#14171d] px-4 py-3">
        <div className="relative min-w-[220px] flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/40" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, NIK, departemen, kesan, atau saran..."
            className="w-full rounded-xl border border-white/15 bg-black/50 pl-9 pr-3 py-2 text-xs text-white placeholder:text-white/35 focus:border-amber-300/60 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadSurvey(query)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white/80 hover:bg-white/10 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <a
            href={`/api/admin/survey?format=csv&q=${encodeURIComponent(query)}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-300 px-3.5 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-200"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </a>
        </div>
      </div>

      {/* Responses Table */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#14171d]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 bg-white/[0.03] text-[10px] uppercase tracking-wider text-white/55">
              <tr>
                <th className="px-3.5 py-3">Peserta</th>
                <th className="px-2.5 py-3 text-center">Venue</th>
                <th className="px-2.5 py-3 text-center">Acara</th>
                <th className="px-2.5 py-3 text-center">Konsumsi</th>
                <th className="px-2.5 py-3 text-center">Gimmick</th>
                <th className="px-2.5 py-3 text-center">Overall</th>
                <th className="px-3.5 py-3 min-w-[220px]">6. Kesan</th>
                <th className="px-3.5 py-3 min-w-[220px]">7. Saran Improve</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-white/45">
                    {loading ? "Memuat hasil survey..." : "Belum ada responden survey."}
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id} className="hover:bg-white/[0.02]">
                    <td className="px-3.5 py-3 align-top">
                      <p className="font-semibold text-white">{r.name}</p>
                      <p className="text-[10px] text-white/50">
                        {r.nik || "—"} • {r.department || "—"}
                      </p>
                    </td>
                    {[
                      r.venueRating,
                      r.programRating,
                      r.cateringRating,
                      r.gimmickRating,
                      r.overallRating,
                    ].map((score, i) => {
                      const meta = SCORE_LABELS[score];
                      return (
                        <td key={i} className="px-2.5 py-3 text-center align-top">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${
                              meta?.cls ?? "border-[#c69a2f]/40 bg-[#c69a2f]/15 text-[#edd58c]"
                            }`}
                          >
                            {score} {meta?.short ?? ""}
                          </span>
                        </td>
                      );
                    })}
                    <td className="px-3.5 py-3 align-top text-white/80">
                      {r.impression || <span className="text-white/30">—</span>}
                    </td>
                    <td className="px-3.5 py-3 align-top text-white/80">
                      {r.improvement || <span className="text-white/30">—</span>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
