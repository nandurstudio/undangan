"use client";

import {
  Briefcase,
  Building2,
  Bus,
  IdCard,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  Tag,
  Ticket,
  User,
  UserPlus,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

import type { GuestFormValues, GuestRole, GuestTag } from "@/components/admin/types";
import { DarkSelect } from "@/components/ui/DarkDropdown";

type GuestFormModalProps = {
  open: boolean;
  mode: "create" | "edit";
  initialValues: GuestFormValues;
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: GuestFormValues) => Promise<void> | void;
};

export default function GuestFormModal({
  open,
  mode,
  initialValues,
  saving,
  onClose,
  onSubmit,
}: GuestFormModalProps) {
  const [form, setForm] = useState<GuestFormValues>(initialValues);
  const [prevOpen, setPrevOpen] = useState(open);
  const [prevInit, setPrevInit] = useState(initialValues);

  if (open !== prevOpen || initialValues !== prevInit) {
    setPrevOpen(open);
    setPrevInit(initialValues);
    if (open) {
      setForm(initialValues);
    }
  }

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, saving, onClose]);

  if (!open) return null;

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit(form);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-4"
      onClick={() => !saving && onClose()}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-zinc-950 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-300/30 bg-amber-400/10 text-amber-300">
              {mode === "create" ? (
                <UserPlus className="h-4 w-4" />
              ) : (
                <Save className="h-4 w-4" />
              )}
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                {mode === "create" ? "Tambah Peserta / Tamu" : "Edit Data Peserta"}
              </h3>
              <p className="text-[11px] text-white/50">
                Lengkapi identitas, kontak email/WA, role, dan akomodasi bus.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/50 hover:bg-white/10 hover:text-white disabled:opacity-40"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 overflow-y-auto px-5 py-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-white/70">
                <User className="h-3.5 w-3.5 text-amber-300/80" />
                <span>Nama Lengkap <span className="text-rose-400">*</span></span>
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Contoh: Nandang Duryat"
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white placeholder:text-white/30 focus:border-amber-300/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-white/70">
                <IdCard className="h-3.5 w-3.5 text-amber-300/80" />
                <span>NIK Karyawan</span>
              </label>
              <input
                value={form.nik}
                onChange={(e) => setForm({ ...form, nik: e.target.value })}
                placeholder="K00012345"
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white placeholder:text-white/30 focus:border-amber-300/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-white/70">
                <Building2 className="h-3.5 w-3.5 text-amber-300/80" />
                <span>Department</span>
              </label>
              <input
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                placeholder="PRODUCTION / QA / HRGA"
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white placeholder:text-white/30 focus:border-amber-300/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-white/70">
                <Briefcase className="h-3.5 w-3.5 text-sky-300/80" />
                <span>Email Kantor</span>
              </label>
              <input
                type="email"
                value={form.emailKantor}
                onChange={(e) => setForm({ ...form, emailKantor: e.target.value })}
                placeholder="nama@kalbenutritionals.com"
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white placeholder:text-white/30 focus:border-amber-300/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-white/70">
                <Mail className="h-3.5 w-3.5 text-amber-300/80" />
                <span>Email Pribadi</span>
              </label>
              <input
                type="email"
                value={form.emailPribadi}
                onChange={(e) => setForm({ ...form, emailPribadi: e.target.value })}
                placeholder="nama@gmail.com"
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white placeholder:text-white/30 focus:border-amber-300/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-white/70">
                <Phone className="h-3.5 w-3.5 text-emerald-300/80" />
                <span>No. WhatsApp</span>
              </label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="0812xxxxxxxx"
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white placeholder:text-white/30 focus:border-amber-300/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-white/70">
                <Tag className="h-3.5 w-3.5 text-amber-300/80" />
                <span>Tag</span>
              </label>
              <DarkSelect
                ariaLabel="Tag Peserta"
                direction="up"
                value={form.tag}
                onChange={(v) => setForm({ ...form, tag: v as GuestTag })}
                options={[
                  { value: "PESERTA", label: "Peserta", sublabel: "Tamu undangan reguler" },
                  { value: "PANITIA", label: "Panitia", sublabel: "Panitia pelaksana acara" },
                ]}
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-white/70">
                <ShieldCheck className="h-3.5 w-3.5 text-amber-300/80" />
                <span>Role</span>
              </label>
              <DarkSelect
                ariaLabel="Role Peserta"
                direction="up"
                value={form.role}
                onChange={(v) => setForm({ ...form, role: v as GuestRole })}
                options={[
                  { value: "PESERTA", label: "Peserta", sublabel: "Peran standar" },
                  { value: "PIC_BIS", label: "PIC Bis", sublabel: "Koordinator bus/akomodasi" },
                  { value: "PIC", label: "PIC", sublabel: "Person in Charge" },
                ]}
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-white/70">
                <Bus className="h-3.5 w-3.5 text-amber-300/80" />
                <span>Bis / Akomodasi</span>
              </label>
              <input
                value={form.accommodation}
                onChange={(e) => setForm({ ...form, accommodation: e.target.value })}
                placeholder="Bus 01 — Cikampek / Kendaraan Pribadi"
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white placeholder:text-white/30 focus:border-amber-300/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-white/70">
                <Ticket className="h-3.5 w-3.5 text-amber-300/80" />
                <span>Kuota Undangan</span>
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={form.invitedCount}
                onChange={(e) =>
                  setForm({ ...form, invitedCount: Math.max(1, Number(e.target.value) || 1) })
                }
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white focus:border-amber-300/60 focus:outline-none"
              />
            </div>
          </div>
          </div>

          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-white/10 bg-zinc-950 px-5 py-3.5 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white/80 hover:bg-white/10 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-300 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-200 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving
                ? "Menyimpan..."
                : mode === "create"
                  ? "Simpan Peserta"
                  : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
