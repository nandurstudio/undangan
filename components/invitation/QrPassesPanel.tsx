"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
  CATEGORY_META,
  type CheckInCategoryType,
} from "@/lib/checkin-categories";

export type QrPassItem = {
  category: CheckInCategoryType;
  qrSrc: string;
  claimedAt: string | null;
  claimedBy?: string | null;
};

function formatClaimTime(iso: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

function CategoryIcon({
  category,
  className = "h-5 w-5 text-[#edd58c]",
}: {
  category: CheckInCategoryType;
  className?: string;
}) {
  if (category === "MAKAN") {
    // Dining / Fork & Knife icon
    return (
      <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.8}
          d="M4 3v7a3 3 0 003 3v8m0-8a3 3 0 003-3V3M7 3v7m10-7v18m0-18c2 0 3 2 3 5s-1 5-3 5"
        />
      </svg>
    );
  }
  if (category === "GIMMICK") {
    // Gift / Souvenir icon
    return (
      <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.8}
          d="M20 12v8a2 2 0 01-2 2H6a2 2 0 01-2-2v-8m16 0H4m16 0V8a1 1 0 00-1-1H5a1 1 0 00-1 1v4m8-5v15m0-15c-1.5-2.5-5-2.5-5 0s3.5 0 5 0zm0 0c1.5-2.5 5-2.5 5 0s-3.5 0-5 0z"
        />
      </svg>
    );
  }
  // H+7 / Voucher Gimmick (Setelah Acara) — Sparkle Star / Gift Pass icon
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.8}
        d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
      />
    </svg>
  );
}

export default function QrPassesPanel({
  guestName,
  passes,
}: {
  guestName: string;
  passes: QrPassItem[];
}) {
  const [activePass, setActivePass] = useState<QrPassItem | null>(null);
  const [activeIconCategory, setActiveIconCategory] = useState<CheckInCategoryType | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [iconModalStyle, setIconModalStyle] = useState<React.CSSProperties>({});
  const [iconBackdropOpacity, setIconBackdropOpacity] = useState(0);
  const iconTriggerRef = useRef<HTMLButtonElement | null>(null);

  const openIconLightbox = (category: CheckInCategoryType, triggerEl: HTMLButtonElement) => {
    if (isAnimating) return;
    iconTriggerRef.current = triggerEl;
    const rect = triggerEl.getBoundingClientRect();
    setIsAnimating(true);
    setIconBackdropOpacity(0);
    setIconModalStyle({
      position: "fixed",
      top: `${rect.top}px`,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      borderRadius: "0.75rem",
      opacity: 1,
      transition: "none",
    });
    setActiveIconCategory(category);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const targetWidth = Math.min(vw * 0.84, 300);
        const targetHeight = 290;
        const targetLeft = (vw - targetWidth) / 2;
        const targetTop = (vh - targetHeight) / 2;
        setIconBackdropOpacity(1);
        setIconModalStyle({
          position: "fixed",
          top: `${targetTop}px`,
          left: `${targetLeft}px`,
          width: `${targetWidth}px`,
          height: `${targetHeight}px`,
          borderRadius: "1.5rem",
          opacity: 1,
          transition: "all 0.45s cubic-bezier(0.16, 1, 0.3, 1)",
        });
        window.setTimeout(() => setIsAnimating(false), 450);
      });
    });
  };

  const closeIconLightbox = useCallback(() => {
    if (isAnimating) return;
    setIsAnimating(true);
    setIconBackdropOpacity(0);
    if (iconTriggerRef.current) {
      const rect = iconTriggerRef.current.getBoundingClientRect();
      setIconModalStyle({
        position: "fixed",
        top: `${rect.top}px`,
        left: `${rect.left}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
        borderRadius: "0.75rem",
        opacity: 0,
        transition: "all 0.38s cubic-bezier(0.25, 1, 0.5, 1)",
      });
    } else {
      setIconModalStyle((prev) => ({ ...prev, opacity: 0, transition: "all 0.3s ease" }));
    }
    window.setTimeout(() => {
      setActiveIconCategory(null);
      iconTriggerRef.current = null;
      setIsAnimating(false);
    }, 380);
  }, [isAnimating]);
  const [modalStyle, setModalStyle] = useState<React.CSSProperties>({});
  const [backdropOpacity, setBackdropOpacity] = useState(0);
  const activeTriggerRef = useRef<HTMLButtonElement | null>(null);

  const openPassLightbox = (pass: QrPassItem, btnEl: HTMLButtonElement) => {
    activeTriggerRef.current = btnEl;
    const rect = btnEl.getBoundingClientRect();
    setModalStyle({
      position: "fixed",
      top: `${rect.top}px`,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      transform: "scale(1)",
      borderRadius: "1rem",
      opacity: 0.95,
      transition: "none",
    });
    setActivePass(pass);
    setIsAnimating(true);
    setBackdropOpacity(0);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const targetWidth = Math.min(vw * 0.9, 400);
        const targetHeight = Math.min(vh * 0.85, 520);
        const targetLeft = (vw - targetWidth) / 2;
        const targetTop = (vh - targetHeight) / 2;

        setBackdropOpacity(1);
        setModalStyle({
          position: "fixed",
          top: `${targetTop}px`,
          left: `${targetLeft}px`,
          width: `${targetWidth}px`,
          height: `${targetHeight}px`,
          transform: "scale(1)",
          borderRadius: "1.75rem",
          opacity: 1,
          transition: "all 0.5s cubic-bezier(0.16, 1, 0.3, 1)",
        });
        window.setTimeout(() => setIsAnimating(false), 500);
      });
    });
  };

  const closePassLightbox = useCallback(() => {
    if (isAnimating) return;
    setIsAnimating(true);
    setBackdropOpacity(0);

    if (activeTriggerRef.current) {
      const rect = activeTriggerRef.current.getBoundingClientRect();
      setModalStyle({
        position: "fixed",
        top: `${rect.top}px`,
        left: `${rect.left}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
        transform: "scale(1)",
        borderRadius: "1rem",
        opacity: 0,
        transition: "all 0.42s cubic-bezier(0.25, 1, 0.5, 1)",
      });
    } else {
      setModalStyle((prev) => ({
        ...prev,
        opacity: 0,
        transform: "scale(0.8)",
        transition: "all 0.3s ease",
      }));
    }

    window.setTimeout(() => {
      setActivePass(null);
      setIsAnimating(false);
    }, 420);
  }, [isAnimating]);

  useEffect(() => {
    if (!activePass && !activeIconCategory) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (activeIconCategory) closeIconLightbox();
        else closePassLightbox();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activePass, activeIconCategory, closeIconLightbox, closePassLightbox]);

  if (passes.length === 0) return null;

  return (
    <>
      <div className="mx-auto mt-6 max-w-2xl space-y-4">
        {passes.map((pass) => {
          const meta = CATEGORY_META[pass.category];
          const isClaimed = Boolean(pass.claimedAt);

          return (
            <div
              key={pass.category}
              className={`relative overflow-hidden rounded-2xl border transition-all ${
                isClaimed
                  ? "border-white/15 bg-[#121418]/85 opacity-80"
                  : "border-[#c69a2f]/65 bg-gradient-to-r from-[#1c1810] via-[#15171d] to-[#111318] shadow-[0_14px_38px_rgba(0,0,0,0.65),0_0_24px_rgba(198,154,47,0.16)]"
              }`}
            >
              {/* Aksen garis foil emas di tepi kiri */}
              <div
                aria-hidden="true"
                className={`absolute inset-y-0 left-0 w-1.5 ${
                  isClaimed
                    ? "bg-emerald-500/50"
                    : "bg-gradient-to-b from-[#fff2c2] via-[#c69a2f] to-[#735118]"
                }`}
              />

              {/* Takik perforasi atas & bawah di posisi stub (68% di desktop) */}
              <span className="hidden sm:block pointer-events-none absolute -top-3 left-[67%] h-6 w-6 -translate-x-1/2 rounded-full bg-[#0d0f12] border-b border-[#c69a2f]/45 z-20" />
              <span className="hidden sm:block pointer-events-none absolute -bottom-3 left-[67%] h-6 w-6 -translate-x-1/2 rounded-full bg-[#0d0f12] border-t border-[#c69a2f]/45 z-20" />

              <div className="flex flex-col sm:flex-row items-stretch">
                {/* Sisi Kiri Voucher: Info, Icon, & Detail Pemilik */}
                <div className="flex-1 sm:basis-[67%] p-5 sm:p-6 pl-6 sm:pl-7 text-left flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={(e) => openIconLightbox(pass.category, e.currentTarget)}
                          aria-label={`Perbesar ikon ${meta.label}`}
                          title="Ketuk untuk memperbesar ikon"
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#c69a2f]/50 bg-[#c69a2f]/15 shadow-inner transition hover:scale-110 hover:border-[#edd58c] hover:bg-[#c69a2f]/25 active:scale-95 cursor-pointer"
                        >
                          <CategoryIcon category={pass.category} />
                        </button>
                        <div>
                          <span className="block text-[10px] font-bold uppercase tracking-[0.22em] text-[#edd58c]/90">
                            {meta.isVoucher ? "Official E-Voucher" : "VIP Access Pass"}
                          </span>
                          <h3 className="font-cinzel text-lg sm:text-xl font-bold uppercase tracking-wider text-white leading-tight">
                            {meta.isVoucher ? `Voucher ${meta.shortLabel}` : meta.label}
                          </h3>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          isClaimed
                            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                            : "border-[#edd58c]/45 bg-[#edd58c]/10 text-[#edd58c]"
                        }`}
                      >
                        {isClaimed ? meta.doneLabel : "Siap Klaim"}
                      </span>
                    </div>

                    <p className="mt-3 font-serif italic text-xs sm:text-sm text-white/70">
                      {meta.voucherTitle}
                    </p>
                  </div>

                  {/* Pemegang Voucher & Footer */}
                  <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="block text-[9px] uppercase tracking-widest text-white/45">
                        Pemegang Voucher
                      </span>
                      <span className="font-sans text-xs sm:text-sm font-bold text-[#f6ecd4]">
                        {guestName}
                      </span>
                    </div>

                    <span className="text-[10px] font-medium text-white/55 text-right">
                      {isClaimed && pass.claimedAt ? (
                        <>
                          Diproses {formatClaimTime(pass.claimedAt)}
                          {pass.claimedBy ? (
                            <span className="block text-[10px] font-semibold text-emerald-300/90">
                              Oleh: {pass.claimedBy}
                            </span>
                          ) : null}
                        </>
                      ) : (
                        "1x Penukaran • Ketuk QR untuk Zoom"
                      )}
                    </span>
                  </div>
                </div>

                {/* Garis Perforasi Putus-putus */}
                <div className="mx-5 border-t border-dashed border-[#c69a2f]/40 sm:mx-0 sm:my-4 sm:border-t-0 sm:border-l" />

                {/* Sisi Kanan Stub: QR Code */}
                <div className="sm:basis-[33%] flex flex-col items-center justify-center p-4 sm:p-5 bg-black/25">
                  <button
                    type="button"
                    disabled={isClaimed}
                    onClick={(e) => !isClaimed && openPassLightbox(pass, e.currentTarget)}
                    className={`relative rounded-xl bg-white p-2 shadow-lg transition ${
                      isClaimed
                        ? "cursor-not-allowed"
                        : "cursor-pointer hover:scale-[1.04] active:scale-95"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={pass.qrSrc}
                      alt={`QR ${meta.label} ${guestName}`}
                      width={130}
                      height={130}
                      className={`h-[116px] w-[116px] select-none transition ${
                        isClaimed ? "blur-[6px] opacity-35 grayscale" : ""
                      }`}
                    />
                    {isClaimed && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-black/60 p-2 text-center backdrop-blur-[1px]">
                        <span className="rounded-md border border-emerald-400/60 bg-emerald-950/90 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-widest text-emerald-300 shadow">
                          {meta.doneLabel}
                        </span>
                      </div>
                    )}
                  </button>
                  <span className="mt-2 text-[10px] font-semibold uppercase tracking-widest text-[#edd58c]/75">
                    {isClaimed ? "Sudah Diklaim" : "Scan Panitia"}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Zoom QR untuk E-Voucher / Pass dengan animasi pop-in & pop-out */}
      {activePass &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={closePassLightbox}
            style={{
              opacity: backdropOpacity,
              transition: "opacity 0.4s ease",
            }}
            className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-lg"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={modalStyle}
              className="flex flex-col items-center justify-center overflow-hidden rounded-3xl border-2 border-[#c69a2f] bg-[#14161a] p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.9)]"
            >
              <div className="mx-auto mb-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#c69a2f]/40 bg-[#c69a2f]/15">
                <CategoryIcon category={activePass.category} />
              </div>
              <span className="inline-block rounded-full border border-[#c69a2f]/40 bg-[#c69a2f]/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#edd58c]">
                {CATEGORY_META[activePass.category].label}
              </span>
              <h3 className="mt-3 font-cinzel text-xl font-bold text-white">
                {guestName}
              </h3>
              <p className="mt-1 text-xs text-white/60">
                {CATEGORY_META[activePass.category].voucherTitle}
              </p>

              <div className="mx-auto mt-5 w-fit rounded-2xl bg-white p-4 shadow-inner">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activePass.qrSrc}
                  alt={CATEGORY_META[activePass.category].label}
                  width={220}
                  height={220}
                  className="h-[200px] w-[200px]"
                />
              </div>

              <button
                type="button"
                onClick={closePassLightbox}
                className="mt-6 w-full rounded-full bg-gradient-to-r from-[#c69a2f] via-[#edd58c] to-[#917c52] py-2.5 text-xs font-extrabold uppercase tracking-wider text-black cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>,
          document.body,
        )}

      {/* Modal Lightbox Perbesar Ikon Voucher (FLIP zoom-in/out dari posisi ikon) */}
      {activeIconCategory &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={closeIconLightbox}
            style={{
              opacity: iconBackdropOpacity,
              transition: "opacity 0.38s ease",
            }}
            className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={iconModalStyle}
              className="flex flex-col items-center justify-center overflow-hidden border-2 border-[#c69a2f]/80 bg-[#14161a] p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.9)]"
            >
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl border border-[#c69a2f]/55 bg-[#c69a2f]/15 shadow-[0_0_40px_rgba(237,213,140,0.2)]">
                <CategoryIcon category={activeIconCategory} className="h-14 w-14 text-[#edd58c]" />
              </div>
              <span className="mt-3 inline-block rounded-full border border-[#c69a2f]/40 bg-[#c69a2f]/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.22em] text-[#edd58c]">
                {CATEGORY_META[activeIconCategory].isVoucher ? "Official E-Voucher" : "VIP Access Pass"}
              </span>
              <h3 className="mt-2 font-cinzel text-base font-bold text-white">
                {CATEGORY_META[activeIconCategory].label}
              </h3>
              <p className="mt-0.5 text-[11px] text-white/65 font-serif italic line-clamp-2">
                {CATEGORY_META[activeIconCategory].voucherTitle}
              </p>
              <button
                type="button"
                onClick={closeIconLightbox}
                className="mt-4 w-full rounded-full bg-gradient-to-r from-[#c69a2f] via-[#edd58c] to-[#917c52] py-2 text-xs font-extrabold uppercase tracking-wider text-black cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
