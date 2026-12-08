"use client";

import { useRef, useState } from "react";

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
  const [prevInitial, setPrevInitial] = useState(initialItems);
  const [prevTotalCount, setPrevTotalCount] = useState(totalCount);
  const [isExpanded, setIsExpanded] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  if (initialItems !== prevInitial || totalCount !== prevTotalCount) {
    setPrevInitial(initialItems);
    setPrevTotalCount(totalCount);
    setItems(initialItems);
    setHasMore(initialItems.length < totalCount);
    setCursor(initialItems.length > 0 ? initialItems[initialItems.length - 1].id : null);
  }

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
    setItems(initialItems.slice(0, 5));
    setHasMore(totalCount > 5);
    setCursor(initialItems.length >= 5 ? initialItems[4].id : null);
    setIsExpanded(false);
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Badge Status Kehadiran Mewah (Tanpa Emoji, Royal Minimalist Micro-Badge)
  const getBadgeStyle = (attendance: "MENUNGGU" | "HADIR" | "TIDAK_HADIR" | "DIWAKILKAN") => {
    switch (attendance) {
      case "HADIR":
        return {
          label: "Akan Hadir",
          dotColor: "bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.6)]",
          wrapper: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700",
        };
      case "TIDAK_HADIR":
        return {
          label: "Tidak Bisa Hadir",
          dotColor: "bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.6)]",
          wrapper: "border-rose-400/30 bg-rose-500/10 text-rose-700",
        };
      case "DIWAKILKAN":
        return {
          label: "Diwakilkan",
          dotColor: "bg-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.6)]",
          wrapper: "border-amber-400/30 bg-amber-500/10 text-amber-700",
        };
      default:
        return {
          label: "Menunggu",
          dotColor: "bg-slate-400",
          wrapper: "border-slate-300 bg-slate-100 text-slate-600",
        };
    }
  };

  function shortDate(date: string | Date) {
    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    }).format(new Date(date));
  }

  // Generate Avatar Inisial Elegan
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase();
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header Buku Tamu */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#c69a2f]/20">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#c69a2f] to-[#917c52] text-white shadow-xs">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <h3 className="font-wedding text-2xl font-bold tracking-normal text-[#917c52]">
            Buku Tamu &amp; Doa
          </h3>
        </div>
        <span className="rounded-full border border-[#c69a2f]/40 bg-[#f6ecd4] px-3.5 py-1 text-xs font-bold text-[#735118] shadow-xs">
          {totalCount} ucapan
        </span>
      </div>

      {/* Frame Container dengan Tinggi Terjaga & Gaya Bubble Chat WhatsApp/iMessage Mewah */}
      <div
        ref={scrollRef}
        className="mt-3.5 h-[340px] sm:h-[370px] space-y-4 overflow-y-auto pr-1.5 scrollbar-thin scrollbar-thumb-[#c69a2f]/40 scrollbar-track-transparent"
      >
        {items.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center py-10">
            <p className="text-sm font-serif italic text-gray-500">
              Belum ada ucapan. Jadilah yang pertama memberikan doa restu &amp; pesan!
            </p>
          </div>
        )}

        {items.map((item) => {
          const badge = getBadgeStyle(item.attendance);
          return (
            <div key={item.id} className="flex items-start gap-2.5 group">
              {/* Avatar Inisial Lingkaran Emas */}
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#c69a2f]/40 bg-gradient-to-br from-[#1c1f25] to-[#121418] text-xs font-bold text-[#edd58c] shadow-xs select-none">
                {getInitials(item.guest.name)}
              </div>

              {/* Chat Bubble Container dengan Ekor Bubble */}
              <div className="relative flex-1 rounded-2xl rounded-tl-sm border border-[#c69a2f]/25 bg-gradient-to-br from-[#ffffff] via-[#fffdfa] to-[#fbf8f0] p-3.5 shadow-sm transition-all duration-200 hover:border-[#c69a2f]/60 hover:shadow-md">
                {/* Header Bubble: Nama + Departemen + Badge Status */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-[#c69a2f]/10 pb-2">
                  <div className="flex flex-wrap items-baseline gap-1.5">
                    <span className="font-sans text-sm font-bold text-gray-900 tracking-tight">
                      {item.guest.name}
                    </span>
                    {item.guest.department && (
                      <span className="text-[11px] font-medium text-gray-500">
                        • {item.guest.department}
                      </span>
                    )}
                  </div>

                  {/* Micro Badge Mewah (Bukan Pill Norak) */}
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${badge.wrapper}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${badge.dotColor}`} />
                    <span>{badge.label}</span>
                  </span>
                </div>

                {/* Pesan Wish dalam Font Serif Italic Elegan */}
                <p className="mt-2 font-serif italic text-sm leading-relaxed text-gray-800 break-words">
                  &ldquo;{item.wish}&rdquo;
                </p>

                {/* Timestamp di Sudut Kanan Bawah Bubble */}
                <div className="mt-2 flex items-center justify-end gap-1 text-[10px] font-medium text-gray-400">
                  <svg className="h-3 w-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>{shortDate(item.updatedAt)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Kontrol Load More & Ciutkan (Tinggi Frame Tetap Terjaga Konsisten) */}
      <div className="mt-3.5 pt-2 border-t border-[#c69a2f]/15 flex items-center justify-between gap-2">
        {hasMore ? (
          <button
            type="button"
            onClick={loadMore}
            disabled={isLoading}
            className="btn-shimmer inline-flex items-center gap-1.5 rounded-xl border border-[#c69a2f]/60 bg-gradient-to-r from-[#faf6ed] to-[#f4ebd0] px-4 py-2 text-xs font-bold text-[#735118] shadow-xs transition-all duration-200 hover:scale-[1.02] hover:border-[#c69a2f] active:scale-[0.98] cursor-pointer disabled:opacity-50"
          >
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
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-gray-600 transition-all hover:bg-gray-50 active:scale-95 cursor-pointer"
          >
            <svg className="h-3.5 w-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 15l7-7 7 7" />
            </svg>
            <span>Ciutkan</span>
          </button>
        )}
      </div>
    </div>
  );
}
