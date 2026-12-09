"use client";

import { ChevronDown, Pencil } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import OrnamentCard from "@/components/invitation/OrnamentCard";
import RsvpForm from "@/components/invitation/RsvpForm";

type Attendance = "MENUNGGU" | "HADIR" | "TIDAK_HADIR" | "DIWAKILKAN";

type InitialRsvp = {
  attendance: Attendance;
  guestCount: number;
  wish: string | null;
  delegateNik: string | null;
} | null;

export default function RsvpSectionWithPopup({
  token,
  initial,
  invitedCount,
  allowDelegation = true,
  guestName,
  guestDepartment,
}: {
  token: string;
  initial: InitialRsvp;
  invitedCount: number;
  allowDelegation?: boolean;
  guestName?: string;
  guestDepartment?: string;
}) {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const [popupOpen, setPopupOpen] = useState(false);
  const [popupRect, setPopupRect] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [submitted, setSubmitted] = useState(
    Boolean(initial && initial.attendance !== "MENUNGGU"),
  );
  const [accordionOpen, setAccordionOpen] = useState(
    !Boolean(initial && initial.attendance !== "MENUNGGU"),
  );

  const syncPopupRect = useCallback(() => {
    const el = sectionRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 12;

    const width = Math.max(260, Math.min(Math.round(rect.width), vw - pad * 2));
    const left = Math.max(pad, Math.min(Math.round(rect.left), vw - width - pad));

    const modalH = modalRef.current?.offsetHeight ?? 360;
    const maxTop = Math.max(pad, vh - modalH - pad);
    const top = Math.max(pad, Math.min(Math.round(rect.top), maxTop));
    const maxHeight = Math.max(220, vh - top - pad);

    setPopupRect({ top, left, width, maxHeight });
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || dismissed || submitted) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !dismissed && !submitted) {
            syncPopupRect();
            setPopupOpen(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.28 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [dismissed, submitted, syncPopupRect]);

  useEffect(() => {
    if (!popupOpen) return;
    const rafId = window.requestAnimationFrame(syncPopupRect);
    const onSync = () => syncPopupRect();

    window.addEventListener("scroll", onSync, { passive: true });
    window.addEventListener("resize", onSync);

    const ro = new ResizeObserver(onSync);
    if (sectionRef.current) ro.observe(sectionRef.current);
    if (modalRef.current) ro.observe(modalRef.current);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onSync);
      window.removeEventListener("resize", onSync);
      ro.disconnect();
    };
  }, [popupOpen, syncPopupRect]);

  function handleClosePopup() {
    setPopupOpen(false);
    setDismissed(true);
  }

  function handleSubmitted() {
    setSubmitted(true);
    setAccordionOpen(false);
    window.setTimeout(() => {
      setPopupOpen(false);
      setDismissed(true);
    }, 900);
  }

  return (
    <>
      <div ref={sectionRef} className="h-full">
        <OrnamentCard variant="light" className="h-full p-5 sm:p-7 backdrop-blur-md">
          {submitted ? (
            <div className="flex h-full flex-col justify-between gap-4">
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setAccordionOpen((prev) => !prev)}
                  aria-expanded={accordionOpen}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#c69a2f]/45 bg-gradient-to-r from-[#fbf5e3] to-[#fffdf8] px-4 py-3 text-left transition hover:border-[#c69a2f] cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#c69a2f]/15 text-[#917c52]">
                      <Pencil className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-serif text-sm font-bold text-[#1a1405]">
                        Edit / Ubah Konfirmasi
                      </p>
                      <p className="text-[11px] text-[#735118]">
                        Anda sudah mengisi konfirmasi kehadiran. Ketuk untuk mengubah.
                      </p>
                    </div>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#917c52] transition-transform duration-200 ${
                      accordionOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {!accordionOpen && (
                  <div className="rounded-xl border border-[#c69a2f]/25 bg-[#fcfaf3] p-4 text-left space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#917c52]">
                        Status Tercatat
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          initial?.attendance === "TIDAK_HADIR"
                            ? "bg-rose-100 text-rose-700"
                            : initial?.attendance === "DIWAKILKAN"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {initial?.attendance === "TIDAK_HADIR"
                          ? "Tidak Bisa Hadir"
                          : initial?.attendance === "DIWAKILKAN"
                            ? "Diwakilkan"
                            : "Akan Hadir"}
                      </span>
                    </div>
                    {initial?.wish && (
                      <div className="border-t border-[#c69a2f]/15 pt-2">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#917c52]/80">
                          Ucapan / Catatan Anda
                        </p>
                        <p className="mt-1 font-serif text-xs italic leading-relaxed text-[#4a3b1a] line-clamp-4">
                          &ldquo;{initial.wish}&rdquo;
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {accordionOpen && (
                  <div className="pt-1">
                    <RsvpForm
                      token={token}
                      invitedCount={invitedCount}
                      allowDelegation={allowDelegation}
                      guestName={guestName}
                      guestDepartment={guestDepartment}
                      initial={initial}
                      onSubmitted={() => {
                        setSubmitted(true);
                        setAccordionOpen(false);
                      }}
                    />
                  </div>
                )}
              </div>

              {!accordionOpen && (
                <p className="text-center text-[11px] font-serif italic text-[#735118]/75">
                  Terima kasih telah melakukan konfirmasi kehadiran untuk KNGREAT 2026.
                </p>
              )}
            </div>
          ) : (
            <RsvpForm
              token={token}
              invitedCount={invitedCount}
              allowDelegation={allowDelegation}
              guestName={guestName}
              guestDepartment={guestDepartment}
              initial={initial}
              onSubmitted={() => {
                setSubmitted(true);
                setAccordionOpen(false);
              }}
            />
          )}
        </OrnamentCard>
      </div>

      {/* Popup Konfirmasi RSVP otomatis saat di-scroll ke section Reservasi Kehadiran.
          Tidak bisa ditutup dengan klik di luar area popup; gunakan tombol X di pojok kanan atas. */}
      {popupOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rsvp-popup-title"
        >
          <div
            ref={modalRef}
            className="fixed flex flex-col overflow-hidden rounded-2xl border border-[#c69a2f]/60 bg-[#fdf8ed] text-[#1a1405] shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
            style={
              popupRect
                ? {
                    top: `${popupRect.top}px`,
                    left: `${popupRect.left}px`,
                    width: `${popupRect.width}px`,
                    maxHeight: `${popupRect.maxHeight}px`,
                  }
                : {
                    top: "16px",
                    left: "50%",
                    transform: "translateX(-50%)",
                    width: "calc(100vw - 24px)",
                    maxWidth: "32rem",
                    maxHeight: "calc(100dvh - 32px)",
                  }
            }
          >
            {/* Sticky Header dengan tombol X di pojok kanan atas */}
            <div className="flex shrink-0 items-center justify-between border-b border-[#c69a2f]/25 bg-gradient-to-r from-[#f8eed6] to-[#fdf8ed] px-5 py-3.5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#917c52]">
                  Konfirmasi Kehadiran
                </p>
                <h3
                  id="rsvp-popup-title"
                  className="font-serif text-lg font-bold text-[#1a1405]"
                >
                  Reservasi Kehadiran Anda
                </h3>
              </div>
              <button
                type="button"
                onClick={handleClosePopup}
                aria-label="Tutup popup reservasi"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#c69a2f]/35 bg-white/80 text-[#6e5a31] transition hover:bg-[#c69a2f]/15 hover:text-[#1a1405] cursor-pointer"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {/* Scrollable Body (Submit "Kirim Konfirmasi" ada di pojok kanan bawah tanpa tombol close tambahan) */}
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
              <RsvpForm
                token={token}
                invitedCount={invitedCount}
                allowDelegation={allowDelegation}
                guestName={guestName}
                guestDepartment={guestDepartment}
                initial={initial}
                layout="popup"
                onSubmitted={handleSubmitted}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
