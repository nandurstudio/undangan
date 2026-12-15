"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import confetti from "canvas-confetti";
import {
  ArrowLeft,
  ArrowUpDown,
  Award,
  ChevronLeft,
  ChevronRight,
  Download,
  Gift,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  Unlock,
  Users,
  X,
} from "lucide-react";

import { DoorprizeSphere } from "@/components/doorprize/DoorprizeSphere";
import { CandidateGuest, DoorprizeGridDraw } from "@/components/doorprize/DoorprizeGridDraw";

interface WinnerGuest {
  id: string;
  name: string;
  nik: string | null;
  department: string | null;
}

interface DoorprizeWinner {
  id: string;
  wonAt: string;
  claimedAt: string | null;
  claimedBy: string | null;
  doorprize: { id: string; description: string };
  guest: WinnerGuest;
}

interface DoorprizeItem {
  id: string;
  description: string;
  jumlah: number;
  image: string | null;
  isClosed: boolean;
  sortOrder: number;
  _count: { winners: number };
}

type EligibleMode = "ALL" | "CHECKED_IN" | "RSVP_HADIR";

export default function AdminDoorprizePage() {
  const router = useRouter();
  const [eventTitle, setEventTitle] = useState("KNGREAT 2026");
  const [doorprizes, setDoorprizes] = useState<DoorprizeItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>("ALL");
  const [isLocked, setIsLocked] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Server-side winners pagination & sorting
  const [winners, setWinners] = useState<DoorprizeWinner[]>([]);
  const [winnersTotal, setWinnersTotal] = useState(0);
  const [winnersPage, setWinnersPage] = useState(1);
  const [winnersTotalPages, setWinnersTotalPages] = useState(1);
  const [winnersLoading, setWinnersLoading] = useState(false);
  const [winnerSearch, setWinnerSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortBy, setSortBy] = useState<
    "wonAt" | "nik" | "name" | "department" | "doorprize" | "claimedAt"
  >("wonAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const winnersLimit = 20;

  // Add/Edit modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<DoorprizeItem | null>(null);
  const [description, setDescription] = useState("");
  const [jumlah, setJumlah] = useState(1);
  const [saving, setSaving] = useState(false);

  // Draw modal
  const [drawOpen, setDrawOpen] = useState(false);
  const [preferredMode, setPreferredMode] = useState<"AUTO" | "GRID" | "SPHERE">("AUTO");
  const [drawMode, setDrawMode] = useState<"GRID" | "SPHERE">("SPHERE");
  const [drawTargetCount, setDrawTargetCount] = useState(1);
  const [spinning, setSpinning] = useState(false);
  const [eligibleMode, setEligibleMode] = useState<EligibleMode>("ALL");
  const [durationPreset, setDurationPreset] = useState<"3" | "5" | "10" | "custom">("5");
  const [customSeconds, setCustomSeconds] = useState(7);
  const [candidates, setCandidates] = useState<CandidateGuest[]>([]);
  const [drawnWinners, setDrawnWinners] = useState<WinnerGuest[]>([]);
  const [sessionWinners, setSessionWinners] = useState<WinnerGuest[]>([]);
  const [revealPhase, setRevealPhase] = useState<
    "idle" | "ball_flying" | "winner_center" | "winner_fadeout" | "winner_docked"
  >("idle");
  const [drawError, setDrawError] = useState<string | null>(null);
  const [jamCount, setJamCount] = useState(0);

  // Styled Confirm / Alert Modal (no native alert/confirm)
  const [dialogState, setDialogState] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    variant?: "danger" | "info";
    onConfirm?: () => Promise<void> | void;
  }>({ open: false, title: "", message: "" });
  const [dialogBusy, setDialogBusy] = useState(false);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(winnerSearch);
      setWinnersPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [winnerSearch]);

  const fetchDoorprizes = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/doorprizes");
      const data = await res.json();
      if (res.status === 401) {
        router.replace("/admin");
        return;
      }
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Gagal memuat data doorprize.");
        return;
      }
      setError(null);
      if (data.eventTitle) setEventTitle(data.eventTitle);
      setDoorprizes(data.doorprizes);
      setSelectedId((prev) =>
        prev && data.doorprizes.some((d: DoorprizeItem) => d.id === prev)
          ? prev
          : data.doorprizes[0]?.id ?? null,
      );
    } catch {
      setError("Terjadi kesalahan jaringan.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    let cancelled = false;
    async function loadInitial() {
      try {
        const res = await fetch("/api/admin/doorprizes");
        const data = await res.json();
        if (cancelled) return;
        if (res.status === 401) {
          router.replace("/admin");
          return;
        }
        if (!res.ok || !data.ok) {
          setError(data.error ?? "Gagal memuat data doorprize.");
          return;
        }
        setError(null);
        if (data.eventTitle) setEventTitle(data.eventTitle);
        setDoorprizes(data.doorprizes);
        setSelectedId((prev) =>
          prev && data.doorprizes.some((d: DoorprizeItem) => d.id === prev)
            ? prev
            : data.doorprizes[0]?.id ?? null,
        );
      } catch {
        if (!cancelled) setError("Terjadi kesalahan jaringan.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadInitial();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const fetchWinners = useCallback(
    async (
      doorprizeId: string,
      page: number,
      search: string,
      sBy = sortBy,
      sDir = sortDir,
    ) => {
      setWinnersLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(winnersLimit),
          sortBy: sBy,
          sortDir: sDir,
          ...(search ? { search } : {}),
        });
        const res = await fetch(`/api/admin/doorprizes/${doorprizeId}/winners?${params}`);
        const data = await res.json();
        if (res.ok && data.ok) {
          setWinners(data.winners);
          setWinnersTotal(data.total);
          setWinnersTotalPages(data.totalPages);
        }
      } finally {
        setWinnersLoading(false);
      }
    },
    [sortBy, sortDir],
  );

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    async function loadWinners() {
      try {
        const params = new URLSearchParams({
          page: String(winnersPage),
          limit: String(winnersLimit),
          sortBy,
          sortDir,
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
        });
        const res = await fetch(`/api/admin/doorprizes/${selectedId}/winners?${params}`);
        const data = await res.json();
        if (!cancelled && res.ok && data.ok) {
          setWinners(data.winners);
          setWinnersTotal(data.total);
          setWinnersTotalPages(data.totalPages);
        }
      } finally {
        if (!cancelled) setWinnersLoading(false);
      }
    }
    void loadWinners();
    return () => {
      cancelled = true;
    };
  }, [selectedId, winnersPage, debouncedSearch, sortBy, sortDir]);

  const handleSort = (col: typeof sortBy) => {
    if (sortBy === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortDir("asc");
    }
    setWinnersPage(1);
  };

  const selected = useMemo(
    () => doorprizes.find((d) => d.id === selectedId) ?? null,
    [doorprizes, selectedId],
  );

  const remainingToDraw = selected ? Math.max(0, selected.jumlah - selected._count.winners) : 0;

  function openAddModal() {
    setEditingItem(null);
    setDescription("");
    setJumlah(1);
    setFormOpen(true);
  }

  function openEditModal(item: DoorprizeItem) {
    setEditingItem(item);
    setDescription(item.description);
    setJumlah(item.jumlah);
    setFormOpen(true);
  }

  async function handleSaveForm(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingItem
        ? `/api/admin/doorprizes/${editingItem.id}`
        : "/api/admin/doorprizes";
      const method = editingItem ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description, jumlah }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setDialogState({
          open: true,
          title: "Gagal Menyimpan",
          message: data.error ?? "Gagal menyimpan doorprize.",
          variant: "info",
        });
        return;
      }
      setFormOpen(false);
      await fetchDoorprizes();
      if (data.doorprize?.id) {
        setSelectedId(data.doorprize.id);
      }
    } finally {
      setSaving(false);
    }
  }

  function handleDelete(item: DoorprizeItem) {
    setDialogState({
      open: true,
      title: "Hapus Doorprize",
      message: `Yakin ingin menghapus "${item.description}"?`,
      confirmLabel: "Ya, Hapus",
      variant: "danger",
      onConfirm: async () => {
        const res = await fetch(`/api/admin/doorprizes/${item.id}`, {
          method: "DELETE",
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setDialogState({
            open: true,
            title: "Gagal Menghapus",
            message: data.error ?? "Gagal menghapus doorprize.",
            variant: "info",
          });
          return;
        }
        await fetchDoorprizes();
      },
    });
  }

  async function openDrawModal() {
    if (!selected) return;
    const count = Math.max(1, remainingToDraw);
    const mode =
      preferredMode === "AUTO" ? (count > 1 ? "GRID" : "SPHERE") : preferredMode;
    setDrawMode(mode);
    setDrawTargetCount(count);
    setDrawnWinners([]);
    setSessionWinners([]);
    setRevealPhase("idle");
    setDrawError(null);
    setJamCount(0);
    setSpinning(false);
    setDrawOpen(true);

    // Preload candidates for grid animation
    if (mode === "GRID") {
      const res = await fetch(
        `/api/admin/doorprizes/${selected.id}/eligible?eligibleMode=${eligibleMode}`,
      );
      const data = await res.json();
      if (res.ok && data.ok) {
        setCandidates(data.guests ?? []);
      }
    }
  }

  async function handleEligibleModeChange(mode: EligibleMode) {
    setEligibleMode(mode);
    if (!selected || drawMode !== "GRID") return;
    const res = await fetch(
      `/api/admin/doorprizes/${selected.id}/eligible?eligibleMode=${mode}`,
    );
    const data = await res.json();
    if (res.ok && data.ok) {
      setCandidates(data.guests ?? []);
    }
  }

  async function handleStartDraw() {
    if (!selected || spinning || remainingToDraw <= 0 || sessionWinners.length >= drawTargetCount) {
      return;
    }
    setSpinning(true);
    setDrawError(null);
    setDrawnWinners([]);

    const durationMs =
      (durationPreset === "custom" ? Math.max(1, customSeconds) : Number(durationPreset)) * 1000;

    try {
      const [res] = await Promise.all([
        fetch(`/api/admin/doorprizes/${selected.id}/draw`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            eligibleMode,
            ...(drawMode === "SPHERE" ? { drawCount: 1 } : {}),
          }),
        }),
        new Promise((resolve) => setTimeout(resolve, durationMs)),
      ]);
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setDrawError(data.error ?? "Gagal mengundi pemenang.");
        setSpinning(false);
        return;
      }

      setSpinning(false);
      const newlyDrawn: WinnerGuest[] = data.newWinners ?? [];
      setDrawnWinners(newlyDrawn);

      if (drawMode === "SPHERE") {
        // Wait 450ms for balls inside glass globe to fall down before dropping winner ball
        setTimeout(() => {
          setSessionWinners((prev) => [...prev, ...newlyDrawn]);
          setRevealPhase("ball_flying");
        }, 450);
        setTimeout(() => {
          setRevealPhase("winner_center");
          confetti({
            particleCount: 140,
            spread: 90,
            origin: { y: 0.55 },
          });
        }, 1250);
        setTimeout(() => {
          setRevealPhase("winner_fadeout");
        }, 2750);
        setTimeout(() => {
          setRevealPhase("winner_docked");
        }, 3200);
      } else {
        setSessionWinners((prev) => [...prev, ...newlyDrawn]);
        setRevealPhase("winner_docked");
        confetti({
          particleCount: 140,
          spread: 90,
          origin: { y: 0.6 },
        });
      }

      await fetchDoorprizes();
      await fetchWinners(selected.id, 1, debouncedSearch);
      setWinnersPage(1);
    } catch {
      setDrawError("Terjadi kesalahan jaringan saat mengundi.");
      setSpinning(false);
    }
  }

  function handleResetAll() {
    if (!selected) return;
    const targetId = selected.id;
    setDialogState({
      open: true,
      title: "Reset Semua Pemenang",
      message: `Reset semua pemenang untuk "${selected.description}"? Tindakan ini tidak bisa dibatalkan.`,
      confirmLabel: "Ya, Reset Semua",
      variant: "danger",
      onConfirm: async () => {
        const res = await fetch(`/api/admin/doorprizes/${targetId}/reset`, {
          method: "POST",
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setDialogState({
            open: true,
            title: "Gagal Mereset",
            message: data.error ?? "Gagal mereset pemenang.",
            variant: "info",
          });
          return;
        }
        await fetchDoorprizes();
        await fetchWinners(targetId, 1, debouncedSearch);
        setWinnersPage(1);
      },
    });
  }

  function handleResetSingle(winner: DoorprizeWinner) {
    if (!selected) return;
    const targetId = selected.id;
    setDialogState({
      open: true,
      title: "Reset Pemenang Satuan",
      message: `Reset pemenang "${winner.guest.name}"?`,
      confirmLabel: "Ya, Reset",
      variant: "danger",
      onConfirm: async () => {
        const res = await fetch(
          `/api/admin/doorprizes/${targetId}/winners/${winner.id}`,
          { method: "DELETE" },
        );
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setDialogState({
            open: true,
            title: "Gagal Mereset",
            message: data.error ?? "Gagal mereset pemenang satuan.",
            variant: "info",
          });
          return;
        }
        await fetchDoorprizes();
        await fetchWinners(targetId, winnersPage, debouncedSearch);
      },
    });
  }

  async function handleExportCsv() {
    if (!selected || winnersTotal === 0) return;
    const res = await fetch(
      `/api/admin/doorprizes/${selected.id}/winners?page=1&limit=500`,
    );
    const data = await res.json();
    if (!res.ok || !data.ok) return;

    const allWinners: DoorprizeWinner[] = data.winners ?? [];
    const rows = [
      ["Urutan", "NIK", "Nama", "Department", "Hadiah"],
      ...allWinners.map((w, idx) => [
        String(idx + 1),
        w.guest.nik ?? "-",
        w.guest.name,
        w.guest.department ?? "-",
        selected.description,
      ]),
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pemenang-${selected.description.toLowerCase().replace(/\s+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#070b14] text-white">
      <header className="border-b border-white/10 bg-[#0b1020]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-3 sm:px-6 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Link
              href="/admin"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-white/80 hover:border-amber-300/40 hover:text-amber-200 sm:gap-1.5 sm:px-3 sm:text-xs"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Admin
            </Link>
            <div className="flex min-w-0 items-center gap-2">
              <Trophy className="h-4 w-4 shrink-0 text-amber-300 sm:h-5 sm:w-5" />
              <div className="min-w-0">
                <h1 className="truncate text-sm font-semibold tracking-tight text-white sm:text-lg">
                  Doorprize &amp; Undian
                </h1>
                <p className="truncate text-[10px] text-white/50 sm:text-[11px]">
                  {eventTitle}
                </p>
              </div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setIsLocked((v) => !v)}
              title={
                isLocked
                  ? "Event selesai: tombol Tambah, Hapus, & Reset terkunci. Klik untuk membuka."
                  : "Mode edit terbuka. Klik untuk mengunci kembali."
              }
              className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold whitespace-nowrap transition sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs ${
                isLocked
                  ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                  : "border-red-400/40 bg-red-500/15 text-red-300 hover:bg-red-500/25"
              }`}
            >
              {isLocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
              {isLocked ? "Terkunci" : "Mode Edit"}
            </button>
            <button
              onClick={openAddModal}
              disabled={isLocked}
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-amber-400 px-2.5 text-[11px] font-semibold text-slate-950 whitespace-nowrap shadow-lg shadow-amber-500/20 hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40 sm:h-9 sm:gap-1.5 sm:px-3.5 sm:text-xs"
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Tambah
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {error && (
          <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-16 text-center text-sm text-white/50">
            Memuat data doorprize...
          </div>
        ) : doorprizes.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-12 text-center">
            <Gift className="mx-auto mb-3 h-10 w-10 text-amber-300/70" />
            <p className="text-white/70">Belum ada hadiah doorprize.</p>
            <button
              onClick={openAddModal}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-300"
            >
              <Plus className="h-4 w-4" />
              Tambah Hadiah Pertama
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Mobile compact dropdown */}
            <div className="lg:hidden">
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-amber-300/80">
                Pilih Kategori Hadiah
              </label>
              <select
                value={selectedId ?? ""}
                onChange={(e) => {
                  setSelectedId(e.target.value);
                  setWinnersPage(1);
                }}
                className="w-full rounded-xl border border-amber-400/30 bg-[#0f172a] px-3 py-2.5 text-xs font-medium text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="ALL" className="bg-[#0f172a] text-amber-300">
                  ★ All — Semua Pemenang
                </option>
                {doorprizes.map((item, idx) => (
                  <option key={item.id} value={item.id} className="bg-[#0f172a] text-white">
                    #{idx + 1} · {item.description} ({item._count.winners}/{item.jumlah})
                  </option>
                ))}
              </select>
            </div>

            {/* Desktop Sidebar list */}
            <aside className="hidden max-h-[78vh] space-y-2 overflow-y-auto pr-1 lg:col-span-4 lg:block">
              <div
                onClick={() => {
                  setSelectedId("ALL");
                  setWinnersPage(1);
                }}
                className={`cursor-pointer rounded-xl border p-3.5 transition ${
                  selectedId === "ALL"
                    ? "border-amber-400/70 bg-gradient-to-br from-amber-500/15 via-white/[0.04] to-transparent shadow-lg shadow-amber-500/5"
                    : "border-white/10 bg-white/[0.03] hover:border-white/20"
                }`}
              >
                <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-300/80">
                  Semua Kategori
                </span>
                <h3 className="mt-0.5 text-sm font-semibold text-white">
                  All — Semua Pemenang
                </h3>
                <p className="mt-1 text-xs text-white/50">
                  Total Terpilih:{" "}
                  {doorprizes.reduce((acc, d) => acc + d._count.winners, 0)} pemenang
                </p>
              </div>
              {doorprizes.map((item, index) => {
                const isSelected = item.id === selected?.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      setSelectedId(item.id);
                      setWinnersPage(1);
                    }}
                    className={`cursor-pointer rounded-xl border p-3.5 transition ${
                      isSelected
                        ? "border-amber-400/70 bg-gradient-to-br from-amber-500/15 via-white/[0.04] to-transparent shadow-lg shadow-amber-500/5"
                        : "border-white/10 bg-white/[0.03] hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-300/80">
                          Urutan #{index + 1}
                        </span>
                        <h3 className="mt-0.5 text-sm font-medium text-white">
                          {item.description}
                        </h3>
                        <p className="mt-1 text-xs text-white/50">
                          Kuota: {item.jumlah} · Terpilih: {item._count.winners}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          item.isClosed
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-amber-400/15 text-amber-300"
                        }`}
                      >
                        {item.isClosed ? "Ditutup" : "Terbuka"}
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        disabled={isLocked}
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal(item);
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] text-white/70 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        disabled={isLocked}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(item);
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-red-500/20 bg-red-500/10 px-2 py-1 text-[11px] text-red-300 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <Trash2 className="h-3 w-3" />
                        Hapus
                      </button>
                    </div>
                  </div>
                );
              })}
            </aside>

            {/* Detail & Winners */}
            {(selected || selectedId === "ALL") && (
              <section className="space-y-5 lg:col-span-8">
                {selected ? (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex items-center gap-2">
                          <Award className="h-5 w-5 text-amber-300" />
                          <h2 className="text-lg font-semibold text-white">
                            {selected.description}
                          </h2>
                        </div>
                        <p className="mt-1 text-xs text-white/60">
                          Kuota: <span className="font-semibold text-white">{selected.jumlah}</span> ·
                          Terpilih:{" "}
                          <span className="font-semibold text-amber-300">
                            {selected._count.winners}
                          </span>{" "}
                          · Sisa:{" "}
                          <span className="font-semibold text-emerald-300">
                            {remainingToDraw}
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {remainingToDraw > 0 && (
                          <>
                            <div className="inline-flex rounded-lg border border-white/10 bg-white/[0.04] p-0.5 text-xs">
                              <button
                                type="button"
                                onClick={() => setPreferredMode("SPHERE")}
                                className={`rounded-md px-2.5 py-1.5 font-medium transition ${
                                  (preferredMode === "AUTO" ? remainingToDraw === 1 : preferredMode === "SPHERE")
                                    ? "bg-amber-400 text-slate-950 shadow"
                                    : "text-white/60 hover:text-white"
                                }`}
                              >
                                Glass Ball
                              </button>
                              <button
                                type="button"
                                onClick={() => setPreferredMode("GRID")}
                                className={`rounded-md px-2.5 py-1.5 font-medium transition ${
                                  (preferredMode === "AUTO" ? remainingToDraw > 1 : preferredMode === "GRID")
                                    ? "bg-amber-400 text-slate-950 shadow"
                                    : "text-white/60 hover:text-white"
                                }`}
                              >
                                Grid
                              </button>
                            </div>
                            <button
                              onClick={openDrawModal}
                              disabled={isLocked}
                              className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 shadow-lg shadow-amber-500/20 hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Sparkles className="h-4 w-4" />
                              Cari Pemenang ({remainingToDraw})
                            </button>
                          </>
                        )}
                        {selected._count.winners > 0 && (
                          <button
                            onClick={handleResetAll}
                            disabled={isLocked}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-medium text-red-300 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Reset Semua
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                    <div className="flex items-center gap-2">
                      <Award className="h-5 w-5 text-amber-300" />
                      <h2 className="text-lg font-semibold text-white">
                        Semua Pemenang Doorprize
                      </h2>
                    </div>
                    <p className="mt-1 text-xs text-white/60">
                      Menampilkan seluruh pemenang dari semua kategori hadiah ({winnersTotal} pemenang).
                    </p>
                  </div>
                )}

                {/* Winners Table (Server-side Paging) */}
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                  <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                      <Users className="h-4 w-4 text-amber-300" />
                      Daftar Pemenang ({winnersTotal})
                    </h3>
                    <div className="flex min-w-0 items-center gap-2">
                      <div className="relative min-w-0 flex-1">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/40" />
                        <input
                          type="text"
                          placeholder="Cari nama, NIK, dept..."
                          value={winnerSearch}
                          onChange={(e) => setWinnerSearch(e.target.value)}
                          className="w-full min-w-0 rounded-lg border border-white/10 bg-white/[0.04] py-1.5 pl-8 pr-3 text-xs text-white placeholder-white/40 focus:border-amber-400/60 focus:outline-none"
                        />
                      </div>
                      {winnersTotal > 0 && (
                        <button
                          onClick={handleExportCsv}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-white/80 whitespace-nowrap hover:border-amber-300/40 hover:text-amber-200"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Export CSV
                        </button>
                      )}
                    </div>
                  </div>

                  {winnersLoading ? (
                    <p className="py-10 text-center text-xs text-white/50">
                      Memuat daftar pemenang...
                    </p>
                  ) : winners.length === 0 ? (
                    <p className="py-10 text-center text-xs text-white/50">
                      Belum ada pemenang untuk hadiah ini.
                    </p>
                  ) : (
                    <>
                      {/* Desktop Table */}
                      <div className="hidden overflow-x-auto md:block">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-white/50">
                              <th className="py-2.5 pr-3">
                                <button
                                  type="button"
                                  onClick={() => handleSort("wonAt")}
                                  className="inline-flex items-center gap-1 hover:text-amber-300"
                                >
                                  Urutan <ArrowUpDown className="h-3 w-3" />
                                </button>
                              </th>
                              <th className="py-2.5 pr-3">
                                <button
                                  type="button"
                                  onClick={() => handleSort("nik")}
                                  className="inline-flex items-center gap-1 hover:text-amber-300"
                                >
                                  NIK <ArrowUpDown className="h-3 w-3" />
                                </button>
                              </th>
                              <th className="py-2.5 pr-3">
                                <button
                                  type="button"
                                  onClick={() => handleSort("name")}
                                  className="inline-flex items-center gap-1 hover:text-amber-300"
                                >
                                  NAMA <ArrowUpDown className="h-3 w-3" />
                                </button>
                              </th>
                              <th className="py-2.5 pr-3">
                                <button
                                  type="button"
                                  onClick={() => handleSort("department")}
                                  className="inline-flex items-center gap-1 hover:text-amber-300"
                                >
                                  Department <ArrowUpDown className="h-3 w-3" />
                                </button>
                              </th>
                              <th className="py-2.5 pr-3">
                                <button
                                  type="button"
                                  onClick={() => handleSort("doorprize")}
                                  className="inline-flex items-center gap-1 hover:text-amber-300"
                                >
                                  Hadiah <ArrowUpDown className="h-3 w-3" />
                                </button>
                              </th>
                              <th className="py-2.5 pr-3">
                                <button
                                  type="button"
                                  onClick={() => handleSort("claimedAt")}
                                  className="inline-flex items-center gap-1 hover:text-amber-300"
                                >
                                  Status Ambil <ArrowUpDown className="h-3 w-3" />
                                </button>
                              </th>
                              <th className="py-2.5 text-right">Aksi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/[0.06]">
                            {winners.map((w, idx) => {
                              const rowNumber = (winnersPage - 1) * winnersLimit + idx + 1;
                              return (
                                <tr key={w.id} className="hover:bg-white/[0.03]">
                                  <td className="py-2.5 pr-3 font-mono text-amber-300">
                                    #{rowNumber}
                                  </td>
                                  <td className="py-2.5 pr-3 font-mono text-white/75">
                                    {w.guest.nik ?? "-"}
                                  </td>
                                  <td className="py-2.5 pr-3 font-medium text-white">
                                    {w.guest.name}
                                  </td>
                                  <td className="py-2.5 pr-3 text-white/70">
                                    {w.guest.department ?? "-"}
                                  </td>
                                  <td className="py-2.5 pr-3 text-white/70">
                                    {w.doorprize.description}
                                  </td>
                                  <td className="py-2.5 pr-3">
                                    <span
                                      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                        w.claimedAt
                                          ? "border border-emerald-400/40 bg-emerald-500/20 text-emerald-300"
                                          : "border border-white/15 bg-white/[0.06] text-white/60"
                                      }`}
                                    >
                                      {w.claimedAt ? "✓ Sudah Diambil" : "Belum Diambil"}
                                    </span>
                                    {w.claimedAt && (
                                      <p className="mt-1 text-[10px] text-white/50">
                                        {new Date(w.claimedAt).toLocaleString("id-ID", {
                                          day: "2-digit",
                                          month: "short",
                                          hour: "2-digit",
                                          minute: "2-digit",
                                        })}{" "}
                                        · {w.claimedBy ?? "Admin"}
                                      </p>
                                    )}
                                  </td>
                                  <td className="py-2.5 text-right">
                                    <div className="inline-flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          const nextClaimed = !w.claimedAt;
                                          const res = await fetch(
                                            `/api/admin/doorprizes/${w.doorprize.id}/winners/${w.id}`,
                                            {
                                              method: "PATCH",
                                              headers: { "Content-Type": "application/json" },
                                              body: JSON.stringify({ claimed: nextClaimed }),
                                            },
                                          );
                                          if (res.ok && selectedId) {
                                            await fetchWinners(selectedId, winnersPage, debouncedSearch);
                                          }
                                        }}
                                        className={`inline-flex h-7 items-center rounded-lg border px-2.5 text-[11px] font-medium whitespace-nowrap transition ${
                                          w.claimedAt
                                            ? "border-white/15 bg-white/[0.04] text-white/65 hover:bg-white/10"
                                            : "border-emerald-500/35 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                                        }`}
                                      >
                                        {w.claimedAt ? "Batalkan" : "Tandai Diambil"}
                                      </button>
                                      <button
                                        disabled={isLocked}
                                        onClick={() => handleResetSingle(w)}
                                        title="Reset pemenang ini"
                                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-red-500/25 bg-red-500/10 px-2.5 text-[11px] text-red-300 whitespace-nowrap hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-35"
                                      >
                                        <RotateCcw className="h-3 w-3" />
                                        Reset
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile Card List */}
                      <div className="divide-y divide-white/10 md:hidden">
                        {winners.map((w, idx) => {
                          const rowNumber = (winnersPage - 1) * winnersLimit + idx + 1;
                          return (
                            <div key={w.id} className="space-y-2 py-3.5">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono text-[11px] font-semibold text-amber-300">
                                      #{rowNumber}
                                    </span>
                                    <span className="font-mono text-[11px] text-white/60">
                                      {w.guest.nik ?? "-"}
                                    </span>
                                  </div>
                                  <p className="mt-0.5 text-sm font-semibold text-white">
                                    {w.guest.name}
                                  </p>
                                  <p className="text-xs text-white/60">
                                    {w.guest.department ?? "-"}
                                  </p>
                                </div>
                                <span
                                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                                    w.claimedAt
                                      ? "border border-emerald-400/40 bg-emerald-500/20 text-emerald-300"
                                      : "border border-white/15 bg-white/[0.06] text-white/60"
                                  }`}
                                >
                                  {w.claimedAt ? "✓ Sudah Diambil" : "Belum Diambil"}
                                </span>
                              </div>

                              <p className="text-xs font-medium text-amber-200/90">
                                {w.doorprize.description}
                              </p>

                              {w.claimedAt && (
                                <p className="text-[11px] text-white/50">
                                  Diambil:{" "}
                                  {new Date(w.claimedAt).toLocaleString("id-ID", {
                                    day: "2-digit",
                                    month: "short",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}{" "}
                                  · {w.claimedBy ?? "Admin"}
                                </p>
                              )}

                              <div className="flex items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const nextClaimed = !w.claimedAt;
                                    const res = await fetch(
                                      `/api/admin/doorprizes/${w.doorprize.id}/winners/${w.id}`,
                                      {
                                        method: "PATCH",
                                        headers: { "Content-Type": "application/json" },
                                        body: JSON.stringify({ claimed: nextClaimed }),
                                      },
                                    );
                                    if (res.ok && selectedId) {
                                      await fetchWinners(selectedId, winnersPage, debouncedSearch);
                                    }
                                  }}
                                  className={`flex-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                                    w.claimedAt
                                      ? "border-white/15 bg-white/[0.04] text-white/70 hover:bg-white/10"
                                      : "border-emerald-500/35 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                                  }`}
                                >
                                  {w.claimedAt ? "Batalkan" : "Tandai Diambil"}
                                </button>
                                <button
                                  disabled={isLocked}
                                  onClick={() => handleResetSingle(w)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-35"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  Reset
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Server-side Pagination Controls */}
                      <div className="mt-4 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px] font-normal text-white/45 sm:flex-row">
                        <span>
                          Halaman {winnersPage} dari {winnersTotalPages} ({winnersTotal} pemenang)
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            disabled={winnersPage <= 1}
                            onClick={() => setWinnersPage((p) => Math.max(1, p - 1))}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-white/80 hover:bg-white/10 disabled:opacity-40"
                          >
                            <ChevronLeft className="h-3.5 w-3.5" />
                            Prev
                          </button>
                          <button
                            disabled={winnersPage >= winnersTotalPages}
                            onClick={() =>
                              setWinnersPage((p) => Math.min(winnersTotalPages, p + 1))
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-white/80 hover:bg-white/10 disabled:opacity-40"
                          >
                            Next
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {/* Add/Edit Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0b1020] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">
                {editingItem ? "Edit Doorprize" : "Tambah Doorprize"}
              </h3>
              <button
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1 text-white/50 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveForm} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs text-white/70">Nama / Deskripsi Hadiah</label>
                <input
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Contoh: Voucher Indomaret 50.000"
                  className="w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-amber-400/60 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-white/70">Jumlah Pemenang</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  required
                  disabled={Boolean(editingItem?.isClosed)}
                  value={jumlah}
                  onChange={(e) => setJumlah(Number(e.target.value))}
                  className="w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white focus:border-amber-400/60 focus:outline-none disabled:cursor-not-allowed disabled:opacity-45"
                />
                {editingItem?.isClosed && (
                  <p className="mt-1 text-[11px] text-amber-300/75">
                    Kuota terkunci karena undian sudah ditutup. Nama hadiah tetap bisa diubah.
                  </p>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-lg border border-white/10 px-4 py-2 text-xs text-white/70 hover:bg-white/5"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Draw Modal: Sphere (1 winner) or Full-Screen Grid (>1 winners) */}
      {drawOpen && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-md sm:p-6">
          <div
            className={`w-full rounded-2xl border border-amber-400/30 bg-[#0b1020] p-5 shadow-2xl ${
              drawMode === "GRID" ? "max-w-7xl" : "max-w-xl"
            }`}
          >
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-amber-400/60 bg-gradient-to-br from-amber-500/25 via-amber-500/10 to-transparent shadow-[0_0_28px_rgba(245,158,11,0.45)] sm:h-24 sm:w-24">
                  {selected.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selected.image}
                      alt={selected.description}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Gift className="h-10 w-10 text-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.7)]" />
                  )}
                </div>
                <div>
                  <h3 className="font-serif text-xl font-bold tracking-wide text-amber-300 sm:text-2xl">
                    {selected.description}
                  </h3>
                  <p className="mt-1 text-xs text-white/60">
                    QTY Hadiah: <span className="font-semibold text-white">{drawTargetCount}</span>{" "}
                    · {drawMode === "GRID" ? "Mode Grid Acak" : "Mode Bola Biliar"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => !spinning && setDrawOpen(false)}
                disabled={spinning}
                className="rounded-lg p-1.5 text-white/50 hover:bg-white/10 hover:text-white disabled:opacity-40"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-col items-center gap-5">
              {drawMode === "GRID" ? (
                <DoorprizeGridDraw
                  candidates={candidates}
                  spinning={spinning}
                  winners={drawnWinners}
                  drawCount={drawTargetCount}
                />
              ) : (
                <>
                <div className="relative flex w-full flex-col items-center">
                  <DoorprizeSphere
                    spinning={spinning}
                    droppedCount={Math.max(selected._count.winners, sessionWinners.length)}
                    isQuotaFull={remainingToDraw <= 0 || sessionWinners.length >= drawTargetCount}
                    size={320}
                    topRightSlot={
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          disabled={spinning}
                          value={eligibleMode}
                          onChange={(e) => handleEligibleModeChange(e.target.value as EligibleMode)}
                          className="rounded-lg border border-amber-400/30 bg-[#0f172a] px-3 py-1.5 text-xs font-medium text-amber-100 shadow-sm focus:border-amber-400 focus:outline-none disabled:opacity-50"
                        >
                          <option value="ALL" className="bg-[#0f172a] text-white">
                            Semua Tamu (Belum Menang)
                          </option>
                          <option value="CHECKED_IN" className="bg-[#0f172a] text-white">
                            Sudah Check-in Absensi
                          </option>
                          <option value="RSVP_HADIR" className="bg-[#0f172a] text-white">
                            RSVP Hadir
                          </option>
                        </select>

                        <select
                          disabled={spinning}
                          value={durationPreset}
                          onChange={(e) =>
                            setDurationPreset(e.target.value as "3" | "5" | "10" | "custom")
                          }
                          className="rounded-lg border border-amber-400/30 bg-[#0f172a] px-2.5 py-1.5 text-xs font-medium text-amber-200 shadow-sm focus:border-amber-400 focus:outline-none disabled:opacity-50"
                        >
                          <option value="3" className="bg-[#0f172a] text-white">
                            ⏱ 3s
                          </option>
                          <option value="5" className="bg-[#0f172a] text-white">
                            ⏱ 5s
                          </option>
                          <option value="10" className="bg-[#0f172a] text-white">
                            ⏱ 10s
                          </option>
                          <option value="custom" className="bg-[#0f172a] text-white">
                            ⏱ Custom
                          </option>
                        </select>

                        {durationPreset === "custom" && (
                          <input
                            type="number"
                            min={1}
                            max={60}
                            disabled={spinning}
                            value={customSeconds}
                            onChange={(e) => setCustomSeconds(Number(e.target.value))}
                            className="w-16 rounded-lg border border-amber-400/30 bg-[#0f172a] px-2 py-1.5 text-xs text-amber-100 focus:border-amber-400 focus:outline-none"
                          />
                        )}
                      </div>
                    }
                    onPullLever={handleStartDraw}
                    onJamLever={() => {
                      const nextCount = jamCount + 1;
                      setJamCount(nextCount);
                      if (nextCount < 3) return;
                      setJamCount(0);
                      // Delay prompt slightly so yellow spark cinematic plays first
                      setTimeout(() => {
                        setDialogState({
                          open: true,
                          title: "Undian Sudah Terpenuhi",
                          message: `Kuota pemenang untuk "${selected.description}" sudah penuh. Apakah Anda ingin mereset pemenang untuk mengundi ulang?`,
                          confirmLabel: "Ya, Reset Pemenang",
                          variant: "danger",
                          onConfirm: async () => {
                            const res = await fetch(`/api/admin/doorprizes/${selected.id}/reset`, {
                              method: "POST",
                            });
                            const data = await res.json();
                            if (!res.ok || !data.ok) return;
                            setDrawnWinners([]);
                            setSessionWinners([]);
                            setRevealPhase("idle");
                            await fetchDoorprizes();
                            await fetchWinners(selected.id, 1, debouncedSearch);
                            setWinnersPage(1);
                          },
                        });
                      }, 700);
                    }}
                  />
                  {drawnWinners.length > 0 &&
                    (revealPhase === "winner_center" || revealPhase === "winner_fadeout") && (
                      <div
                        className={`pointer-events-none absolute inset-x-0 bottom-10 z-20 flex justify-center px-4 transition-all duration-400 ease-in-out ${
                          revealPhase === "winner_fadeout"
                            ? "translate-y-4 scale-95 opacity-0"
                            : "translate-y-0 scale-100 opacity-100 animate-in fade-in zoom-in-95 duration-400"
                        }`}
                      >
                      <div className="w-full max-w-xl rounded-2xl border-2 border-amber-400/80 bg-[#0b1020]/95 p-6 text-center shadow-[0_0_70px_rgba(245,158,11,0.6)] backdrop-blur-md">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-amber-300">
                          🎉 Selamat kepada Pemenang!
                        </p>
                        <p className="mt-1.5 font-serif text-3xl font-bold tracking-wide text-amber-100 drop-shadow-[0_0_18px_rgba(251,191,36,0.6)] sm:text-5xl">
                          {drawnWinners[0].name}
                        </p>
                        <p className="mt-1.5 font-mono text-xs text-amber-200/85 sm:text-sm">
                          {drawnWinners[0].nik ?? "-"} · {drawnWinners[0].department ?? "-"}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
                </>
              )}

              {/* Preserved-height bottom area so 3D canvas never shifts/glitches */}
              <div className="flex min-h-[104px] w-full flex-col items-center justify-center">
                {drawMode === "GRID" && !spinning && drawnWinners.length === 0 && (
                  <div className="flex w-full flex-col items-center gap-3 sm:flex-row sm:justify-center">
                    <select
                      value={eligibleMode}
                      onChange={(e) => handleEligibleModeChange(e.target.value as EligibleMode)}
                      className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-amber-400/60 focus:outline-none"
                    >
                      <option value="ALL" className="bg-slate-900">
                        Semua Tamu (Belum Menang)
                      </option>
                      <option value="CHECKED_IN" className="bg-slate-900">
                        Sudah Check-in Absensi
                      </option>
                      <option value="RSVP_HADIR" className="bg-slate-900">
                        RSVP Hadir
                      </option>
                    </select>
                    <button
                      onClick={handleStartDraw}
                      className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-6 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 hover:bg-amber-300"
                    >
                      <Sparkles className="h-4 w-4" />
                      Mulai Undian!
                    </button>
                  </div>
                )}



                {drawMode === "SPHERE" && (
                  <div
                    className={`grid h-full w-full gap-2 ${
                      drawTargetCount === 1
                        ? "grid-cols-1"
                        : drawTargetCount === 2
                          ? "grid-cols-2"
                          : "grid-cols-3"
                    }`}
                  >
                    {Array.from({ length: drawTargetCount }, (_, idx) => {
                      const isLatestAnimating =
                        idx === sessionWinners.length - 1 && revealPhase !== "winner_docked";
                      const w = isLatestAnimating ? undefined : sessionWinners[idx];
                      if (!w) {
                        return (
                          <div
                            key={`empty-${idx}`}
                            className="flex min-h-[88px] items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[0.02] text-[11px] text-white/25"
                          >
                            Slot #{idx + 1}
                          </div>
                        );
                      }
                      return (
                        <div
                          key={w.id}
                          className="group relative flex min-h-[88px] w-full flex-col items-center justify-center overflow-visible rounded-xl border-2 border-amber-400/70 bg-gradient-to-r from-amber-500/15 via-amber-400/10 to-amber-500/15 p-3.5 pr-7 text-center shadow-[0_0_25px_rgba(245,158,11,0.25)] animate-in fade-in slide-in-from-bottom-4 duration-500"
                        >
                          <button
                            type="button"
                            disabled={spinning}
                            title="Reset pemenang ini"
                            onClick={() => {
                              setDialogState({
                                open: true,
                                title: "Reset Pemenang",
                                message: `Yakin ingin mereset pemenang "${w.name}" dari slot #${idx + 1}?`,
                                confirmLabel: "Ya, Reset",
                                variant: "danger",
                                onConfirm: async () => {
                                  const res = await fetch(
                                    `/api/admin/doorprizes/${selected.id}/winners?page=1&limit=100`,
                                  );
                                  const data = await res.json();
                                  const match = (data.winners ?? []).find(
                                    (row: DoorprizeWinner) => row.guest.id === w.id,
                                  );
                                  if (!match) return;
                                  const delRes = await fetch(
                                    `/api/admin/doorprizes/${selected.id}/winners/${match.id}`,
                                    { method: "DELETE" },
                                  );
                                  if (delRes.ok) {
                                    setSessionWinners((prev) => prev.filter((x) => x.id !== w.id));
                                    await fetchDoorprizes();
                                    await fetchWinners(selected.id, winnersPage, debouncedSearch);
                                  }
                                },
                              });
                            }}
                            className="absolute top-2 right-2 z-40 rounded-full p-1 text-white/50 hover:bg-red-500/20 hover:text-red-300 disabled:opacity-30"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                          <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-amber-300">
                            🏆 Pemenang #{idx + 1}
                          </p>
                          <p
                            title={w.name}
                            className="mt-0.5 w-full truncate font-serif text-base font-bold tracking-wide text-amber-100 transition-all group-hover:relative group-hover:z-30 group-hover:w-max group-hover:max-w-[90vw] group-hover:overflow-visible group-hover:whitespace-normal group-hover:rounded-lg group-hover:bg-[#0b1020] group-hover:px-3 group-hover:py-1 group-hover:shadow-xl sm:text-lg"
                          >
                            {w.name}
                          </p>
                          <p className="w-full truncate font-mono text-[10px] text-amber-200/80">
                            {w.nik ?? "-"} · {w.department ?? "-"}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {drawError && (
                  <div className="w-full rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-center text-xs text-red-300">
                    {drawError}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Styled Confirm / Notice Modal */}
      {dialogState.open && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#0b1020] p-5 shadow-2xl animate-in zoom-in-95 fade-in duration-300">
            <h3 className="text-base font-semibold text-white">{dialogState.title}</h3>
            <p className="mt-2 text-xs leading-relaxed text-white/70">
              {dialogState.message}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              {dialogState.onConfirm ? (
                <>
                  <button
                    type="button"
                    disabled={dialogBusy}
                    onClick={() => setDialogState((s) => ({ ...s, open: false }))}
                    className="rounded-lg border border-white/10 px-3.5 py-1.5 text-xs text-white/70 hover:bg-white/5 disabled:opacity-50"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={dialogBusy}
                    onClick={async () => {
                      setDialogBusy(true);
                      try {
                        await dialogState.onConfirm?.();
                        setDialogState((s) => ({ ...s, open: false }));
                      } finally {
                        setDialogBusy(false);
                      }
                    }}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold disabled:opacity-50 ${
                      dialogState.variant === "danger"
                        ? "bg-red-500 text-white hover:bg-red-400"
                        : "bg-amber-400 text-slate-950 hover:bg-amber-300"
                    }`}
                  >
                    {dialogBusy ? "Memproses..." : dialogState.confirmLabel ?? "Ya"}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setDialogState((s) => ({ ...s, open: false }))}
                  className="rounded-lg bg-amber-400 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-300"
                >
                  Tutup
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
