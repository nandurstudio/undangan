"use client";

import { KeyRound, Loader2, Plus, Shield, Trash2, UserCheck, UserX } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import ConfirmDialog from "@/components/admin/ConfirmDialog";
import type { AdminAccessUser, AdminGuest, AdminSessionRole } from "@/components/admin/types";
import { DarkSelect } from "@/components/ui/DarkDropdown";

type AdminAccessPanelProps = {
  onNotify: (msg: string, type?: "ok" | "err") => void;
};

const ADMIN_ROLE_BADGE: Record<AdminSessionRole, { label: string; cls: string }> = {
  SUPERADMIN: {
    label: "Super Admin",
    cls: "border-amber-400/40 bg-amber-500/15 text-amber-200",
  },
  PANITIA: {
    label: "Panitia",
    cls: "border-purple-400/40 bg-purple-500/15 text-purple-200",
  },
  GROUP_ADMIN: {
    label: "Group Admin (Dept)",
    cls: "border-sky-400/40 bg-sky-500/15 text-sky-200",
  },
};

export default function AdminAccessPanel({ onNotify }: AdminAccessPanelProps) {
  const [users, setUsers] = useState<AdminAccessUser[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [role, setRole] = useState<AdminSessionRole>("GROUP_ADMIN");
  const [selectedDepts, setSelectedDepts] = useState<string[]>([]);
  const [passcode, setPasscode] = useState("");
  const [saving, setSaving] = useState(false);

  // Typeahead loader untuk Nama PIC / Panitia dari database guests
  const [suggestions, setSuggestions] = useState<AdminGuest[]>([]);
  const [searchingName, setSearchingName] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<AdminAccessUser | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsers = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const res = await fetch("/api/admin/users", { cache: "no-store" });
      const data = await res.json();
      if (data.ok) {
        setUsers(data.users);
        setDepartments(data.departments ?? []);
      } else {
        onNotify(data.error ?? "Gagal memuat daftar akses admin.", "err");
      }
    } catch {
      onNotify("Gagal menghubungi server.", "err");
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/users", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data.ok) {
          setUsers(data.users);
          setDepartments(data.departments ?? []);
        } else {
          onNotify(data.error ?? "Gagal memuat daftar akses admin.", "err");
        }
      })
      .catch(() => {
        if (active) onNotify("Gagal menghubungi server.", "err");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [onNotify]);

  // Close autocomplete dropdown on outside click
  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  // Debounced loader mencari nama dari database saat mengetik
  useEffect(() => {
    const q = name.trim();
    if (q.length < 2 || !dropdownOpen) {
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      setSearchingName(true);
      fetch(`/api/admin/guests?q=${encodeURIComponent(q)}&pageSize=8`, { cache: "no-store" })
        .then((r) => r.json())
        .then((data) => {
          if (active && data.ok) {
            setSuggestions(data.guests ?? []);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (active) setSearchingName(false);
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [name, dropdownOpen]);

  function handleSelectSuggestion(g: AdminGuest) {
    setName(g.name);
    setDropdownOpen(false);
    if (g.department && !selectedDepts.includes(g.department)) {
      setSelectedDepts((prev) => [...prev, g.department!]);
    }
  }

  function toggleDept(dept: string) {
    setSelectedDepts((prev) =>
      prev.includes(dept) ? prev.filter((d) => d !== dept) : [...prev, dept],
    );
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !passcode.trim()) return;
    if (role === "GROUP_ADMIN" && selectedDepts.length === 0) {
      onNotify("Pilih minimal 1 departemen untuk Group Admin.", "err");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          role,
          departments: role === "SUPERADMIN" ? [] : selectedDepts,
          passcode: passcode.trim(),
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onNotify(data.error ?? "Gagal menambahkan akses admin.", "err");
        return;
      }
      setName("");
      setPasscode("");
      setSelectedDepts([]);
      onNotify("Akses admin berhasil ditambahkan.");
      await loadUsers();
    } catch {
      onNotify("Gagal menyimpan akses admin.", "err");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(user: AdminAccessUser) {
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onNotify(data.error ?? "Gagal mengubah status.", "err");
        return;
      }
      onNotify(
        `Akses ${user.name} ${!user.isActive ? "diaktifkan" : "dinonaktifkan"}.`,
      );
      await loadUsers();
    } catch {
      onNotify("Gagal menghubungi server.", "err");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/users/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onNotify(data.error ?? "Gagal menghapus akses.", "err");
        return;
      }
      setDeleteTarget(null);
      onNotify(`Akses "${deleteTarget.name}" dihapus.`);
      await loadUsers();
    } catch {
      onNotify("Gagal menghubungi server.", "err");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Info Role */}
      <div className="rounded-2xl border border-amber-300/25 bg-[#14171d] p-4 text-xs">
        <div className="flex items-center gap-2 font-semibold text-[#edd58c]">
          <Shield className="h-4 w-4" />
          <span>Pembagian Hak Akses Admin</span>
        </div>
        <div className="mt-2 grid gap-2 text-[11px] text-white/70 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-black/30 p-2.5">
            <p className="font-semibold text-amber-200">Super Admin</p>
            <p className="mt-0.5 text-white/55">
              Akses penuh seluruh departemen, Pengaturan Acara, PIN Scanner, &amp; Akses Admin.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/30 p-2.5">
            <p className="font-semibold text-purple-200">Panitia</p>
            <p className="mt-0.5 text-white/55">
              Sebar undangan, edit/check-in tamu (semua atau departemen tertentu), tanpa akses Pengaturan Acara.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/30 p-2.5">
            <p className="font-semibold text-sky-200">Group Admin (Departemen)</p>
            <p className="mt-0.5 text-white/55">
              Khusus menyebar &amp; memantau undangan di departemennya sendiri; tidak bisa ubah pengaturan global.
            </p>
          </div>
        </div>
      </div>

      {/* Form Tambah Admin / Assign Nama */}
      <form
        onSubmit={handleCreate}
        className="space-y-3 rounded-2xl border border-white/10 bg-[#14171d] p-4 text-xs"
      >
        <h3 className="flex items-center gap-1.5 text-sm font-semibold text-white">
          <Plus className="h-4 w-4 text-amber-300" />
          Tambah / Assign Akses Panitia &amp; Group Admin
        </h3>

        <div className="grid gap-3 sm:grid-cols-3">
          <div ref={pickerRef} className="relative">
            <label className="mb-1 block text-[11px] text-white/65">
              Nama PIC / Panitia *
            </label>
            <div className="relative">
              <input
                required
                value={name}
                onFocus={() => {
                  if (name.trim().length >= 2) setDropdownOpen(true);
                }}
                onChange={(e) => {
                  const val = e.target.value;
                  setName(val);
                  if (val.trim().length >= 2) {
                    setDropdownOpen(true);
                  } else {
                    setDropdownOpen(false);
                    setSuggestions([]);
                  }
                }}
                placeholder="Ketik nama untuk cari dari database..."
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 pr-8 text-xs text-white focus:border-amber-300/60 focus:outline-none"
              />
              {searchingName && (
                <Loader2 className="absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-amber-300" />
              )}
            </div>

            {dropdownOpen && name.trim().length >= 2 && (
              <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-xl border border-amber-300/35 bg-zinc-950 p-1 shadow-2xl">
                {searchingName && suggestions.length === 0 ? (
                  <div className="px-3 py-2 text-[11px] text-white/50">Mencari di database...</div>
                ) : suggestions.length === 0 ? (
                  <div className="px-3 py-2 text-[11px] text-white/45">
                    Tidak ditemukan — nama tetap bisa dipakai manual.
                  </div>
                ) : (
                  suggestions.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => handleSelectSuggestion(g)}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] hover:bg-amber-300/15"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">{g.name}</p>
                        <p className="truncate text-[10px] text-white/50">
                          {g.nik || "No NIK"} • {g.department || "No Dept"}
                        </p>
                      </div>
                      {g.tag === "PANITIA" && (
                        <span className="shrink-0 rounded-full border border-purple-400/40 bg-purple-500/15 px-1.5 py-0.2 text-[9px] font-semibold text-purple-200">
                          Panitia
                        </span>
                      )}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-white/65">Role Akses</label>
            <DarkSelect
              ariaLabel="Role Akses Admin"
              value={role}
              onChange={(v) => setRole(v as AdminSessionRole)}
              options={[
                {
                  value: "GROUP_ADMIN",
                  label: "Group Admin",
                  sublabel: "Sebar undangan per departemen",
                },
                {
                  value: "PANITIA",
                  label: "Panitia",
                  sublabel: "Sebar undangan & Check-in",
                },
                {
                  value: "SUPERADMIN",
                  label: "Super Admin",
                  sublabel: "Akses penuh pengaturan acara",
                },
              ]}
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-white/65">
              Passcode Login (/admin) *
            </label>
            <input
              required
              minLength={4}
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Contoh: prod2026"
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 font-mono text-xs text-amber-200 focus:border-amber-300/60 focus:outline-none"
            />
          </div>
        </div>

        {role !== "SUPERADMIN" && (
          <div>
            <label className="mb-1.5 block text-[11px] text-white/65">
              Departemen yang Dikelola{" "}
              {role === "PANITIA" && (
                <span className="text-white/40">(kosongkan jika boleh akses semua departemen)</span>
              )}
            </label>
            <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-white/10 bg-black/35 p-2.5">
              {departments.length === 0 ? (
                <span className="text-[11px] text-white/40">Belum ada data departemen.</span>
              ) : (
                departments.map((d) => {
                  const checked = selectedDepts.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleDept(d)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                        checked
                          ? "border-amber-300/60 bg-amber-300/20 text-amber-200"
                          : "border-white/10 bg-white/5 text-white/60 hover:text-white"
                      }`}
                    >
                      {d}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-300 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-200 disabled:opacity-50"
          >
            <KeyRound className="h-3.5 w-3.5" />
            {saving ? "Menyimpan..." : "Simpan Akses Admin"}
          </button>
        </div>
      </form>

      {/* Daftar Admin Terdaftar */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#14171d]">
        <div className="border-b border-white/10 px-4 py-3 text-xs font-semibold text-white">
          Daftar Akun Akses ({users.length})
        </div>

        {loading ? (
          <div className="px-4 py-6 text-center text-xs text-white/50">Memuat...</div>
        ) : users.length === 0 ? (
          <div className="px-4 py-6 text-center text-xs text-white/45">
            Belum ada Group Admin / Panitia yang ditambahkan. Saat ini hanya Master Passcode Super Admin yang aktif.
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {users.map((u) => {
              const badge = ADMIN_ROLE_BADGE[u.role];
              return (
                <div
                  key={u.id}
                  className="flex flex-col gap-2 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-white">{u.name}</span>
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          u.isActive
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-rose-500/15 text-rose-300"
                        }`}
                      >
                        {u.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/55">
                      <span>
                        Passcode: <code className="rounded bg-black/50 px-1.5 py-0.5 text-amber-200">{u.passcode}</code>
                      </span>
                      <span>•</span>
                      <span>
                        Dept:{" "}
                        {u.role === "SUPERADMIN" || u.departments.length === 0
                          ? "Semua Departemen"
                          : u.departments.join(", ")}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleToggleActive(u)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] text-white/75 hover:bg-white/10"
                    >
                      {u.isActive ? (
                        <>
                          <UserX className="h-3.5 w-3.5 text-amber-300" />
                          Nonaktifkan
                        </>
                      ) : (
                        <>
                          <UserCheck className="h-3.5 w-3.5 text-emerald-300" />
                          Aktifkan
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(u)}
                      className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                      title="Hapus"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Akses Admin"
        message={
          deleteTarget
            ? `Hapus akses "${deleteTarget.name}"? Passcode miliknya tidak akan bisa digunakan lagi.`
            : ""
        }
        confirmLabel="Ya, Hapus"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </div>
  );
}
