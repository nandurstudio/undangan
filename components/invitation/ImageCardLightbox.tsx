"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";

interface ImageCardLightboxProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  imageClassName?: string;
  hasOrnament?: boolean;
  priority?: boolean;
  enableZoomPan?: boolean;
  downloadFileName?: string;
  modalDetails?: React.ReactNode;
}

export default function ImageCardLightbox({
  src,
  alt,
  width = 800,
  height = 600,
  className = "",
  imageClassName = "",
  hasOrnament = true,
  priority = false,
  enableZoomPan = false,
  downloadFileName,
  modalDetails,
}: ImageCardLightboxProps) {
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [modalStyle, setModalStyle] = useState<React.CSSProperties>({});
  const [backdropOpacity, setBackdropOpacity] = useState(0);

  // Interactive Zoom & Pan State inside Lightbox
  const [zoomScale, setZoomScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef({ x: 0, y: 0 });
  const panOriginRef = useRef({ x: 0, y: 0 });
  const pinchDistRef = useRef<number | null>(null);
  const pinchScaleRef = useRef(1);
  const lastTapRef = useRef(0);

  const clampZoom = (z: number) => Math.min(5, Math.max(1, Number(z.toFixed(2))));

  const resetZoomPan = () => {
    setZoomScale(1);
    setPan({ x: 0, y: 0 });
  };

  const handleOpen = () => {
    if (!triggerRef.current) return;
    resetZoomPan();
    const rect = triggerRef.current.getBoundingClientRect();

    setModalStyle({
      position: "fixed",
      top: `${rect.top}px`,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      transform: "scale(1)",
      borderRadius: "1.25rem",
      opacity: 0.95,
      transition: "none",
    });
    setIsOpen(true);
    setIsAnimating(true);
    setBackdropOpacity(0);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const targetWidth = Math.min(vw * 0.94, enableZoomPan ? 1040 : 720);
        const targetHeight = Math.min(vh * 0.9, 860);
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
      setModalStyle({
        position: "fixed",
        top: `${rect.top}px`,
        left: `${rect.left}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
        transform: "scale(1)",
        borderRadius: "1.25rem",
        opacity: 0,
        transition: "all 0.42s cubic-bezier(0.25, 1, 0.5, 1)",
      });
    }

    setTimeout(() => {
      setIsOpen(false);
      setIsAnimating(false);
    }, 420);
  }, [isAnimating]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleClose]);

  return (
    <>
      {/* Interactive Trigger Card with Gold Ornament Frame */}
      <div
        ref={triggerRef}
        onClick={handleOpen}
        className={`group relative cursor-pointer select-none transition-all duration-300 hover:scale-[1.015] active:scale-[0.985] ${className}`}
        role="button"
        tabIndex={0}
        aria-label={`Perbesar ${alt}`}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleOpen();
          }
        }}
      >
        <div
          className={`relative overflow-hidden ${
            hasOrnament
              ? "rounded-3xl p-[3px] bg-gradient-to-b from-[#f2d388] via-[#c69a2f] to-[#735118] shadow-[0_12px_36px_rgba(0,0,0,0.6),0_0_24px_rgba(198,154,47,0.2)]"
              : ""
          }`}
        >
          <div
            className={`relative overflow-hidden ${
              hasOrnament ? "rounded-[21px] bg-[#14161a]" : "bg-transparent"
            }`}
          >
            {/* Shimmer sweep on hover */}
            <div className="absolute inset-0 z-10 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none" />

            {/* Corner Ornaments */}
            {hasOrnament && (
              <>
                <div className="pointer-events-none absolute top-2.5 left-2.5 z-10 w-4 h-4 border-t-2 border-l-2 border-[#edd58c]" />
                <div className="pointer-events-none absolute top-2.5 right-2.5 z-10 w-4 h-4 border-t-2 border-r-2 border-[#edd58c]" />
                <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 w-4 h-4 border-b-2 border-l-2 border-[#edd58c]" />
                <div className="pointer-events-none absolute bottom-2.5 right-2.5 z-10 w-4 h-4 border-b-2 border-r-2 border-[#edd58c]" />
              </>
            )}

            {/* Main Image */}
            <Image
              src={src}
              alt={alt}
              width={width}
              height={height}
              priority={priority}
              className={`h-auto w-full transition-transform duration-500 group-hover:scale-[1.02] ${imageClassName}`}
            />

            {/* Hover overlay hint */}
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/40 opacity-0 backdrop-blur-[2px] transition-opacity duration-300 group-hover:opacity-100">
              <span className="flex items-center gap-1.5 rounded-full border border-[#c69a2f] bg-black/85 px-4 py-2 font-sans text-xs font-bold uppercase tracking-wider text-[#edd58c] shadow-xl">
                <svg
                  className="h-4 w-4 text-[#edd58c]"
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
                Perbesar Gambar
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox Zoom In/Out Modal (rendered in document.body portal so fixed centering is always relative to viewport) */}
      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={alt}
            onClick={handleClose}
            className="fixed inset-0 z-[9999] bg-black/92 backdrop-blur-xl"
            style={{
              opacity: backdropOpacity,
              transition: "opacity 0.45s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          >
            {/* Tombol Tutup X */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleClose();
              }}
              className="absolute top-5 right-5 z-30 flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white/90 backdrop-blur-md transition hover:bg-white/25 hover:text-white hover:rotate-90 hover:scale-105 active:scale-95 duration-300 focus:outline-none cursor-pointer"
              aria-label="Tutup"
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

            {/* Morphing Zoomed Container */}
            <div
              onClick={(e) => e.stopPropagation()}
              style={modalStyle}
              className="z-20 overflow-hidden flex flex-col justify-between p-[3px] bg-gradient-to-b from-[#f2d388] via-[#c69a2f] to-[#735118] shadow-[0_25px_80px_rgba(0,0,0,0.85),0_0_50px_rgba(198,154,47,0.4)]"
            >
              <div className="relative flex h-full w-full flex-col items-center justify-between rounded-[25px] bg-[#14161a] p-4 sm:p-6 overflow-hidden text-center">
                {/* Corner Ornaments in Lightbox */}
                <div className="pointer-events-none absolute top-3 left-3 w-5 h-5 border-t-2 border-l-2 border-[#edd58c]" />
                <div className="pointer-events-none absolute top-3 right-3 w-5 h-5 border-t-2 border-r-2 border-[#edd58c]" />
                <div className="pointer-events-none absolute bottom-3 left-3 w-5 h-5 border-b-2 border-l-2 border-[#edd58c]" />
                <div className="pointer-events-none absolute bottom-3 right-3 w-5 h-5 border-b-2 border-r-2 border-[#edd58c]" />

                <div className="relative z-10 w-full mb-3 px-6 flex items-center justify-center gap-2.5">
                  <span className="h-1.5 w-1.5 shrink-0 rotate-45 bg-[#edd58c] shadow-[0_0_8px_#edd58c]" />
                  <h3 className="font-cinzel text-sm sm:text-lg md:text-xl font-bold uppercase tracking-[0.12em] leading-snug text-[#edd58c] drop-shadow-[0_2px_10px_rgba(198,154,47,0.35)]">
                    {alt}
                  </h3>
                  <span className="h-1.5 w-1.5 shrink-0 rotate-45 bg-[#edd58c] shadow-[0_0_8px_#edd58c]" />
                </div>

                {/* Scrollable / Zoomed Image Display */}
                <div
                  onWheel={(e) => {
                    if (!enableZoomPan) return;
                    e.preventDefault();
                    const next = clampZoom(zoomScale + (e.deltaY < 0 ? 0.35 : -0.35));
                    setZoomScale(next);
                    if (next === 1) setPan({ x: 0, y: 0 });
                  }}
                  onDoubleClick={() => {
                    if (!enableZoomPan) return;
                    if (zoomScale > 1) {
                      resetZoomPan();
                    } else {
                      setZoomScale(2.5);
                    }
                  }}
                  onMouseDown={(e) => {
                    if (!enableZoomPan || zoomScale <= 1) return;
                    e.preventDefault();
                    setIsPanning(true);
                    panStartRef.current = { x: e.clientX, y: e.clientY };
                    panOriginRef.current = { ...pan };
                  }}
                  onMouseMove={(e) => {
                    if (!isPanning) return;
                    setPan({
                      x: panOriginRef.current.x + (e.clientX - panStartRef.current.x),
                      y: panOriginRef.current.y + (e.clientY - panStartRef.current.y),
                    });
                  }}
                  onMouseUp={() => setIsPanning(false)}
                  onMouseLeave={() => setIsPanning(false)}
                  onTouchStart={(e) => {
                    if (!enableZoomPan) return;
                    if (e.touches.length === 2) {
                      const dx = e.touches[0].clientX - e.touches[1].clientX;
                      const dy = e.touches[0].clientY - e.touches[1].clientY;
                      pinchDistRef.current = Math.hypot(dx, dy);
                      pinchScaleRef.current = zoomScale;
                      setIsPanning(false);
                    } else if (e.touches.length === 1) {
                      const now = Date.now();
                      if (now - lastTapRef.current < 280) {
                        if (zoomScale > 1) resetZoomPan();
                        else setZoomScale(2.5);
                        lastTapRef.current = 0;
                        return;
                      }
                      lastTapRef.current = now;
                      if (zoomScale > 1) {
                        setIsPanning(true);
                        panStartRef.current = {
                          x: e.touches[0].clientX,
                          y: e.touches[0].clientY,
                        };
                        panOriginRef.current = { ...pan };
                      }
                    }
                  }}
                  onTouchMove={(e) => {
                    if (!enableZoomPan) return;
                    if (e.touches.length === 2 && pinchDistRef.current) {
                      e.preventDefault();
                      const dx = e.touches[0].clientX - e.touches[1].clientX;
                      const dy = e.touches[0].clientY - e.touches[1].clientY;
                      const dist = Math.hypot(dx, dy);
                      const next = clampZoom(
                        pinchScaleRef.current * (dist / pinchDistRef.current),
                      );
                      setZoomScale(next);
                      if (next === 1) setPan({ x: 0, y: 0 });
                    } else if (e.touches.length === 1 && isPanning && zoomScale > 1) {
                      e.preventDefault();
                      setPan({
                        x:
                          panOriginRef.current.x +
                          (e.touches[0].clientX - panStartRef.current.x),
                        y:
                          panOriginRef.current.y +
                          (e.touches[0].clientY - panStartRef.current.y),
                      });
                    }
                  }}
                  onTouchEnd={(e) => {
                    if (e.touches.length < 2) pinchDistRef.current = null;
                    if (e.touches.length === 0) setIsPanning(false);
                  }}
                  style={enableZoomPan ? { touchAction: "none" } : undefined}
                  className={`relative z-10 flex items-center justify-center w-full overflow-hidden rounded-xl p-1 ${
                    modalDetails ? "h-28 sm:h-36 shrink-0" : "my-auto h-[calc(100%-92px)]"
                  } ${
                    enableZoomPan
                      ? zoomScale > 1
                        ? isPanning
                          ? "cursor-grabbing"
                          : "cursor-grab"
                        : "cursor-zoom-in"
                      : "overflow-auto"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={alt}
                    draggable={false}
                    style={
                      enableZoomPan
                        ? {
                            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoomScale})`,
                            transition: isPanning
                              ? "none"
                              : "transform 0.16s ease-out",
                          }
                        : undefined
                    }
                    className="max-h-full max-w-full object-contain select-none rounded-lg shadow-md will-change-transform"
                  />
                </div>

                {modalDetails && (
                  <div className="relative z-10 mt-3 w-full max-w-lg flex-1 overflow-y-auto rounded-2xl border border-[#c69a2f]/30 bg-black/50 p-4 text-left">
                    {modalDetails}
                  </div>
                )}

                <div className="relative z-10 mt-3 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                  {enableZoomPan && (
                    <div className="flex items-center gap-1 rounded-full border border-[#c69a2f]/40 bg-black/70 px-2 py-1 text-xs text-[#edd58c]">
                      <button
                        type="button"
                        onClick={() => {
                          const next = clampZoom(zoomScale - 0.5);
                          setZoomScale(next);
                          if (next === 1) setPan({ x: 0, y: 0 });
                        }}
                        disabled={zoomScale <= 1}
                        className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#c69a2f]/25 disabled:opacity-35 cursor-pointer"
                        aria-label="Perkecil"
                      >
                        &minus;
                      </button>
                      <button
                        type="button"
                        onClick={resetZoomPan}
                        className="px-2 font-sans text-[11px] font-semibold tracking-wider hover:text-white cursor-pointer"
                        title="Reset zoom"
                      >
                        {Math.round(zoomScale * 100)}%
                      </button>
                      <button
                        type="button"
                        onClick={() => setZoomScale((z) => clampZoom(z + 0.5))}
                        disabled={zoomScale >= 5}
                        className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#c69a2f]/25 disabled:opacity-35 cursor-pointer"
                        aria-label="Perbesar"
                      >
                        +
                      </button>
                    </div>
                  )}

                  {downloadFileName && (
                    <a
                      href={src}
                      download={downloadFileName}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#c69a2f]/70 bg-[#c69a2f]/20 px-4 py-2 font-sans text-xs sm:text-sm font-bold tracking-wider uppercase text-[#edd58c] shadow-lg transition hover:bg-[#c69a2f]/35 hover:text-white cursor-pointer"
                    >
                      <svg
                        className="h-4 w-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V3"
                        />
                      </svg>
                      Unduh
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={handleClose}
                    className="rounded-full bg-gradient-to-r from-[#c69a2f] via-[#edd58c] to-[#917c52] px-6 py-2 font-sans text-xs sm:text-sm font-bold tracking-wider uppercase text-black shadow-lg transition hover:brightness-110 hover:scale-105 active:scale-95 cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

