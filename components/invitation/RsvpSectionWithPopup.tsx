"use client";

import { useEffect, useRef, useState } from "react";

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
  const [popupOpen, setPopupOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [submitted, setSubmitted] = useState(
    Boolean(initial && initial.attendance !== "MENUNGGU"),
  );

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || dismissed || submitted) return;

    const storageKey = `kngreat_rsvp_popup_seen_${token}`;
    try {
      if (window.localStorage.getItem(storageKey) === "1") {
        return;
      }
    } catch {
      // Ignore storage restrictions
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !dismissed && !submitted) {
            try {
              window.localStorage.setItem(storageKey, "1");
            } catch {
              // Ignore
            }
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
  }, [token, dismissed, submitted]);

  function handleClosePopup() {
    setPopupOpen(false);
    setDismissed(true);
  }

  function handleSubmitted() {
    setSubmitted(true);
    window.setTimeout(() => {
      setPopupOpen(false);
      setDismissed(true);
    }, 1100);
  }

  return (
    <>
      <div ref={sectionRef} className="h-full">
        <OrnamentCard variant="light" className="h-full p-5 sm:p-7 backdrop-blur-md">
          <RsvpForm
            token={token}
            invitedCount={invitedCount}
            allowDelegation={allowDelegation}
            guestName={guestName}
            guestDepartment={guestDepartment}
            initial={initial}
            onSubmitted={() => setSubmitted(true)}
          />
        </OrnamentCard>
      </div>

      {/* Popup Konfirmasi RSVP otomatis saat di-scroll ke section Reservasi Kehadiran.
          Tidak bisa ditutup dengan klik di luar area popup; gunakan tombol X di pojok kanan atas. */}
      {popupOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-5 pb-5 sm:pt-10 sm:pb-10 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rsvp-popup-title"
        >
          <div className="relative flex max-h-[calc(100dvh-2.5rem)] sm:max-h-[calc(100dvh-5rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#c69a2f]/60 bg-[#fdf8ed] text-[#1a1405] shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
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
