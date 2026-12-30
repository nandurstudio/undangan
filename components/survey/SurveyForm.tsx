"use client";

import { Building2, CheckCircle2, Lock, Send, Sparkles, User } from "lucide-react";
import { useState } from "react";

import { DarkSelect } from "@/components/ui/DarkDropdown";

export type InitialSurvey = {
  venueRating: number;
  programRating: number;
  cateringRating: number;
  gimmickRating: number;
  overallRating: number;
  impression: string | null;
  improvement: string | null;
} | null;

const OTHER_DEPT_VALUE = "__OTHER__";
const MIN_TEXT_LEN = 20;

const RATING_SCALE = [
  {
    value: 1,
    short: "STP",
    label: "Sangat Tidak Puas",
    color: "text-rose-400",
    activeCls:
      "border-rose-400/85 bg-rose-500/20 text-rose-300 shadow-[0_0_16px_rgba(244,63,94,0.3)]",
    badgeCls: "border-rose-400/45 bg-rose-500/15 text-rose-300",
  },
  {
    value: 2,
    short: "TP",
    label: "Tidak Puas",
    color: "text-orange-400",
    activeCls:
      "border-orange-400/85 bg-orange-500/20 text-orange-300 shadow-[0_0_16px_rgba(249,115,22,0.3)]",
    badgeCls: "border-orange-400/45 bg-orange-500/15 text-orange-300",
  },
  {
    value: 3,
    short: "CP",
    label: "Cukup Puas / Netral",
    color: "text-slate-100",
    activeCls:
      "border-white/80 bg-white/15 text-white shadow-[0_0_16px_rgba(255,255,255,0.22)]",
    badgeCls: "border-white/40 bg-white/10 text-white",
  },
  {
    value: 4,
    short: "P",
    label: "Puas",
    color: "text-emerald-400",
    activeCls:
      "border-emerald-400/85 bg-emerald-500/20 text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.3)]",
    badgeCls: "border-emerald-400/45 bg-emerald-500/15 text-emerald-300",
  },
  {
    value: 5,
    short: "SP",
    label: "Sangat Puas",
    color: "text-[#edd58c]",
    activeCls:
      "border-[#edd58c] bg-gradient-to-b from-[#c69a2f]/40 to-[#917c52]/30 text-[#fff6d6] animate-[spGlow_1.8s_ease-in-out_infinite]",
    badgeCls:
      "border-[#edd58c]/70 bg-[#c69a2f]/25 text-[#edd58c] shadow-[0_0_14px_rgba(237,213,140,0.45)]",
  },
] as const;

function MoodFaceIcon({
  value,
  className = "h-6 w-6",
}: {
  value: number;
  className?: string;
}) {
  if (value === 1) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <circle cx="12" cy="12" r="9.5" />
        <path d="M8 9.5l2 1M16 9.5l-2 1" />
        <circle cx="9" cy="11" r="0.6" fill="currentColor" />
        <circle cx="15" cy="11" r="0.6" fill="currentColor" />
        <path d="M8.5 16.5c1-1.6 2.2-2.2 3.5-2.2s2.5.6 3.5 2.2" />
      </svg>
    );
  }
  if (value === 2) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <circle cx="12" cy="12" r="9.5" />
        <circle cx="9" cy="10" r="0.8" fill="currentColor" />
        <circle cx="15" cy="10" r="0.8" fill="currentColor" />
        <path d="M9 16c.8-1 1.8-1.5 3-1.5s2.2.5 3 1.5" />
      </svg>
    );
  }
  if (value === 3) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <circle cx="12" cy="12" r="9.5" />
        <circle cx="9" cy="10" r="0.8" fill="currentColor" />
        <circle cx="15" cy="10" r="0.8" fill="currentColor" />
        <path d="M9 15h6" />
      </svg>
    );
  }
  if (value === 4) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <circle cx="12" cy="12" r="9.5" />
        <circle cx="9" cy="10" r="0.8" fill="currentColor" />
        <circle cx="15" cy="10" r="0.8" fill="currentColor" />
        <path d="M8.5 14.2c1 1.3 2.1 2 3.5 2s2.5-.7 3.5-2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M8 10.2c.4-.7 1.2-.7 1.6 0M14.4 10.2c.4-.7 1.2-.7 1.6 0" />
      <path d="M8 13.8c1 2 2.3 3 4 3s3-1 4-3H8z" />
    </svg>
  );
}

const RATING_QUESTIONS = [
  { key: "venueRating", number: 1, label: "Kepuasan terkait venue acara" },
  { key: "programRating", number: 2, label: "Kepuasan terkait rangkaian acara" },
  { key: "cateringRating", number: 3, label: "Kepuasan terkait konsumsi" },
  { key: "gimmickRating", number: 4, label: "Kepuasan terkait gimmick" },
  {
    key: "overallRating",
    number: 5,
    label: "Kepuasan secara keseluruhan acara KN GREAT 2026",
  },
] as const;

type RatingKey = (typeof RATING_QUESTIONS)[number]["key"];

export default function SurveyForm({
  mode = "token",
  token = "",
  guestName = "",
  departments = [],
  initial = null,
}: {
  mode?: "public" | "token";
  token?: string;
  guestName?: string;
  departments?: string[];
  initial?: InitialSurvey;
}) {
  const isPublic = mode === "public";
  const [respondentName, setRespondentName] = useState("");
  const [selectedDept, setSelectedDept] = useState("");
  const [customDept, setCustomDept] = useState("");

  const [ratings, setRatings] = useState<Record<RatingKey, number>>({
    venueRating: initial?.venueRating ?? 0,
    programRating: initial?.programRating ?? 0,
    cateringRating: initial?.cateringRating ?? 0,
    gimmickRating: initial?.gimmickRating ?? 0,
    overallRating: initial?.overallRating ?? 0,
  });
  const [impression, setImpression] = useState(initial?.impression ?? "");
  const [improvement, setImprovement] = useState(initial?.improvement ?? "");
  const [submitted, setSubmitted] = useState(Boolean(initial));
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const deptOptions = [
    ...departments.map((d) => ({ value: d, label: d })),
    {
      value: OTHER_DEPT_VALUE,
      label: "Lainnya (Input Manual)",
      sublabel: "Ketik nama departemen Anda secara manual",
    },
  ];

  const resolvedDepartment =
    selectedDept === OTHER_DEPT_VALUE ? customDept.trim() : selectedDept.trim();

  function setRating(key: RatingKey, val: number) {
    setRatings((prev) => ({ ...prev, [key]: val }));
    if (errorMsg) setErrorMsg("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitted) return;
    setErrorMsg("");
    setSuccessMsg("");

    if (isPublic) {
      if (respondentName.trim().length < 2) {
        setErrorMsg("Mohon isi Nama Lengkap Anda terlebih dahulu.");
        return;
      }
      if (!selectedDept) {
        setErrorMsg("Mohon pilih Department Anda terlebih dahulu.");
        return;
      }
      if (selectedDept === OTHER_DEPT_VALUE && customDept.trim().length < 2) {
        setErrorMsg("Mohon ketik nama Department Anda pada kolom input manual.");
        return;
      }
    }

    for (const q of RATING_QUESTIONS) {
      if (ratings[q.key] < 1 || ratings[q.key] > 5) {
        setErrorMsg(`Mohon pilih penilaian untuk pertanyaan #${q.number}: ${q.label}.`);
        return;
      }
    }
    if (impression.trim().length < MIN_TEXT_LEN) {
      setErrorMsg(
        `Mohon isi kesan terkait KN GREAT 2026 minimal ${MIN_TEXT_LEN} karakter (saat ini ${impression.trim().length}).`,
      );
      return;
    }
    if (improvement.trim().length < MIN_TEXT_LEN) {
      setErrorMsg(
        `Mohon isi saran perbaikan minimal ${MIN_TEXT_LEN} karakter (saat ini ${improvement.trim().length}).`,
      );
      return;
    }

    setSaving(true);
    try {
      const payload = isPublic
        ? {
            mode: "public",
            respondentName: respondentName.trim(),
            respondentDepartment: resolvedDepartment,
            ...ratings,
            impression: impression.trim(),
            improvement: improvement.trim(),
          }
        : {
            mode: "token",
            token,
            ...ratings,
            impression: impression.trim(),
            improvement: improvement.trim(),
          };

      const res = await fetch("/api/survey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error ?? "Gagal mengirim survey.");
        return;
      }
      setSubmitted(true);
      setSuccessMsg(
        data.preview
          ? "Simulasi survey berhasil divalidasi (mode preview tidak menyimpan ke database)."
          : "Terima kasih! Penilaian dan masukan Anda sudah tercatat secara aman dan bersifat final.",
      );
    } catch {
      setErrorMsg("Tidak dapat terhubung ke server. Silakan coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  const displayRespondent = isPublic ? respondentName.trim() : guestName;

  if (submitted) {
    return (
      <div className="space-y-5 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-emerald-400/50 bg-emerald-500/15 text-emerald-300 shadow-[0_0_24px_rgba(16,185,129,0.25)]">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <div>
          <p className="font-cinzel text-lg font-bold uppercase tracking-wider text-[#edd58c]">
            Survey Telah Diterima
          </p>
          <p className="mt-1.5 text-xs sm:text-sm text-[#e5dcc5]/90 leading-relaxed">
            {successMsg ||
              `Terima kasih${displayRespondent ? `, ${displayRespondent}` : ""}. Penilaian dan masukan Anda untuk KN GREAT 2026 sudah tercatat.`}
          </p>
          {isPublic && resolvedDepartment && (
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-white/55">
              {displayRespondent} &bull; {resolvedDepartment}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-[#c69a2f]/30 bg-black/40 p-4 text-left space-y-2.5">
          {RATING_QUESTIONS.map((q) => {
            const val = ratings[q.key];
            const scale = RATING_SCALE.find((s) => s.value === val);
            return (
              <div
                key={q.key}
                className="flex items-center justify-between gap-2 border-b border-white/10 pb-2 last:border-b-0 last:pb-0 text-xs"
              >
                <span className="text-white/80">
                  {q.number}. {q.label}
                </span>
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold ${scale?.badgeCls ?? "border-[#c69a2f]/40 bg-[#c69a2f]/15 text-[#edd58c]"}`}
                >
                  <MoodFaceIcon value={val} className="h-3.5 w-3.5" />
                  <span>{scale?.short ?? ""}</span>
                </span>
              </div>
            );
          })}
          {impression.trim() && (
            <div className="pt-2 text-xs">
              <p className="text-[10px] uppercase tracking-wider text-[#c69a2f]">
                6. Kesan KN GREAT 2026
              </p>
              <p className="mt-0.5 italic text-white/85">&ldquo;{impression}&rdquo;</p>
            </div>
          )}
          {improvement.trim() && (
            <div className="pt-1 text-xs">
              <p className="text-[10px] uppercase tracking-wider text-[#c69a2f]">
                7. Saran Perbaikan
              </p>
              <p className="mt-0.5 italic text-white/85">&ldquo;{improvement}&rdquo;</p>
            </div>
          )}
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-[11px] text-white/60">
          <Lock className="h-3 w-3 text-[#edd58c]" />
          <span>Jawaban bersifat final (1x pengisian &amp; tidak dapat diubah)</span>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 text-left">
      {/* Identitas Responden (Mode Public / 1 Link Umum) */}
      {isPublic && (
        <div className="grid gap-3.5 rounded-2xl border border-[#c69a2f]/35 bg-black/35 p-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#f6ecd4]">
              <User className="h-3.5 w-3.5 text-[#edd58c]" />
              <span>
                Nama Lengkap <span className="text-rose-400">*</span>
              </span>
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={respondentName}
              onChange={(e) => {
                setRespondentName(e.target.value);
                if (errorMsg) setErrorMsg("");
              }}
              placeholder="Masukkan nama lengkap Anda"
              className="h-[42px] w-full rounded-xl border border-white/15 bg-black/50 px-3 text-xs sm:text-sm text-white placeholder:text-white/35 focus:border-[#edd58c] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#f6ecd4]">
              <Building2 className="h-3.5 w-3.5 text-[#edd58c]" />
              <span>
                Department <span className="text-rose-400">*</span>
              </span>
            </label>
            <DarkSelect
              ariaLabel="Pilih Department"
              placeholder="-- Pilih Department --"
              searchable
              searchPlaceholder="Cari department..."
              buttonClassName="h-[42px] sm:text-sm"
              value={selectedDept}
              onChange={(val) => {
                setSelectedDept(val);
                if (errorMsg) setErrorMsg("");
              }}
              options={deptOptions}
            />
          </div>

          {selectedDept === OTHER_DEPT_VALUE && (
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-[#edd58c]">
                Tuliskan Nama Department Anda <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={customDept}
                onChange={(e) => {
                  setCustomDept(e.target.value);
                  if (errorMsg) setErrorMsg("");
                }}
                placeholder="Contoh: QA / Supply Chain / Produksi"
                className="w-full rounded-xl border border-[#c69a2f]/45 bg-black/50 px-3 py-2.5 text-xs sm:text-sm text-white placeholder:text-white/35 focus:border-[#edd58c] focus:outline-none"
              />
            </div>
          )}
        </div>
      )}

      {/* Keterangan Skala Mood (Sad to Smile) */}
      <div className="rounded-2xl border border-[#c69a2f]/35 bg-black/45 p-3.5">
        <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#edd58c]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Panduan Penilaian</span>
        </p>
        <div className="grid grid-cols-5 gap-1.5 text-center">
          {RATING_SCALE.map((s) => (
            <div
              key={s.value}
              className="flex flex-col items-center rounded-lg border border-white/10 bg-white/[0.03] px-1 py-1.5"
            >
              <MoodFaceIcon
                value={s.value}
                className={`h-5 w-5 ${s.color} ${
                  s.value === 5 ? "drop-shadow-[0_0_8px_rgba(237,213,140,0.85)] animate-pulse" : ""
                }`}
              />
              <span className={`mt-1 text-[10px] font-bold ${s.color}`}>
                {s.short}
              </span>
              <p className="hidden sm:block text-[9px] text-white/65 leading-tight mt-0.5">
                {s.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Pertanyaan 1 - 5 */}
      <div className="space-y-3.5">
        {RATING_QUESTIONS.map((q) => {
          const selected = ratings[q.key];
          const selectedMeta = RATING_SCALE.find((s) => s.value === selected);
          return (
            <div
              key={q.key}
              className="rounded-2xl border border-white/10 bg-white/[0.025] p-3.5 sm:p-4"
            >
              <label className="block text-xs sm:text-sm font-semibold text-[#f6ecd4]">
                {q.number}. {q.label} <span className="text-rose-400">*</span>
              </label>

              <div className="mt-2.5 grid grid-cols-5 gap-1.5 sm:gap-2">
                {RATING_SCALE.map((s) => {
                  const active = selected === s.value;
                  return (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => setRating(q.key, s.value)}
                      aria-label={`${q.label}: ${s.label}`}
                      className={`flex flex-col items-center justify-center rounded-xl border py-2.5 px-1 transition cursor-pointer ${
                        active
                          ? s.activeCls
                          : "border-white/15 bg-black/40 text-white/65 hover:border-[#c69a2f]/50 hover:text-[#edd58c]"
                      }`}
                    >
                      <MoodFaceIcon
                        value={s.value}
                        className={`h-6 w-6 sm:h-7 sm:w-7 ${active ? s.color : ""} ${
                          active && s.value === 5
                            ? "drop-shadow-[0_0_10px_rgba(237,213,140,0.9)]"
                            : ""
                        }`}
                      />
                      <span className="mt-1 text-[9px] sm:text-[10px] font-bold tracking-wider opacity-90">
                        {s.short}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Selalu di posisi bawah secara konsisten */}
              <div className="mt-2 min-h-[18px]">
                {selectedMeta ? (
                  <p className={`text-[11px] font-semibold ${selectedMeta.color}`}>
                    Pilihan Anda: {selectedMeta.label} ({selectedMeta.short})
                  </p>
                ) : (
                  <p className="text-[11px] italic text-white/40">
                    Ketuk ikon di atas untuk memilih
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Pertanyaan 6 */}
      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <label className="text-xs sm:text-sm font-semibold text-[#f6ecd4]">
            6. Tuliskan kesan terkait KN GREAT 2026 <span className="text-rose-400">*</span>
          </label>
          <span
            className={`text-[10px] font-semibold ${
              impression.trim().length >= MIN_TEXT_LEN
                ? "text-emerald-300"
                : "text-white/50"
            }`}
          >
            {impression.trim().length} / {MIN_TEXT_LEN} min
          </span>
        </div>
        <textarea
          rows={3}
          required
          minLength={MIN_TEXT_LEN}
          maxLength={2000}
          value={impression}
          onChange={(e) => {
            setImpression(e.target.value);
            if (errorMsg) setErrorMsg("");
          }}
          placeholder="Ceritakan momen paling berkesan atau pengalaman Anda selama KN GREAT 2026 (min. 20 karakter)..."
          className="w-full rounded-xl border border-[#c69a2f]/35 bg-black/50 px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-white/35 focus:border-[#edd58c] focus:outline-none"
        />
      </div>

      {/* Pertanyaan 7 */}
      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <label className="text-xs sm:text-sm font-semibold text-[#f6ecd4]">
            7. Apa yang perlu diimprove? <span className="text-rose-400">*</span>
          </label>
          <span
            className={`text-[10px] font-semibold ${
              improvement.trim().length >= MIN_TEXT_LEN
                ? "text-emerald-300"
                : "text-white/50"
            }`}
          >
            {improvement.trim().length} / {MIN_TEXT_LEN} min
          </span>
        </div>
        <textarea
          rows={3}
          required
          minLength={MIN_TEXT_LEN}
          maxLength={2000}
          value={improvement}
          onChange={(e) => {
            setImprovement(e.target.value);
            if (errorMsg) setErrorMsg("");
          }}
          placeholder="Saran & masukan membangun untuk acara KN GREAT tahun depan (min. 20 karakter)..."
          className="w-full rounded-xl border border-[#c69a2f]/35 bg-black/50 px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-white/35 focus:border-[#edd58c] focus:outline-none"
        />
      </div>

      <p className="flex items-center gap-1.5 text-[11px] italic text-amber-200/80">
        <Lock className="h-3 w-3 shrink-0" />
        <span>Perhatian: Survey hanya dapat dikirim 1 kali dan tidak dapat diubah setelah dikirim.</span>
      </p>

      {errorMsg && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
          {errorMsg}
        </div>
      )}

      <button
        type="submit"
        disabled={saving}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#c69a2f] via-[#edd58c] to-[#917c52] py-3 text-xs sm:text-sm font-extrabold uppercase tracking-[0.14em] text-[#0d0f12] shadow-[0_10px_28px_rgba(198,154,47,0.35)] transition hover:brightness-110 disabled:opacity-60 cursor-pointer"
      >
        <Send className="h-4 w-4" />
        <span>{saving ? "Mengirim Survey..." : "Kirim Survey Kepuasan"}</span>
      </button>

      <style jsx>{`
        @keyframes spGlow {
          0%, 100% {
            box-shadow: 0 0 12px rgba(237, 213, 140, 0.35), 0 0 24px rgba(198, 154, 47, 0.2);
          }
          50% {
            box-shadow: 0 0 22px rgba(237, 213, 140, 0.75), 0 0 38px rgba(198, 154, 47, 0.45);
          }
        }
      `}</style>
    </form>
  );
}
