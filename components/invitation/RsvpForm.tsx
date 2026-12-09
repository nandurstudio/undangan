"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

type Attendance = "MENUNGGU" | "HADIR" | "TIDAK_HADIR" | "DIWAKILKAN";

type InitialRsvp = {
  attendance: Attendance;
  guestCount: number;
  wish: string | null;
  delegateNik: string | null;
} | null;

interface OptionItem {
  value: Attendance;
  label: string;
  desc: string;
  icon: (className?: string) => React.ReactNode;
}

const attendanceOptions: OptionItem[] = [
  {
    value: "HADIR",
    label: "Akan Hadir",
    desc: "Akan menghadiri acara secara langsung",
    icon: (cls = "h-4 w-4 text-emerald-600") => (
      <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
      </svg>
    ),
  },
  {
    value: "TIDAK_HADIR",
    label: "Tidak Bisa Hadir",
    desc: "Berhalangan hadir di lokasi",
    icon: (cls = "h-4 w-4 text-rose-500") => (
      <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
      </svg>
    ),
  },
  {
    value: "DIWAKILKAN",
    label: "Diwakilkan",
    desc: "Diwakilkan oleh rekan satu instansi",
    icon: (cls = "h-4 w-4 text-amber-600") => (
      <svg className={cls} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
      </svg>
    ),
  },
];

export default function RsvpForm({
  token,
  initial,
  invitedCount,
  allowDelegation = true,
  guestName,
  guestDepartment,
  layout = "inline",
  onSubmitted,
}: {
  token: string;
  initial: InitialRsvp;
  invitedCount: number;
  allowDelegation?: boolean;
  guestName?: string;
  guestDepartment?: string;
  layout?: "inline" | "popup";
  onSubmitted?: () => void;
}) {
  const router = useRouter();
  const visibleOptions = allowDelegation
    ? attendanceOptions
    : attendanceOptions.filter((opt) => opt.value !== "DIWAKILKAN");
  const initialAttendance: Attendance =
    !allowDelegation && initial?.attendance === "DIWAKILKAN"
      ? "HADIR"
      : initial?.attendance && initial.attendance !== "MENUNGGU"
        ? initial.attendance
        : "HADIR";
  const [prevInitial, setPrevInitial] = useState(initial);
  const [attendance, setAttendance] = useState<Attendance>(initialAttendance);
  const [guestCount, setGuestCount] = useState(
    invitedCount <= 1
      ? 1
      : initial?.guestCount && initial.guestCount > 0
        ? Math.min(initial.guestCount, invitedCount)
        : 1,
  );
  const [delegateNik, setDelegateNik] = useState(initial?.delegateNik ?? "");
  const [wish, setWish] = useState(initial?.wish ?? "");
  const [hasCommented, setHasCommented] = useState(
    Boolean(initial?.wish && initial.wish.trim().length > 0),
  );
  const [status, setStatus] = useState<"idle" | "saving" | "ok" | "error">(
    "idle",
  );
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  if (initial !== prevInitial) {
    setPrevInitial(initial);
    const nextAttendance: Attendance =
      !allowDelegation && initial?.attendance === "DIWAKILKAN"
        ? "HADIR"
        : initial?.attendance && initial.attendance !== "MENUNGGU"
          ? initial.attendance
          : "HADIR";
    setAttendance(nextAttendance);
    setGuestCount(
      invitedCount <= 1
        ? 1
        : initial?.guestCount && initial.guestCount > 0
          ? Math.min(initial.guestCount, invitedCount)
          : 1,
    );
    setDelegateNik(initial?.delegateNik ?? "");
    setWish(initial?.wish ?? "");
    setHasCommented(Boolean(initial?.wish && initial.wish.trim().length > 0));
  }

  // Custom Dropdown Open State (Portal-based floating menu agar aman di iOS Safari & tidak mendorong layout)
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [menuRect, setMenuRect] = useState<{ top: number; left: number; width: number } | null>(null);

  const syncMenuRect = useCallback(() => {
    const el = dropdownRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setMenuRect({ top: rect.bottom + 6, left: rect.left, width: rect.width });
  }, []);

  useEffect(() => {
    if (!isDropdownOpen) return;
    syncMenuRect();
    window.addEventListener("scroll", syncMenuRect, { passive: true, capture: true });
    window.addEventListener("resize", syncMenuRect);
    return () => {
      window.removeEventListener("scroll", syncMenuRect, { capture: true });
      window.removeEventListener("resize", syncMenuRect);
    };
  }, [isDropdownOpen, syncMenuRect]);

  // Close dropdown on outside click / tap
  useEffect(() => {
    function handlePointerOutside(event: PointerEvent) {
      const target = event.target as Node;
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(target) &&
        (!menuRef.current || !menuRef.current.contains(target))
      ) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("pointerdown", handlePointerOutside);
    return () => document.removeEventListener("pointerdown", handlePointerOutside);
  }, []);

  const selectedOption = visibleOptions.find((opt) => opt.value === attendance);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (attendance === "MENUNGGU") {
      errs.attendance = "Silakan tentukan konfirmasi kehadiran Anda.";
    }
    if (attendance === "HADIR") {
      if (!guestCount || guestCount < 1) {
        errs.guestCount = "Jumlah tamu minimal 1 orang.";
      } else if (guestCount > invitedCount) {
        errs.guestCount = `Maksimal kehadiran sesuai undangan adalah ${invitedCount} orang.`;
      }
    }
    if (attendance === "DIWAKILKAN") {
      if (!delegateNik.trim()) {
        errs.delegateNik = "NIK Perwakilan wajib diisi.";
      } else if (!/^\d{5,10}$/.test(delegateNik.trim())) {
        errs.delegateNik = "NIK Perwakilan harus berupa 5-10 digit angka.";
      }
    }
    if (!wish.trim()) {
      errs.wish =
        attendance === "TIDAK_HADIR"
          ? "Alasan tidak bisa hadir wajib diisi."
          : attendance === "DIWAKILKAN"
            ? "Alasan diwakilkan wajib diisi."
            : "Komentar / ucapan doa wajib diisi.";
    } else if (wish.trim().length < 3) {
      errs.wish = "Pesan minimal 3 karakter.";
    }

    setClientErrors(errs);
    return Object.keys(errs).length === 0;
  };

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!validate()) {
      return;
    }

    setStatus("saving");

    try {
      const response = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          attendance,
          guestCount,
          wish: wish.trim(),
          delegateNik: delegateNik.trim(),
          ...(guestName ? { guestName } : {}),
          ...(guestDepartment ? { guestDepartment } : {}),
        }),
      });

      const data = (await response.json()) as {
        ok: boolean;
        mode?: "created" | "updated";
        error?: string;
      };

      if (!response.ok || !data.ok) {
        setStatus("error");
        setMessage(data.error ?? "Gagal mengirim konfirmasi.");
        return;
      }

      const wasEditing = hasCommented || data.mode === "updated";
      setHasCommented(true);
      setStatus("ok");
      setMessage(
        wasEditing
          ? "Konfirmasi & komentar Anda berhasil diperbarui!"
          : "Konfirmasi kehadiran berhasil terkirim. Terima kasih atas konfirmasi Anda!",
      );
      router.refresh();
      window.dispatchEvent(
        new CustomEvent("kngreat-rsvp-submitted", {
          detail: {
            guestName: guestName ?? "",
            attendance,
            wish: wish.trim(),
          },
        }),
      );
      onSubmitted?.();
    } catch {
      setStatus("error");
      setMessage("Tidak dapat terhubung ke server. Silakan coba lagi.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col justify-between h-full text-left">
      <div className="flex-1 flex flex-col space-y-4">
        {/* 1. Custom Royal Gold Dropdown (Bukan Native HTML Select, Tanpa Emoji) */}
        <div>
          <label className="mb-1.5 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#917c52]">
            <span>
              Konfirmasi Kehadiran <span className="text-red-500 font-black">*</span>
            </span>
            <span className="text-[10px] text-gray-400 font-normal">Wajib dipilih</span>
          </label>

          <div ref={dropdownRef} className="relative">
            {/* Trigger Button */}
            <button
              type="button"
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={isDropdownOpen}
              className={`w-full flex items-center justify-between rounded-xl border bg-gradient-to-r from-white via-[#fdfbf7] to-[#fbf8f0] px-4 py-3 text-sm font-semibold text-gray-900 shadow-xs outline-none transition-all cursor-pointer ${
                clientErrors.attendance
                  ? "border-rose-400 focus:ring-2 focus:ring-rose-200"
                  : isDropdownOpen
                    ? "border-[#c69a2f] ring-2 ring-[#c69a2f]/20"
                    : "border-[#c69a2f]/40 hover:border-[#c69a2f]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                {selectedOption ? (
                  <>
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#c69a2f]/10">
                      {selectedOption.icon()}
                    </span>
                    <span className="font-semibold text-gray-900">{selectedOption.label}</span>
                  </>
                ) : (
                  <span className="text-gray-400 font-normal italic">
                    -- Pilih Kepastian Kehadiran --
                  </span>
                )}
              </div>

              {/* Gold Chevron Icon */}
              <div
                className={`text-[#c69a2f] transition-transform duration-200 ${
                  isDropdownOpen ? "rotate-180" : ""
                }`}
              >
                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
            </button>

            {/* Custom Floating Dropdown Menu via Portal (mengambang di atas layout & aman di iOS Safari) */}
            {isDropdownOpen &&
              menuRect &&
              typeof document !== "undefined" &&
              createPortal(
                <div
                  ref={menuRef}
                  role="listbox"
                  style={{
                    position: "fixed",
                    top: `${menuRect.top}px`,
                    left: `${menuRect.left}px`,
                    width: `${menuRect.width}px`,
                  }}
                  className="z-[9999] overflow-hidden rounded-2xl border border-[#c69a2f]/45 bg-white shadow-[0_18px_40px_rgba(0,0,0,0.22)]"
                >
                  <div className="p-1.5 space-y-1">
                    {visibleOptions.map((opt) => {
                      const isSelected = attendance === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            setAttendance(opt.value);
                            setIsDropdownOpen(false);
                            if (clientErrors.attendance) {
                              setClientErrors((prev) => ({ ...prev, attendance: "" }));
                            }
                          }}
                          className={`w-full text-left flex items-center justify-between rounded-xl px-3.5 py-2.5 transition-all cursor-pointer ${
                            isSelected
                              ? "bg-gradient-to-r from-[#faf6ed] to-[#f4ebd0] border border-[#c69a2f]/40"
                              : "hover:bg-[#fbf9f4]"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                                isSelected
                                  ? "bg-white shadow-xs border border-[#c69a2f]/30"
                                  : "bg-gray-100"
                              }`}
                            >
                              {opt.icon()}
                            </span>
                            <div>
                              <p className="text-sm font-bold text-gray-900 leading-tight">
                                {opt.label}
                              </p>
                              <p className="text-[11px] text-gray-500 font-serif italic">
                                {opt.desc}
                              </p>
                            </div>
                          </div>

                          {isSelected && (
                            <svg className="h-4 w-4 shrink-0 text-[#c69a2f]" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>,
                document.body,
              )}
          </div>

          {clientErrors.attendance && (
            <p className="mt-1 text-xs font-medium text-rose-600">
              {clientErrors.attendance}
            </p>
          )}
        </div>

        {/* 2. Form Input Hadir (hanya tampil jika kuota > 1 orang) */}
        {attendance === "HADIR" && invitedCount > 1 && (
          <div className="transition-all animate-fade-up">
            <label
              htmlFor="guestCount"
              className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#917c52]"
            >
              Jumlah Tamu Termasuk Anda <span className="text-red-500 font-black">*</span>
            </label>
            <input
              id="guestCount"
              type="number"
              min={1}
              max={invitedCount}
              value={guestCount}
              onChange={(event) => {
                setGuestCount(Number(event.target.value));
                if (clientErrors.guestCount) {
                  setClientErrors((prev) => ({ ...prev, guestCount: "" }));
                }
              }}
              className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm font-semibold text-gray-900 shadow-xs outline-none transition-all cursor-text ${
                clientErrors.guestCount
                  ? "border-rose-400 focus:ring-2 focus:ring-rose-200"
                  : "border-[#c69a2f]/40 hover:border-[#c69a2f] focus:border-[#c69a2f] focus:ring-2 focus:ring-[#c69a2f]/20"
              }`}
            />
            <p className="mt-1 text-xs font-serif italic text-gray-500">
              * Kuota undangan Anda berlaku untuk maksimal <strong>{invitedCount} orang</strong>.
            </p>
            {clientErrors.guestCount && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {clientErrors.guestCount}
              </p>
            )}
          </div>
        )}

        {/* 3. Form Input Diwakilkan */}
        {allowDelegation && attendance === "DIWAKILKAN" && (
          <div className="transition-all animate-fade-up">
            <label
              htmlFor="delegateNik"
              className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#917c52]"
            >
              NIK Perwakilan Pengganti <span className="text-red-500 font-black">*</span>
            </label>
            <input
              id="delegateNik"
              type="text"
              inputMode="numeric"
              maxLength={10}
              value={delegateNik}
              onChange={(event) => {
                setDelegateNik(event.target.value);
                if (clientErrors.delegateNik) {
                  setClientErrors((prev) => ({ ...prev, delegateNik: "" }));
                }
              }}
              className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm font-semibold text-gray-900 shadow-xs outline-none transition-all cursor-text ${
                clientErrors.delegateNik
                  ? "border-rose-400 focus:ring-2 focus:ring-rose-200"
                  : "border-[#c69a2f]/40 hover:border-[#c69a2f] focus:border-[#c69a2f] focus:ring-2 focus:ring-[#c69a2f]/20"
              }`}
              placeholder="Masukkan 5-10 digit NIK"
            />
            {clientErrors.delegateNik && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {clientErrors.delegateNik}
              </p>
            )}
          </div>
        )}

        {/* 4. Form Textarea Komentar / Ucapan */}
        <div className="flex-1 flex flex-col min-h-[110px]">
          <label
            htmlFor="wish"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#917c52]"
          >
            {attendance === "TIDAK_HADIR" ? (
              <>
                Alasan Tidak Bisa Hadir <span className="text-red-500 font-black">*</span>
              </>
            ) : attendance === "DIWAKILKAN" ? (
              <>
                Alasan Diwakilkan <span className="text-red-500 font-black">*</span>
              </>
            ) : (
              <>
                Komentar &amp; Ucapan Doa <span className="text-red-500 font-black">*</span>
              </>
            )}
          </label>
          <textarea
            id="wish"
            value={wish}
            onChange={(event) => {
              setWish(event.target.value);
              if (clientErrors.wish) {
                setClientErrors((prev) => ({ ...prev, wish: "" }));
              }
            }}
            className={`w-full flex-1 resize-none rounded-xl border bg-white px-4 py-2.5 text-sm font-serif italic text-gray-900 shadow-xs outline-none transition-all cursor-text min-h-[90px] ${
              clientErrors.wish
                ? "border-rose-400 focus:ring-2 focus:ring-rose-200"
                : "border-[#c69a2f]/40 hover:border-[#c69a2f] focus:border-[#c69a2f] focus:ring-2 focus:ring-[#c69a2f]/20"
            }`}
            placeholder={
              attendance === "TIDAK_HADIR"
                ? "Mohon berikan alasan berhalangan hadir..."
                : attendance === "DIWAKILKAN"
                  ? "Jelaskan alasan mengapa kehadiran diwakilkan..."
                  : "Tuliskan ucapan selamat atau doa untuk kelancaran acara..."
            }
          />
          {clientErrors.wish && (
            <p className="mt-1 text-xs font-medium text-rose-600">
              {clientErrors.wish}
            </p>
          )}
        </div>
      </div>

      {/* 5. Tombol Submit: Bottom-right untuk popup (tanpa tombol close tambahan), Full width untuk inline */}
      <div className={layout === "popup" ? "pt-4 mt-2 border-t border-[#c69a2f]/20" : "pt-3 mt-auto"}>
        <div className={layout === "popup" ? "flex justify-end" : ""}>
          <button
            type="submit"
            disabled={status === "saving"}
            className={`btn-shimmer group relative overflow-hidden rounded-xl border border-[#b88e28] bg-gradient-to-r from-[#d4af37] via-[#f3e5ab] to-[#aa7c11] text-sm font-extrabold uppercase tracking-wider text-[#1a1405] shadow-[0_6px_20px_rgba(212,175,55,0.3)] transition-all duration-300 hover:scale-[1.01] hover:brightness-105 active:scale-[0.99] cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
              layout === "popup" ? "w-auto px-6 py-2.5" : "w-full px-6 py-3.5"
            }`}
          >
          <span className="relative z-10 flex items-center justify-center gap-2">
            {status === "saving" ? (
              <>
                <svg className="h-4 w-4 animate-spin text-[#1a1405]" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                <span className="tracking-wide">Menyimpan Konfirmasi...</span>
              </>
            ) : (
              <>
                {/* Icon Pengiriman Bersih & Tegas (Paper Airplane Elegan) */}
                <svg
                  className="h-4 w-4 text-[#1a1405] transition-transform duration-300 group-hover:translate-x-1"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
                </svg>
                <span className="tracking-wide">
                  {hasCommented ? "Perbarui Konfirmasi" : "Kirim Konfirmasi"}
                </span>
              </>
            )}
          </span>
        </button>
        </div>

        {message && (
          <div
            role="status"
            className={`mt-2 rounded-xl px-4 py-2.5 text-xs font-serif italic transition-all animate-fade-up ${
              status === "ok"
                ? "border border-emerald-300 bg-emerald-50 text-emerald-800"
                : "border border-rose-300 bg-rose-50 text-rose-800"
            }`}
          >
            {message}
          </div>
        )}
      </div>
    </form>
  );
}
