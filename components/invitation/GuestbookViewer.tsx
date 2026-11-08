"use client";

import { useEffect, useRef, useState } from "react";

export default function GuestbookViewer({
  initialItems,
  eventId,
  totalCount,
}: {
  initialItems: Array<{
    id: string;
    attendance: "MENUNGGU" | "HADIR" | "TIDAK_HADIR" | "DIWAKILKAN";
    wish: string | null;
    updatedAt: string | Date;
    guest: {
      name: string;
      department: string | null;
    };
  }>;
  eventId: string;
  totalCount: number;
}) {
  const [items, setItems] = useState(initialItems);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(initialItems.length < totalCount);
  const [cursor, setCursor] = useState<string | null>(
    initialItems.length > 0 ? initialItems[initialItems.length - 1].id : null
  );
  const [isExpanded, setIsExpanded] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Sync jika initialItems berubah dari server
  useEffect(() => {
    setItems(initialItems);
    setHasMore(initialItems.length < totalCount);
    setCursor(initialItems.length > 0 ? initialItems[initialItems.length - 1].id : null);
  }, [initialItems, totalCount]);

  const loadMore = async () => {
    if (isLoading || !hasMore || !cursor) return;
    setIsLoading(true);

    try {
      const res = await fetch(
        `/api/guestbook?eventId=${encodeURIComponent(eventId)}&cursor=${encodeURIComponent(cursor)}&limit=5`
      );
      const data = await res.json();

      if (data.ok && data.items) {
        setItems((prev) => [...prev, ...data.items]);
        setHasMore(data.hasMore);
        setCursor(data.nextCursor);
        setIsExpanded(true);
      }
    } catch (err) {
      console.error("Gagal load more ucapan", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCollapse = () => {
    // Ciutkan kembali ke 5 ucapan awal
    setItems(initialItems.slice(0, 5));
    setHasMore(totalCount > 5);
    setCursor(initialItems.length >= 5 ? initialItems[4].id : null);
    setIsExpanded(false);
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const attendanceLabel = {
    MENUNGGU: "Menunggu",
    HADIR: "Akan Hadir",
    TIDAK_HADIR: "Tidak Hadir",
    DIWAKILKAN: "Diwakilkan",
  };

  const attendanceClass = {
    MENUNGGU: "bg-slate-100 text-slate-700 border-slate-300",
    HADIR: "bg-emerald-50 text-emerald-700 border-emerald-300",
    TIDAK_HADIR: "bg-rose-50 text-rose-700 border-rose-300",
    DIWAKILKAN: "bg-amber-50 text-amber-700 border-amber-300",
  };

  function shortDate(date: string | Date) {
    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    }).format(new Date(date));
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header Buku Tamu */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#c69a2f]/20">
        <h3 className="font-wedding text-2xl font-bold tracking-normal text-[#917c52]">
          Buku Tamu
        </h3>
        <span className="rounded-full border border-[#c69a2f]/40 bg-[#f6ecd4] px-3.5 py-1 text-xs font-bold text-[#735118] shadow-xs">
          {totalCount} ucapan
        </span>
      </div>

      {/* Frame Container dengan Tinggi Terjaga (max-h-[380px] sm:max-h-[410px]) */}
      <div
        ref={scrollRef}
        className="mt-3.5 h-[340px] sm:h-[370px] space-y-3.5 overflow-y-auto pr-1.5 scrollbar-thin scrollbar-thumb-[#c69a2f]/40 scrollbar-track-transparent"
      >
        {items.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center py-10">
            <span className="text-3xl mb-2">✍️</span>
            <p className="text-sm font-serif italic text-gray-500">
              Belum ada ucapan. Jadilah yang pertama memberikan doa &amp; pesan!
            </p>
          </div>
        )}

        {items.map((item) => (
          <div
            key={item.id}
            className="group relative rounded-2xl border border-[#c69a2f]/20 bg-[#fffdfa] p-4 shadow-xs transition-all hover:border-[#c69a2f]/50 hover:shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#00afef] shrink-0" />
                <strong className="text-sm text-gray-900 font-bold">
                  {item.guest.name}
                </strong>
                {item.guest.department && (
                  <span className="text-xs text-gray-500 font-medium">
                    ({item.guest.department})
                  </span>
                )}
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${
                  attendanceClass[item.attendance]
                }`}
              >
                {attendanceLabel[item.attendance]}
              </span>
            </div>

            <p className="mt-2.5 font-serif italic text-sm leading-relaxed text-gray-800">
              &ldquo;{item.wish}&rdquo;
            </p>

            <div className="mt-2 flex items-center justify-end text-[11px] font-medium text-gray-400">
              <span>{shortDate(item.updatedAt)}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Kontrol Load More & Ciutkan (Tinggi Frame Tetap Konsisten) */}
      <div className="mt-3.5 pt-2 border-t border-[#c69a2f]/15 flex items-center justify-between gap-2">
        {hasMore ? (
          <button
            type="button"
            onClick={loadMore}
            disabled={isLoading}
            className="group relative inline-flex items-center gap-1.5 overflow-hidden rounded-xl border border-[#c69a2f]/50 bg-gradient-to-r from-[#faf6ed] to-[#f4ebd0] px-4 py-1.5 text-xs font-bold text-[#735118] shadow-xs transition-all duration-300 hover:scale-[1.02] hover:border-[#c69a2f] active:scale-[0.98] cursor-pointer disabled:opacity-50"
          >
            {/* Shimmer sweep effect */}
            <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/60 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
            <svg
              className={`h-3.5 w-3.5 text-[#c69a2f] ${isLoading ? "animate-spin" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              {isLoading ? (
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
              )}
            </svg>
            <span>{isLoading ? "Memuat..." : "Tampilkan Lebih Banyak (+5)"}</span>
          </button>
        ) : (
          <span className="text-[11px] font-serif italic text-gray-400">
            Semua ucapan telah dimuat
          </span>
        )}

        {isExpanded && (
          <button
            type="button"
            onClick={handleCollapse}
            className="group relative inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-gray-600 transition-all hover:bg-gray-50 active:scale-95 cursor-pointer"
          >
            <svg className="h-3.5 w-3.5 text-gray-400 group-hover:-translate-y-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 15l7-7 7 7" />
            </svg>
            <span>Ciutkan</span>
          </button>
        )}
      </div>
    </div>
  );
}
