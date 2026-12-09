"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface QrLightboxProps {
  qrSrc: string;
  guestName: string;
  department?: string;
  sessionName?: string;
  disabled?: boolean;
  claimedLabel?: string;
}

export default function QrLightbox({
  qrSrc,
  guestName,
  department,
  sessionName,
  disabled = false,
  claimedLabel = "Sudah Check-in",
}: QrLightboxProps) {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [modalStyle, setModalStyle] = useState<React.CSSProperties>({});
  const [backdropOpacity, setBackdropOpacity] = useState(0);

  const handleOpen = () => {
    if (disabled || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();

    // 1. Initial State: persis di atas thumbnail trigger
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
    setIsOpen(true);
    setIsAnimating(true);
    setBackdropOpacity(0);

    // 2. Animate to Center of Viewport (Zoom In Morphing yang Ultra Smooth)
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const targetWidth = Math.min(vw * 0.9, 440);
        const targetHeight = Math.min(vh * 0.85, 580);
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
          transition:
            "all 0.5s cubic-bezier(0.16, 1, 0.3, 1)",
        });

        setTimeout(() => {
          setIsAnimating(false);
        }, 500);
      });
    });
  };

  const handleClose = useCallback(() => {
    if (isAnimating) return;
    setIsAnimating(true);
    setBackdropOpacity(0);

    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      // Animate kembali mengecil persis ke posisi thumbnail aslinya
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

    setTimeout(() => {
      setIsOpen(false);
      setIsAnimating(false);
    }, 420);
  }, [isAnimating]);

  // Close lightbox on Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleClose]);

  return (
    <>
      {/* Trigger: QR Card inside Paper dengan Gold Border & Subtle Glow */}
      <button
        ref={triggerRef}
        type="button"
        onClick={handleOpen}
        className="group relative mt-[2.5cqw] w-fit rounded-2xl p-[3px] transition-all duration-500 hover:scale-105 active:scale-95 focus:outline-none cursor-pointer bg-gradient-to-br from-[#c69a2f] via-[#edd58c] to-[#917c52] shadow-[0_8px_24px_rgba(198,154,47,0.25)] hover:shadow-[0_12px_32px_rgba(0,175,239,0.35)]"
        title="Klik untuk memperbesar QR Code"
        aria-label="Perbesar QR Code"
      >
        <div className="relative rounded-[13px] bg-white p-[2cqw] overflow-hidden">
          {/* Subtle Shimmer Ray */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none" />

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrSrc}
            alt={`QR Code ${guestName}`}
            width={220}
            height={220}
            className={`h-auto w-[clamp(150px,46cqw,220px)] transition-transform duration-300 ${
              disabled ? "blur-[6px] opacity-35 grayscale select-none" : ""
            }`}
          />

          {disabled ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center rounded-[13px] bg-black/55 p-2 text-center">
              <span className="rounded-md border border-emerald-400/60 bg-emerald-950/90 px-3 py-1 font-sans text-[10px] font-extrabold uppercase tracking-widest text-emerald-300 shadow">
                {claimedLabel}
              </span>
            </div>
          ) : (
            /* Hover Hint Badge */
            <div className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 backdrop-blur-[2px] transition-opacity duration-300 group-hover:opacity-100 rounded-[13px]">
              <span className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#181818] to-[#2d2d2d] border border-[#c69a2f]/60 px-3.5 py-1.5 font-sans text-[11px] font-bold tracking-wider uppercase text-[#f6ecd4] shadow-lg">
                <svg
                  className="h-3.5 w-3.5 text-[#edd58c]"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7"
                  />
                </svg>
                Perbesar
              </span>
            </div>
          )}
        </div>
      </button>

      {/* Lightbox Modal: Backdrop pekat anti-glare */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`QR Code ${guestName}`}
          onClick={handleClose}
          className="fixed inset-0 z-[9999] bg-black/92 backdrop-blur-xl"
          style={{
            opacity: backdropOpacity,
            transition: "opacity 0.45s cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        >
          {/* Tombol Tutup X Elegan */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleClose();
            }}
            className="absolute top-5 right-5 z-30 flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white/90 backdrop-blur-md transition hover:bg-white/25 hover:text-white hover:rotate-90 hover:scale-105 active:scale-95 duration-300 focus:outline-none cursor-pointer"
            aria-label="Tutup QR Code"
          >
            <svg
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>

          {/* Kartu Utama QR Code: Morphing dari thumbnail dengan Luxury VIP Gold Frame */}
          <div
            onClick={(e) => e.stopPropagation()}
            style={modalStyle}
            className="z-20 overflow-hidden flex flex-col justify-between p-[2.5px] bg-gradient-to-b from-[#f2d388] via-[#c69a2f] to-[#735118] shadow-[0_20px_70px_rgba(0,0,0,0.8),0_0_50px_rgba(198,154,47,0.35)]"
          >
            {/* Inner Kartu Mewah dengan Dark Slate Texture + Gold Accents */}
            <div className="relative flex h-full w-full flex-col items-center justify-between rounded-[25px] bg-gradient-to-b from-[#1c1f24] via-[#14161a] to-[#0d0e11] p-5 sm:p-7 text-center overflow-hidden">
              {/* Background Luxury Ambient Glow */}
              <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-64 bg-[#00afef]/15 rounded-full blur-3xl" />
              <div className="pointer-events-none absolute -bottom-24 left-1/2 -translate-x-1/2 w-64 h-64 bg-[#c69a2f]/20 rounded-full blur-3xl" />

              {/* Decorative Corner Ornaments */}
              <div className="pointer-events-none absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-[#edd58c]/40" />
              <div className="pointer-events-none absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-[#edd58c]/40" />
              <div className="pointer-events-none absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-[#edd58c]/40" />
              <div className="pointer-events-none absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-[#edd58c]/40" />

              {/* Header Tamu di Modal */}
              <div className="relative z-10 w-full flex flex-col items-center">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#c69a2f]/40 bg-[#c69a2f]/10 backdrop-blur-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#edd58c] animate-pulse" />
                  <span className="font-sans text-[11px] font-bold uppercase tracking-[0.2em] text-[#edd58c]">
                    VIP Access Pass • KNGREAT 2026
                  </span>
                </div>

                <h3 className="mt-3 font-display text-2xl sm:text-3xl italic text-white drop-shadow-[0_2px_10px_rgba(255,255,255,0.2)] break-words max-w-full">
                  {guestName}
                </h3>

                {department && (
                  <p className="mt-1 font-sans text-[11px] sm:text-xs font-semibold uppercase tracking-[0.16em] text-white/75">
                    {department}
                  </p>
                )}

                {sessionName && (
                  <p className="mt-1 font-sans text-xs sm:text-sm font-semibold text-[#edd58c] tracking-wide">
                    {sessionName}
                  </p>
                )}
              </div>

              {/* Bingkai QR Code High-Contrast: White Matte Island dengan Gold Bezel & Clean Edge */}
              <div className="relative z-10 my-auto rounded-2xl p-[3px] bg-gradient-to-br from-[#edd58c] via-[#c69a2f] to-[#593e10] shadow-[0_10px_35px_rgba(0,0,0,0.6)]">
                <div className="rounded-[13px] bg-white p-3.5 sm:p-4 shadow-inner">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrSrc}
                    alt={`QR Code ${guestName}`}
                    width={360}
                    height={360}
                    className="h-auto w-[200px] sm:w-[250px] max-w-full select-none"
                  />
                </div>
              </div>

              {/* Footer Petunjuk & Tombol Tutup */}
              <div className="relative z-10 w-full flex flex-col items-center gap-3">
                <p className="font-sans text-[11px] sm:text-xs text-white/70 font-medium tracking-wide">
                  Tunjukkan layar ini kepada petugas registrasi di lokasi.
                </p>

                <button
                  type="button"
                  onClick={handleClose}
                  className="rounded-full bg-gradient-to-r from-[#c69a2f] via-[#edd58c] to-[#917c52] px-7 py-2 font-sans text-xs sm:text-sm font-bold tracking-wider uppercase text-black shadow-lg transition-all duration-200 hover:brightness-110 hover:scale-105 active:scale-95 cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
