"use client";

import { Loader2, Search, Trophy } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type Suggestion = {
  id: string;
  name: string;
  department: string | null;
  isWinner: boolean;
  prize: string | null;
};

export default function DoorprizeSearch({
  initialQuery,
  initialPageSize,
  sort,
  dir,
}: {
  initialQuery: string;
  initialPageSize: number;
  sort: string;
  dir: string;
}) {
  const router = useRouter();
  const pickerRef = useRef<HTMLDivElement | null>(null);
  const [query, setQuery] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [pageSize, setPageSize] = useState(initialPageSize);

  useEffect(() => {
    const interval = setInterval(() => {
      router.refresh();
    }, 15000);
    return () => clearInterval(interval);
  }, [router]);

  useEffect(() => {
    function closeOnOutsideClick(event: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      router.refresh();
    }, 15000);
    return () => clearInterval(interval);
  }, [router]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    let active = true;
    const timer = window.setTimeout(() => {
      fetch(`/api/doorprize/suggest?q=${encodeURIComponent(trimmed)}`, {
        cache: "no-store",
      })
        .then((response) => response.json())
        .then((data) => {
          if (active) setSuggestions(data.ok ? data.suggestions ?? [] : []);
        })
        .catch(() => {
          if (active) setSuggestions([]);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  function changeQuery(value: string) {
    setQuery(value);
    const trimmed = value.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setLoading(false);
      setOpen(false);
      return;
    }
    setLoading(true);
    setOpen(true);
  }

  function selectSuggestion(suggestion: Suggestion) {
    setQuery(suggestion.name);
    setOpen(false);
    setSuggestions([]);

    const params = new URLSearchParams({
      q: suggestion.name,
      page: "1",
      pageSize: String(initialPageSize),
      sort,
      dir,
    });
    router.push(`/doorprize?${params.toString()}`);
  }

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    const params = new URLSearchParams({
      page: "1",
      pageSize: String(pageSize),
      sort,
      dir,
    });
    if (trimmed) params.set("q", trimmed);
    setOpen(false);
    router.push(`/doorprize?${params.toString()}`);
  }

  function changePageSize(nextPageSize: number) {
    setPageSize(nextPageSize);
    const params = new URLSearchParams({
      page: "1",
      pageSize: String(nextPageSize),
      sort,
      dir,
    });
    if (query.trim()) params.set("q", query.trim());
    setOpen(false);
    router.push(`/doorprize?${params.toString()}`);
  }

  return (
    <div ref={pickerRef} className="relative min-w-0 flex-1">
      <label htmlFor="doorprize-search" className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-white/55">
        Cari nama, NIK, atau departemen
      </label>
      <div className="flex items-center gap-2">
        <form onSubmit={submitSearch} className="flex min-w-0 flex-1 items-center rounded-xl border border-white/15 bg-black/30 px-3 focus-within:border-[#c69a2f]/60">
          <Search className="h-4 w-4 shrink-0 text-white/45" />
          <input
            id="doorprize-search"
            value={query}
            onChange={(event) => changeQuery(event.target.value)}
            onFocus={() => query.trim().length >= 2 && setOpen(true)}
            placeholder="Ketik nama atau departemen..."
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent px-2 py-2.5 text-sm text-white outline-none placeholder:text-white/35"
          />
          {loading && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#edd58c]" />}
        </form>

        <label htmlFor="doorprize-page-size" className="sr-only">Jumlah baris</label>
        <select
          id="doorprize-page-size"
          value={pageSize}
          onChange={(event) => changePageSize(Number(event.target.value))}
          className="h-[42px] shrink-0 rounded-xl border border-white/15 bg-[#111318] px-3 py-0 text-xs font-medium leading-none text-white outline-none focus:border-[#c69a2f]/60"
        >
          <option value={10}>10</option>
          <option value={20}>20</option>
          <option value={50}>50</option>
        </select>
      </div>

      {open && query.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-full z-40 mt-1 max-h-72 overflow-y-auto rounded-xl border border-[#c69a2f]/35 bg-[#0d0f12] p-1 shadow-2xl">
          {loading && suggestions.length === 0 ? (
            <div className="px-3 py-2.5 text-[11px] text-white/50">Mencari peserta...</div>
          ) : suggestions.length === 0 ? (
            <div className="px-3 py-2.5 text-[11px] text-white/45">Peserta tidak ditemukan.</div>
          ) : (
            suggestions.map((suggestion) => (
              <button
                key={suggestion.id}
                type="button"
                onClick={() => selectSuggestion(suggestion)}
                className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-[#c69a2f]/10"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">{suggestion.name}</p>
                  <p className="mt-0.5 truncate text-[10px] text-white/50">
                    {suggestion.department || "Departemen tidak tersedia"}
                  </p>
                </div>
                {suggestion.isWinner ? (
                  <span className="flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 text-[9px] font-bold text-emerald-300">
                    <Trophy className="h-3 w-3" />
                    Menang
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full border border-white/10 bg-white/5 px-2 py-1 text-[9px] font-semibold text-white/45">
                    Belum
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
