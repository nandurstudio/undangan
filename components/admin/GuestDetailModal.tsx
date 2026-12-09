"use client";

import {
  Bus,
  CheckCircle2,
  Copy,
  ExternalLink,
  Mail,
  MessageSquareQuote,
  MessageSquareText,
  Pencil,
  Phone,
  QrCode,
  RotateCcw,
  Send,
  UserCheck,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

import { ROLE_META, TAG_META, type AdminEvent, type AdminGuest } from "@/components/admin/types";
import { CATEGORY_META, CHECKIN_CATEGORIES, type CheckInCategoryType } from "@/lib/checkin-categories";
import {
  buildTeamsInvitationText,
  buildWaInvitationText,
  normalizeWaPhone,
} from "@/lib/wa-invitation-template";

type GuestDetailModalProps = {
  guest: AdminGuest | null;
  event: AdminEvent | null;
  canMutate: boolean;
  enabledQrCategories: CheckInCategoryType[];
  onClose: () => void;
  onEdit: (guest: AdminGuest) => void;
  onCopyLink: (guest: AdminGuest) => void;
  onCopyWaText: (guest: AdminGuest) => void;
  onCopyTeamsText: (guest: AdminGuest) => void;
  onCheckInAction: (id: string, action: "checkin" | "reset_checkin") => Promise<void> | void;
  onSentAction: (id: string, action: "mark_sent" | "reset_sent", sentVia?: string) => Promise<void> | void;
};

function formatTimeId(iso: string | null) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

const rsvpBadge: Record<AdminGuest["attendance"], { label: string; cls: string }> = {
  HADIR: {
    label: "Join (Hadir)",
    cls: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  },
  TIDAK_HADIR: {
    label: "Tidak Join",
    cls: "border-rose-500/40 bg-rose-500/15 text-rose-300",
  },
  DIWAKILKAN: {
    label: "Diwakilkan",
    cls: "border-amber-500/40 bg-amber-500/15 text-amber-200",
  },
  MENUNGGU: {
    label: "Menunggu",
    cls: "border-white/15 bg-white/5 text-white/60",
  },
};

export default function GuestDetailModal({
  guest,
  event,
  canMutate,
  enabledQrCategories,
  onClose,
  onEdit,
  onCopyLink,
  onCopyWaText,
  onCopyTeamsText,
  onCheckInAction,
  onSentAction,
}: GuestDetailModalProps) {
  const [pretextFormat, setPretextFormat] = useState<"wa" | "teams">("wa");
  useEffect(() => {
    if (!guest) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [guest, onClose]);

  if (!guest) return null;

  const tagInfo = TAG_META[guest.tag];
  const roleInfo = ROLE_META[guest.role];
  const rsvpInfo = rsvpBadge[guest.attendance];
  const origin = typeof window !== "undefined" ? window.location.origin : "https://kngreat.com";
  const waText = buildWaInvitationText(guest, event, origin);
  const teamsText = buildTeamsInvitationText(guest, event, origin);
  const waDigits = normalizeWaPhone(guest.phone);
  const waHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(waText)}`
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-zinc-950 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Sticky Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-white">{guest.name}</h3>
              {guest.tag === "PANITIA" && (
                <span
                  className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${tagInfo.cls}`}
                >
                  {tagInfo.label}
                </span>
              )}
              {(guest.role !== "PESERTA" || guest.tag === "PESERTA") && (
                <span
                  className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${roleInfo.cls}`}
                >
                  {roleInfo.label}
                </span>
              )}
              <span
                className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${rsvpInfo.cls}`}
              >
                {rsvpInfo.label}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-white/55">
              {guest.nik ? `NIK: ${guest.nik}` : "NIK belum diisi"} •{" "}
              {guest.department || "Departemen belum diisi"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/50 hover:bg-white/10 hover:text-white"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-5 py-4 text-xs">
          {/* Kontak & Akomodasi */}
          <div className="grid gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5 sm:grid-cols-2">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-white/45">Email Kantor</p>
              {guest.emailKantor ? (
                <a
                  href={`mailto:${guest.emailKantor}`}
                  className="mt-1 inline-flex items-center gap-1.5 text-amber-200 hover:underline"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0" />
                  <span className="break-all">{guest.emailKantor}</span>
                </a>
              ) : (
                <p className="mt-1 text-white/35">—</p>
              )}
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-wider text-white/45">Email Pribadi</p>
              {guest.emailPribadi ? (
                <a
                  href={`mailto:${guest.emailPribadi}`}
                  className="mt-1 inline-flex items-center gap-1.5 text-amber-200 hover:underline"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0" />
                  <span className="break-all">{guest.emailPribadi}</span>
                </a>
              ) : (
                <p className="mt-1 text-white/35">—</p>
              )}
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-wider text-white/45">No. WhatsApp</p>
              {guest.phone && waHref ? (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1.5 text-emerald-300 hover:underline"
                >
                  <Phone className="h-3.5 w-3.5 shrink-0" />
                  <span>{guest.phone}</span>
                </a>
              ) : (
                <p className="mt-1 text-white/35">—</p>
              )}
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-wider text-white/45">Bis / Akomodasi</p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-white/85">
                <Bus className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span>{guest.accommodation || "—"}</span>
              </p>
            </div>
          </div>

          {/* Link, Status Kirim & Tracking Buka */}
          <div className="grid gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5 sm:grid-cols-[1.35fr_1fr_1fr]">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-white/45">Bagikan Undangan</p>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onCopyLink(guest)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium hover:bg-white/10 cursor-pointer"
                >
                  <Copy className="h-3 w-3 shrink-0" />
                  <span>Copy Link</span>
                </button>
                <button
                  type="button"
                  onClick={() => onCopyWaText(guest)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-medium text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                >
                  <MessageSquareText className="h-3 w-3 shrink-0" />
                  <span>Copy WA</span>
                </button>
                <button
                  type="button"
                  onClick={() => onCopyTeamsText(guest)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-400/40 bg-indigo-500/15 px-2.5 py-1.5 text-[11px] font-medium text-indigo-200 hover:bg-indigo-500/25 cursor-pointer"
                >
                  <Copy className="h-3 w-3 shrink-0" />
                  <span>Copy Teams</span>
                </button>
                <a
                  href={`/u/${guest.token}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium hover:bg-white/10"
                  title={`/u/${guest.token}`}
                >
                  <ExternalLink className="h-3 w-3 shrink-0" />
                  <span>Buka</span>
                </a>
                {waHref && (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noreferrer"
                    className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/30"
                  >
                    <Send className="h-3 w-3 shrink-0" />
                    <span>Kirim Langsung via WhatsApp</span>
                  </a>
                )}
              </div>
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-wider text-white/45">Status Kirim (Sent)</p>
              {guest.sentAt ? (
                <div className="mt-1 space-y-1 text-[11px] text-emerald-300">
                  <p>
                    Terkirim <strong>{guest.sentCount}×</strong>{" "}
                    {guest.sentVia ? `(${guest.sentVia})` : ""}
                  </p>
                  <p className="text-white/55">{formatTimeId(guest.sentAt)}</p>
                  <button
                    type="button"
                    onClick={() => onSentAction(guest.id, "reset_sent")}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] text-white/65 hover:bg-white/10"
                  >
                    <RotateCcw className="h-2.5 w-2.5" />
                    Reset Sent
                  </button>
                </div>
              ) : (
                <div className="mt-1 space-y-1.5">
                  <p className="text-white/40">Belum dikirim</p>
                  <button
                    type="button"
                    onClick={() => onSentAction(guest.id, "mark_sent", "MANUAL")}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] text-emerald-200 hover:bg-emerald-500/25"
                  >
                    <Send className="h-3 w-3" />
                    Tandai Terkirim
                  </button>
                </div>
              )}
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-wider text-white/45">
                Tracking Buka
              </p>
              {guest.firstOpenedAt ? (
                <div className="mt-1 space-y-0.5 text-[11px] text-sky-200">
                  <p>
                    Dibuka <strong>{guest.openCount}×</strong>
                  </p>
                  <p className="text-white/55">Pertama: {formatTimeId(guest.firstOpenedAt)}</p>
                  {guest.lastOpenedAt && guest.lastOpenedAt !== guest.firstOpenedAt && (
                    <p className="text-white/55">Terakhir: {formatTimeId(guest.lastOpenedAt)}</p>
                  )}
                </div>
              ) : (
                <p className="mt-1 text-white/40">Belum pernah dibuka</p>
              )}
            </div>
          </div>

          {/* Preview Pretext Undangan (WA / Teams Markdown) */}
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-white/55">
                <MessageSquareText className="h-3.5 w-3.5 text-emerald-300" />
                Preview Pretext Undangan
              </p>
              <div className="inline-flex rounded-lg border border-white/10 bg-black/50 p-0.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => setPretextFormat("wa")}
                  className={`rounded-md px-2.5 py-0.5 font-semibold transition ${
                    pretextFormat === "wa"
                      ? "bg-emerald-500/25 text-emerald-200"
                      : "text-white/50 hover:text-white"
                  }`}
                >
                  WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => setPretextFormat("teams")}
                  className={`rounded-md px-2.5 py-0.5 font-semibold transition ${
                    pretextFormat === "teams"
                      ? "bg-indigo-500/25 text-indigo-200"
                      : "text-white/50 hover:text-white"
                  }`}
                >
                  Teams Markdown
                </button>
              </div>
            </div>
            <pre className="mt-2 max-h-36 overflow-y-auto whitespace-pre-wrap rounded-lg border border-white/10 bg-black/50 p-2.5 font-sans text-[11px] leading-relaxed text-white/80">
              {pretextFormat === "wa" ? waText : teamsText}
            </pre>
          </div>

          {/* RSVP & Ucapan */}
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-white/45">
                <MessageSquareQuote className="h-3.5 w-3.5 text-amber-300" />
                RSVP &amp; Ucapan Lengkap
              </p>
              <span className="text-[11px] text-white/50">
                Kuota: {guest.invitedCount} • Hadir: {guest.rsvpGuestCount}
              </span>
            </div>

            {guest.delegateName && (
              <p className="mt-2 rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200">
                Diwakilkan kepada: <strong>{guest.delegateName}</strong>
                {guest.delegateNik ? ` (NIK: ${guest.delegateNik})` : ""}
              </p>
            )}

            <div className="mt-2 rounded-lg border border-white/10 bg-black/40 p-3 text-xs leading-relaxed text-white/85 whitespace-pre-wrap">
              {guest.wish ? `"${guest.wish}"` : "Belum ada ucapan atau pesan RSVP."}
            </div>
          </div>

          {/* Check-in & Klaim QR */}
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-white/45">
                <QrCode className="h-3.5 w-3.5 text-amber-300" />
                Status Check-in &amp; Klaim QR
              </p>
              {canMutate && (
                <div className="flex items-center gap-2">
                  {guest.checkedInAt ? (
                    <button
                      type="button"
                      onClick={() => onCheckInAction(guest.id, "reset_checkin")}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] text-rose-200 hover:bg-rose-500/20"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reset Check-in
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onCheckInAction(guest.id, "checkin")}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] text-emerald-200 hover:bg-emerald-500/25"
                    >
                      <UserCheck className="h-3 w-3" />
                      Check-in Manual
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="mt-2.5 flex flex-wrap gap-2">
              {CHECKIN_CATEGORIES.filter((c) => enabledQrCategories.includes(c)).map((cat) => {
                const claimedAt = guest.claims?.[cat];
                return (
                  <span
                    key={cat}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] ${
                      claimedAt
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                        : "border-white/10 bg-black/40 text-white/45"
                    }`}
                  >
                    {claimedAt && <CheckCircle2 className="h-3 w-3" />}
                    <span>{CATEGORY_META[cat].shortLabel}</span>
                    {claimedAt && (
                      <span className="text-[10px] opacity-75">
                        ({formatTimeId(claimedAt)})
                      </span>
                    )}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-white/10 bg-zinc-950 px-5 py-3.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white/80 hover:bg-white/10"
          >
            Tutup
          </button>
          {canMutate && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(guest);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-300 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-200"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Peserta
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
