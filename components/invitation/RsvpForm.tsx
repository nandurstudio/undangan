"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Attendance = "MENUNGGU" | "HADIR" | "TIDAK_HADIR" | "DIWAKILKAN";

type InitialRsvp = {
  attendance: Attendance;
  guestCount: number;
  wish: string | null;
  delegateNik: string | null;
} | null;

export default function RsvpForm({
  token,
  initial,
  invitedCount,
}: {
  token: string;
  initial: InitialRsvp;
  invitedCount: number;
}) {
  const router = useRouter();
  const [attendance, setAttendance] = useState<Attendance>(
    initial?.attendance ?? "MENUNGGU",
  );
  const [guestCount, setGuestCount] = useState(
    initial?.guestCount && initial.guestCount > 0 ? initial.guestCount : 1,
  );
  const [delegateNik, setDelegateNik] = useState(initial?.delegateNik ?? "");
  const [wish, setWish] = useState(initial?.wish ?? "");
  const [status, setStatus] = useState<"idle" | "saving" | "ok" | "error">(
    "idle",
  );
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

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
        }),
      });

      const data = (await response.json()) as {
        ok: boolean;
        error?: string;
      };

      if (!response.ok || !data.ok) {
        setStatus("error");
        setMessage(data.error ?? "Gagal mengirim konfirmasi.");
        return;
      }

      setStatus("ok");
      setMessage("Konfirmasi kehadiran berhasil terkirim. Terima kasih atas konfirmasi Anda!");
      router.refresh();
    } catch {
      setStatus("error");
      setMessage("Tidak dapat terhubung ke server. Silakan coba lagi.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-left">
      {/* 1. Dropdown Konfirmasi Kehadiran Bergaya Mewah */}
      <div>
        <label
          htmlFor="attendance"
          className="mb-1.5 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#917c52]"
        >
          <span>Konfirmasi Kehadiran *</span>
          <span className="text-[10px] text-gray-400 font-normal">Wajib dipilih</span>
        </label>

        <div className="relative">
          <select
            id="attendance"
            value={attendance}
            onChange={(event) => {
              setAttendance(event.target.value as Attendance);
              if (clientErrors.attendance) {
                setClientErrors((prev) => ({ ...prev, attendance: "" }));
              }
            }}
            className={`w-full appearance-none rounded-xl border bg-gradient-to-r from-white via-[#fdfbf7] to-[#fbf8f0] px-4 py-3.5 pr-10 text-sm font-semibold text-gray-900 shadow-xs outline-none transition-all cursor-pointer ${
              clientErrors.attendance
                ? "border-rose-400 focus:ring-2 focus:ring-rose-200"
                : "border-[#c69a2f]/40 hover:border-[#c69a2f] focus:border-[#c69a2f] focus:ring-2 focus:ring-[#c69a2f]/20"
            }`}
          >
            <option value="MENUNGGU" disabled className="text-gray-400">
              -- Pilih Kepastian Kehadiran --
            </option>
            <option value="HADIR" className="font-semibold text-emerald-800">
              ✨ Akan Hadir
            </option>
            <option value="TIDAK_HADIR" className="font-semibold text-rose-700">
              ❌ Tidak Bisa Hadir
            </option>
            <option value="DIWAKILKAN" className="font-semibold text-amber-800">
              👥 Diwakilkan
            </option>
          </select>

          {/* Custom Royal Gold Chevron Icon */}
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-[#c69a2f]">
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </div>
        </div>
        {clientErrors.attendance && (
          <p className="mt-1 text-xs font-medium text-rose-600">
            {clientErrors.attendance}
          </p>
        )}
      </div>

      {/* 2. Form Input Hadir */}
      {attendance === "HADIR" && (
        <div className="transition-all animate-fade-up">
          <label
            htmlFor="guestCount"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#917c52]"
          >
            Jumlah Tamu Termasuk Anda *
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
            className={`w-full rounded-xl border bg-white px-4 py-3 text-sm font-semibold text-gray-900 shadow-xs outline-none transition-all cursor-text ${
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
      {attendance === "DIWAKILKAN" && (
        <div className="transition-all animate-fade-up">
          <label
            htmlFor="delegateNik"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#917c52]"
          >
            NIK Perwakilan Pengganti (Bukan NIK Anda) *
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
            className={`w-full rounded-xl border bg-white px-4 py-3 text-sm font-semibold text-gray-900 shadow-xs outline-none transition-all cursor-text ${
              clientErrors.delegateNik
                ? "border-rose-400 focus:ring-2 focus:ring-rose-200"
                : "border-[#c69a2f]/40 hover:border-[#c69a2f] focus:border-[#c69a2f] focus:ring-2 focus:ring-[#c69a2f]/20"
            }`}
            placeholder="Contoh: 123456"
          />
          {clientErrors.delegateNik && (
            <p className="mt-1 text-xs font-medium text-rose-600">
              {clientErrors.delegateNik}
            </p>
          )}
        </div>
      )}

      {/* 4. Form Textarea Komentar / Ucapan */}
      <div>
        <label
          htmlFor="wish"
          className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#917c52]"
        >
          {attendance === "TIDAK_HADIR"
            ? "Alasan Tidak Bisa Hadir *"
            : attendance === "DIWAKILKAN"
              ? "Alasan Diwakilkan *"
              : "Komentar & Ucapan Doa *"}
        </label>
        <textarea
          id="wish"
          rows={3}
          value={wish}
          onChange={(event) => {
            setWish(event.target.value);
            if (clientErrors.wish) {
              setClientErrors((prev) => ({ ...prev, wish: "" }));
            }
          }}
          className={`w-full resize-y rounded-xl border bg-white px-4 py-3 text-sm font-serif italic text-gray-900 shadow-xs outline-none transition-all cursor-text ${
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

      {/* 5. Tombol Submit Mewah dengan Gold Gradient, Shimmer Sweep & Icon */}
      <button
        type="submit"
        disabled={status === "saving"}
        className="group relative w-full overflow-hidden rounded-xl border border-[#c69a2f] bg-gradient-to-r from-[#c69a2f] via-[#edd58c] to-[#917c52] px-6 py-3.5 text-sm font-bold uppercase tracking-wider text-black shadow-[0_6px_20px_rgba(198,154,47,0.35)] transition-all duration-300 hover:scale-[1.015] hover:brightness-110 active:scale-[0.985] cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
      >
        {/* Shimmer sweep animation across button */}
        <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/70 to-transparent transition-transform duration-1000 group-hover:translate-x-full group-hover:ease-in-out pointer-events-none" />

        <span className="relative z-10 flex items-center justify-center gap-2">
          {status === "saving" ? (
            <>
              <svg className="h-4 w-4 animate-spin text-black" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              <span>Menyimpan Konfirmasi...</span>
            </>
          ) : (
            <>
              {/* Send / Checkmark Icon */}
              <svg className="h-4 w-4 text-black group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
              <span>Kirim Konfirmasi Kehadiran</span>
            </>
          )}
        </span>
      </button>

      {/* Notifikasi Status */}
      {message && (
        <div
          role="status"
          className={`rounded-xl px-4 py-3 text-sm font-serif italic transition-all animate-fade-up ${
            status === "ok"
              ? "border border-emerald-300 bg-emerald-50 text-emerald-800"
              : "border border-rose-300 bg-rose-50 text-rose-800"
          }`}
        >
          {message}
        </div>
      )}
    </form>
  );
}
