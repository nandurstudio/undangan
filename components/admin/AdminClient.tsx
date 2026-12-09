"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import {
  CATEGORY_META,
  CHECKIN_CATEGORIES,
  type CheckInCategoryType,
} from "@/lib/checkin-categories";
import { matchesSearchQuery } from "@/lib/name-normalize";

type AdminEvent = {
  id: string;
  title: string;
  subtitle: string;
  hostNames: string;
  eventDate: string;
  venue: string;
  address: string;
  scannerPin: string;
  enabledQrCategories: CheckInCategoryType[];
  quote: string;
};

type AdminGuest = {
  id: string;
  token: string;
  name: string;
  department: string | null;
  phone: string | null;
  accommodation?: string | null;
  invitedCount: number;
  firstOpenedAt: string | null;
  lastOpenedAt: string | null;
  openCount: number;
  attendance: "MENUNGGU" | "HADIR" | "TIDAK_HADIR" | "DIWAKILKAN";
  rsvpGuestCount: number;
  wish: string | null;
  checkedInAt: string | null;
  checkedInBy: string | null;
  claims: Partial<Record<CheckInCategoryType, string>>;
};

function toJakartaDatetimeLocal(iso: string) {
  const date = new Date(iso);
  const parts = new Intl.DateTimeFormat("sv-SE", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(date);
  return parts.replace(" ", "T");
}

function formatTimeId(iso: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

const badgeMap: Record<AdminGuest["attendance"], { label: string; cls: string }> = {
  HADIR: {
    label: "Hadir",
    cls: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  },
  TIDAK_HADIR: {
    label: "Tidak Hadir",
    cls: "border-rose-500/40 bg-rose-500/15 text-rose-300",
  },
  DIWAKILKAN: {
    label: "Diwakilkan",
    cls: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  },
  MENUNGGU: {
    label: "Menunggu",
    cls: "border-white/15 bg-white/5 text-white/65",
  },
};

export default function AdminClient({
  initialAuthenticated,
  initialEvent,
  initialGuests,
}: {
  initialAuthenticated: boolean;
  initialEvent: AdminEvent | null;
  initialGuests: AdminGuest[];
}) {
  const router = useRouter();
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [passcode, setPasscode] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<"guests" | "settings">("guests");
  const [guests, setGuests] = useState<AdminGuest[]>(initialGuests);
  const [prevInitialGuests, setPrevInitialGuests] = useState(initialGuests);
  if (initialGuests !== prevInitialGuests) {
    setPrevInitialGuests(initialGuests);
    setGuests(initialGuests);
  }

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<
    "ALL" | "HADIR" | "TIDAK_HADIR" | "MENUNGGU" | "CHECKED_IN" | "OPENED" | "NOT_OPENED"
  >("ALL");

  // Add Guest Form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDept, setNewDept] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newCount, setNewCount] = useState(1);
  const [savingGuest, setSavingGuest] = useState(false);

  // Toast / Feedback
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Event Settings State
  const [eventForm, setEventForm] = useState({
    title: initialEvent?.title ?? "KNGREAT",
    subtitle: initialEvent?.subtitle ?? "",
    hostNames: initialEvent?.hostNames ?? "KALBE NUTRITIONALS",
    eventDateLocal: initialEvent
      ? toJakartaDatetimeLocal(initialEvent.eventDate)
      : "2026-12-14T08:00",
    venue: initialEvent?.venue ?? "",
    address: initialEvent?.address ?? "",
    scannerPin: initialEvent?.scannerPin ?? "1234",
    enabledQrCategories:
      initialEvent?.enabledQrCategories ?? (["ABSENSI"] as CheckInCategoryType[]),
    quote: initialEvent?.quote ?? "",
  });
  const [prevInitialEvent, setPrevInitialEvent] = useState(initialEvent);
  if (initialEvent !== prevInitialEvent) {
    setPrevInitialEvent(initialEvent);
    if (initialEvent) {
      setEventForm({
        title: initialEvent.title,
        subtitle: initialEvent.subtitle,
        hostNames: initialEvent.hostNames,
        eventDateLocal: toJakartaDatetimeLocal(initialEvent.eventDate),
        venue: initialEvent.venue,
        address: initialEvent.address,
        scannerPin: initialEvent.scannerPin,
        enabledQrCategories: initialEvent.enabledQrCategories,
        quote: initialEvent.quote,
      });
    }
  }
  const [savingEvent, setSavingEvent] = useState(false);

  const stats = useMemo(() => {
    const total = guests.length;
    const hadir = guests.filter((g) => g.attendance === "HADIR").length;
    const tidakHadir = guests.filter((g) => g.attendance === "TIDAK_HADIR").length;
    const checkedIn = guests.filter((g) => Boolean(g.checkedInAt)).length;
    const opened = guests.filter((g) => Boolean(g.firstOpenedAt)).length;
    return { total, hadir, tidakHadir, checkedIn, opened };
  }, [guests]);

  const filteredGuests = useMemo(() => {
    const q = search.trim();
    return guests.filter((g) => {
      if (filter === "CHECKED_IN" && !g.checkedInAt) return false;
      if (filter === "OPENED" && !g.firstOpenedAt) return false;
      if (filter === "NOT_OPENED" && g.firstOpenedAt) return false;
      if (
        filter !== "ALL" &&
        filter !== "CHECKED_IN" &&
        filter !== "OPENED" &&
        filter !== "NOT_OPENED" &&
        g.attendance !== filter
      ) {
        return false;
      }
      if (!q) return true;
      return matchesSearchQuery(q, g.name, g.department, g.token);
    });
  }, [guests, search, filter]);

  function notify(msg: string) {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((prev) => (prev === msg ? null : prev));
    }, 3500);
  }

  async function reloadGuests() {
    const res = await fetch("/api/admin/guests");
    if (res.status === 401) {
      setAuthenticated(false);
      return;
    }
    const data = await res.json();
    if (data.ok) {
      setGuests(data.guests);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setAuthError(data.error ?? "Passcode salah.");
        return;
      }
      setPasscode("");
      setAuthenticated(true);
      router.refresh();
    } catch {
      setAuthError("Gagal menghubungi server.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    router.refresh();
  }

  async function handleAddGuest(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setSavingGuest(true);
    try {
      const res = await fetch("/api/admin/guests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          department: newDept,
          phone: newPhone,
          invitedCount: newCount,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        notify(data.error ?? "Gagal menambah tamu.");
        return;
      }
      setNewName("");
      setNewDept("");
      setNewPhone("");
      setNewCount(1);
      setShowAddForm(false);
      await reloadGuests();
      notify("Tamu baru berhasil ditambahkan.");
    } finally {
      setSavingGuest(false);
    }
  }

  async function handleGuestAction(
    id: string,
    action: "checkin" | "reset_checkin",
    category: CheckInCategoryType = "ABSENSI",
  ) {
    const res = await fetch(`/api/admin/guests/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, category }),
    });
    if (res.ok) {
      await reloadGuests();
      const label = CATEGORY_META[category].shortLabel;
      notify(
        action === "checkin"
          ? `${label} berhasil diproses manual.`
          : `QR ${label} berhasil di-reopen untuk tamu ini.`,
      );
    }
  }

  async function handleDeleteGuest(id: string, name: string) {
    if (!window.confirm(`Hapus tamu "${name}"?`)) return;
    const res = await fetch(`/api/admin/guests/${id}`, { method: "DELETE" });
    if (res.ok) {
      await reloadGuests();
      notify(`Tamu "${name}" dihapus.`);
    }
  }

  async function handleToggleQrCategory(cat: CheckInCategoryType) {
    const enabled = eventForm.enabledQrCategories.includes(cat);
    const nextCategories = enabled
      ? eventForm.enabledQrCategories.filter((c) => c !== cat)
      : [...eventForm.enabledQrCategories, cat];

    setEventForm((p) => ({ ...p, enabledQrCategories: nextCategories }));

    const res = await fetch("/api/admin/event", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: eventForm.title,
        subtitle: eventForm.subtitle,
        hostNames: eventForm.hostNames,
        eventDate: `${eventForm.eventDateLocal}:00+07:00`,
        venue: eventForm.venue,
        address: eventForm.address,
        scannerPin: eventForm.scannerPin,
        enabledQrCategories: nextCategories,
        quote: eventForm.quote,
      }),
    });

    if (res.ok) {
      router.refresh();
      notify(
        `QR ${CATEGORY_META[cat].shortLabel} ${enabled ? "ditutup" : "dibuka"} (langsung sinkron ke tamu).`,
      );
    } else {
      notify("Gagal memperbarui status QR.");
    }
  }

  async function handleSaveEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{4}$/.test(eventForm.scannerPin)) {
      notify("PIN Scanner harus tepat 4 digit angka.");
      return;
    }
    setSavingEvent(true);
    try {
      const res = await fetch("/api/admin/event", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: eventForm.title,
          subtitle: eventForm.subtitle,
          hostNames: eventForm.hostNames,
          eventDate: `${eventForm.eventDateLocal}:00+07:00`,
          venue: eventForm.venue,
          address: eventForm.address,
          scannerPin: eventForm.scannerPin,
          enabledQrCategories: eventForm.enabledQrCategories,
          quote: eventForm.quote,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        notify(data.error ?? "Gagal menyimpan pengaturan.");
        return;
      }
      router.refresh();
      notify("Pengaturan event & PIN Scanner berhasil disimpan!");
    } finally {
      setSavingEvent(false);
    }
  }

  function copyInviteLink(guest: AdminGuest) {
    const origin = window.location.origin;
    const url =
      guest.token === "demo"
        ? `${origin}/u/demo`
        : `${origin}/u/${guest.token}`;
    void navigator.clipboard.writeText(url);
    setCopiedId(guest.id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === guest.id ? null : prev));
    }, 2000);
  }

  function exportCsv() {
    const header = [
      "Nama",
      "Departemen",
      "Token",
      "RSVP",
      "Ucapan",
      "Check-in",
      "Petugas",
    ];
    const escapeCell = (val: string) =>
      `"${val.replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;

    const rows = filteredGuests.map((g) => [
      g.name,
      g.department ?? "",
      g.token,
      g.attendance,
      g.wish ?? "",
      g.checkedInAt ? formatTimeId(g.checkedInAt) : "",
      g.checkedInBy ?? "",
    ]);

    const csv =
      "\uFEFF" +
      [header, ...rows]
        .map((row) => row.map((cell) => escapeCell(String(cell))).join(","))
        .join("\r\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tamu-kngreat-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!authenticated) {
    return (
      <main className="min-h-dvh bg-[#0d0f12] text-white flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm rounded-3xl border border-[#c69a2f]/40 bg-[#14171d]/95 p-6 sm:p-8 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c69a2f]/40 bg-[#c69a2f]/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#edd58c]">
              Admin Panel
            </span>
            <h1 className="mt-3 font-cinzel text-2xl font-bold uppercase tracking-[0.12em] text-[#edd58c]">
              KNGREAT 2026
            </h1>
            <p className="mt-1 text-xs text-white/65">
              Masukkan passcode admin untuk mengelola tamu &amp; PIN scanner.
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#edd58c]/90">
                Passcode Admin
              </label>
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="w-full rounded-xl border border-[#c69a2f]/35 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-[#edd58c]"
                placeholder="Masukkan passcode..."
                autoFocus
              />
            </div>

            {authError && (
              <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-xl bg-gradient-to-r from-[#c69a2f] via-[#edd58c] to-[#917c52] py-3 text-xs font-extrabold uppercase tracking-widest text-black shadow-lg transition hover:brightness-110 disabled:opacity-60"
            >
              {authLoading ? "Memverifikasi..." : "Masuk Admin"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-[#0d0f12] text-white px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#c69a2f]/30 bg-[#14171d] px-5 py-4">
          <div>
            <h1 className="font-cinzel text-lg sm:text-2xl font-bold uppercase tracking-[0.12em] text-[#edd58c]">
              Admin Dashboard — {eventForm.title}
            </h1>
            <p className="text-xs text-white/60">
              Kelola daftar tamu, pantau RSVP &amp; check-in, serta atur PIN scanner.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/live"
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
            >
              Live Welcome
            </a>
            <a
              href="/scan"
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-[#c69a2f]/40 bg-[#c69a2f]/15 px-3.5 py-2 text-xs font-bold text-[#edd58c] hover:bg-[#c69a2f]/25"
            >
              Buka Scanner
            </a>
            <a
              href="/u/demo"
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white/85 hover:bg-white/10"
            >
              Preview Undangan
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
            >
              Keluar
            </button>
          </div>
        </header>

        {feedback && (
          <div className="rounded-xl border border-[#c69a2f]/50 bg-[#c69a2f]/15 px-4 py-3 text-xs font-semibold text-[#edd58c]">
            {feedback}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 border-b border-white/10 pb-3">
          <button
            type="button"
            onClick={() => setTab("guests")}
            className={`rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
              tab === "guests"
                ? "bg-gradient-to-r from-[#c69a2f] to-[#edd58c] text-black"
                : "border border-white/10 bg-[#14171d] text-white/70 hover:text-white"
            }`}
          >
            Tamu &amp; RSVP ({stats.total})
          </button>
          <button
            type="button"
            onClick={() => setTab("settings")}
            className={`rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
              tab === "settings"
                ? "bg-gradient-to-r from-[#c69a2f] to-[#edd58c] text-black"
                : "border border-white/10 bg-[#14171d] text-white/70 hover:text-white"
            }`}
          >
            Pengaturan Event &amp; PIN
          </button>
        </div>

        {tab === "guests" ? (
          <div className="space-y-5">
            {/* Stat Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl border border-[#c69a2f]/25 bg-[#14171d] p-4 text-center">
                <div className="font-display text-3xl font-bold text-white">
                  {stats.total}
                </div>
                <div className="mt-1 text-[10px] font-bold uppercase tracking-wider text-white/55">
                  Total Tamu
                </div>
              </div>
              <div className="rounded-2xl border border-emerald-500/25 bg-[#14171d] p-4 text-center">
                <div className="font-display text-3xl font-bold text-emerald-400">
                  {stats.hadir}
                </div>
                <div className="mt-1 text-[10px] font-bold uppercase tracking-wider text-white/55">
                  Akan Hadir
                </div>
              </div>
              <div className="rounded-2xl border border-rose-500/25 bg-[#14171d] p-4 text-center">
                <div className="font-display text-3xl font-bold text-rose-400">
                  {stats.tidakHadir}
                </div>
                <div className="mt-1 text-[10px] font-bold uppercase tracking-wider text-white/55">
                  Tidak Hadir
                </div>
              </div>
              <div className="rounded-2xl border border-[#c69a2f]/35 bg-[#14171d] p-4 text-center">
                <div className="font-display text-3xl font-bold text-[#edd58c]">
                  {stats.checkedIn}
                </div>
                <div className="mt-1 text-[10px] font-bold uppercase tracking-wider text-white/55">
                  Sudah Check-in
                </div>
              </div>
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#14171d] p-4">
              <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama, departemen, atau token..."
                  className="w-full sm:w-64 rounded-xl border border-[#c69a2f]/30 bg-black/50 px-3.5 py-2 text-xs text-white outline-none focus:border-[#edd58c]"
                />
                <select
                  value={filter}
                  onChange={(e) =>
                    setFilter(e.target.value as typeof filter)
                  }
                  className="rounded-xl border border-[#c69a2f]/30 bg-black/50 px-3 py-2 text-xs text-white outline-none focus:border-[#edd58c]"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="OPENED">Sudah Dibuka ({stats.opened})</option>
                  <option value="NOT_OPENED">Belum Dibuka ({stats.total - stats.opened})</option>
                  <option value="HADIR">Akan Hadir</option>
                  <option value="TIDAK_HADIR">Tidak Hadir</option>
                  <option value="MENUNGGU">Belum Konfirmasi</option>
                  <option value="CHECKED_IN">Sudah Check-in</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={exportCsv}
                  className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white/85 hover:bg-white/10"
                >
                  Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm((prev) => !prev)}
                  className="rounded-xl bg-gradient-to-r from-[#c69a2f] to-[#edd58c] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-black hover:brightness-110"
                >
                  {showAddForm ? "Tutup Form" : "+ Tambah Tamu"}
                </button>
              </div>
            </div>

            {/* Add Guest Form */}
            {showAddForm && (
              <form
                onSubmit={handleAddGuest}
                className="grid gap-3 sm:grid-cols-5 rounded-2xl border border-[#c69a2f]/35 bg-[#14171d] p-4"
              >
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Nama Lengkap *"
                  className="sm:col-span-2 rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-xs text-white outline-none focus:border-[#edd58c]"
                />
                <input
                  type="text"
                  value={newDept}
                  onChange={(e) => setNewDept(e.target.value)}
                  placeholder="Departemen / Unit"
                  className="rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-xs text-white outline-none focus:border-[#edd58c]"
                />
                <input
                  type="text"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="No. HP (opsional)"
                  className="rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-xs text-white outline-none focus:border-[#edd58c]"
                />
                <button
                  type="submit"
                  disabled={savingGuest}
                  className="rounded-xl bg-[#edd58c] px-4 py-2 text-xs font-bold text-black hover:brightness-110 disabled:opacity-60"
                >
                  {savingGuest ? "Menyimpan..." : "Simpan Tamu"}
                </button>
              </form>
            )}

            {/* Guests Table */}
            <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#14171d]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 bg-black/40 text-[10px] uppercase tracking-wider text-[#edd58c]">
                  <tr>
                    <th className="px-4 py-3">Tamu</th>
                    <th className="px-4 py-3">Token &amp; Link</th>
                    <th className="px-4 py-3">RSVP &amp; Ucapan</th>
                    <th className="px-4 py-3">Check-in</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filteredGuests.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-white/50 italic"
                      >
                        Tidak ada tamu yang cocok dengan filter.
                      </td>
                    </tr>
                  ) : (
                    filteredGuests.map((g) => {
                      const badge = badgeMap[g.attendance];
                      return (
                        <tr key={g.id} className="hover:bg-white/[0.02]">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-white">{g.name}</p>
                            <p className="text-[11px] text-white/55">
                              {g.department ?? "Umum"}
                              {g.accommodation ? ` • ${g.accommodation}` : ""}
                            </p>
                            <p className="mt-1 text-[10px]">
                              {g.firstOpenedAt ? (
                                <span className="inline-flex items-center gap-1 rounded bg-sky-500/15 px-1.5 py-0.5 text-sky-300">
                                  ✓ Dibuka {formatTimeId(g.firstOpenedAt)} ({g.openCount}x)
                                </span>
                              ) : (
                                <span className="inline-flex items-center rounded bg-white/5 px-1.5 py-0.5 text-white/45">
                                  Belum dibuka
                                </span>
                              )}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <code className="rounded bg-black/50 px-2 py-0.5 text-[11px] text-[#edd58c]">
                                {g.token}
                              </code>
                              <button
                                type="button"
                                onClick={() => copyInviteLink(g)}
                                className="rounded-lg border border-white/15 px-2 py-1 text-[10px] font-semibold text-white/80 hover:bg-white/10"
                              >
                                {copiedId === g.id ? "Tersalin!" : "Copy Link"}
                              </button>
                            </div>
                          </td>
                          <td className="px-4 py-3 max-w-xs">
                            <span
                              className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                            {g.wish && (
                              <p className="mt-1 line-clamp-2 text-[11px] text-white/70 italic">
                                &ldquo;{g.wish}&rdquo;
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1.5">
                              {CHECKIN_CATEGORIES.map((cat) => {
                                const claimed = Boolean(g.claims?.[cat]);
                                return (
                                  <button
                                    key={cat}
                                    type="button"
                                    title={
                                      claimed
                                        ? `Klik untuk Reopen QR ${CATEGORY_META[cat].shortLabel}`
                                        : `Klik untuk Check-in/Klaim manual ${CATEGORY_META[cat].shortLabel}`
                                    }
                                    onClick={() =>
                                      void handleGuestAction(
                                        g.id,
                                        claimed ? "reset_checkin" : "checkin",
                                        cat,
                                      )
                                    }
                                    className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold transition ${
                                      claimed
                                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-amber-500/20 hover:border-amber-400/50 hover:text-amber-200"
                                        : "border-white/15 bg-black/40 text-white/55 hover:border-[#c69a2f]/50 hover:text-[#edd58c]"
                                    }`}
                                  >
                                    {claimed ? "✓ " : "+ "}
                                    {CATEGORY_META[cat].shortLabel}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {g.token !== "demo" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleDeleteGuest(g.id, g.name)
                                  }
                                  className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[10px] font-semibold text-rose-300 hover:bg-rose-500/20"
                                >
                                  Hapus
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* Settings Tab */
          <form
            onSubmit={handleSaveEvent}
            className="rounded-3xl border border-[#c69a2f]/30 bg-[#14171d] p-5 sm:p-7 space-y-5"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#edd58c]">
                  Judul Acara
                </label>
                <input
                  type="text"
                  required
                  value={eventForm.title}
                  onChange={(e) =>
                    setEventForm((p) => ({ ...p, title: e.target.value }))
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-2.5 text-sm text-white outline-none focus:border-[#edd58c]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#edd58c]">
                  Subjudul / Tagline
                </label>
                <input
                  type="text"
                  value={eventForm.subtitle}
                  onChange={(e) =>
                    setEventForm((p) => ({ ...p, subtitle: e.target.value }))
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-2.5 text-sm text-white outline-none focus:border-[#edd58c]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#edd58c]">
                  Penyelenggara / Host
                </label>
                <input
                  type="text"
                  required
                  value={eventForm.hostNames}
                  onChange={(e) =>
                    setEventForm((p) => ({ ...p, hostNames: e.target.value }))
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-2.5 text-sm text-white outline-none focus:border-[#edd58c]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#edd58c]">
                  Tanggal &amp; Jam Acara (WIB)
                </label>
                <input
                  type="datetime-local"
                  required
                  value={eventForm.eventDateLocal}
                  onChange={(e) =>
                    setEventForm((p) => ({
                      ...p,
                      eventDateLocal: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-2.5 text-sm text-white outline-none focus:border-[#edd58c]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#edd58c]">
                  Nama Venue
                </label>
                <input
                  type="text"
                  value={eventForm.venue}
                  onChange={(e) =>
                    setEventForm((p) => ({ ...p, venue: e.target.value }))
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-2.5 text-sm text-white outline-none focus:border-[#edd58c]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#edd58c]">
                  PIN Scanner QR (4 Digit Angka)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="\d{4}"
                  maxLength={4}
                  required
                  value={eventForm.scannerPin}
                  onChange={(e) =>
                    setEventForm((p) => ({
                      ...p,
                      scannerPin: e.target.value.replace(/\D/g, "").slice(0, 4),
                    }))
                  }
                  className="w-full rounded-xl border border-[#c69a2f]/50 bg-black/60 px-4 py-2.5 font-mono text-lg tracking-[0.4em] text-[#edd58c] outline-none focus:border-[#edd58c]"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-[#edd58c]">
                Sesi QR yang Dibuka untuk Tamu (4 Sesi)
              </label>
              <div className="grid gap-2.5 sm:grid-cols-4">
                {CHECKIN_CATEGORIES.map((cat) => {
                  const enabled = eventForm.enabledQrCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => void handleToggleQrCategory(cat)}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                        enabled
                          ? "border-[#c69a2f] bg-[#c69a2f]/20 text-[#edd58c]"
                          : "border-white/15 bg-black/40 text-white/55 hover:text-white"
                      }`}
                    >
                      <span>{CATEGORY_META[cat].label}</span>
                      <span
                        className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          enabled
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-white/10 text-white/50"
                        }`}
                      >
                        {enabled ? "Buka" : "Tutup"}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-1.5 text-[11px] text-white/50">
                Hanya QR yang berstatus &ldquo;Buka&rdquo; yang muncul di undangan tamu &amp; dapat di-scan. Jangan lupa klik &ldquo;Simpan Pengaturan&rdquo;.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#edd58c]">
                Alamat Lengkap
              </label>
              <input
                type="text"
                value={eventForm.address}
                onChange={(e) =>
                  setEventForm((p) => ({ ...p, address: e.target.value }))
                }
                className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-2.5 text-sm text-white outline-none focus:border-[#edd58c]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#edd58c]">
                Quote / Sambutan
              </label>
              <textarea
                rows={3}
                value={eventForm.quote}
                onChange={(e) =>
                  setEventForm((p) => ({ ...p, quote: e.target.value }))
                }
                className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-2.5 text-sm text-white outline-none focus:border-[#edd58c]"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingEvent}
                className="rounded-xl bg-gradient-to-r from-[#c69a2f] via-[#edd58c] to-[#917c52] px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-black shadow-lg hover:brightness-110 disabled:opacity-60"
              >
                {savingEvent ? "Menyimpan..." : "Simpan Pengaturan"}
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
