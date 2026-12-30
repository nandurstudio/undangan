"use client";

import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Briefcase,
  Bus,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock,
  Copy,
  Download,
  Eye,
  EyeOff,
  Home,
  Lock,
  LogOut,
  Mail,
  MailWarning,
  MessageSquareQuote,
  MessageSquareText,
  MonitorPlay,
  Pencil,
  Phone,
  PhoneOff,
  QrCode,
  Radio,
  RefreshCw,
  Search,
  Send,
  Settings,
  Shield,
  Sparkles,
  Trash2,
  Trophy,
  Unlock,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import AdminAccessPanel from "@/components/admin/AdminAccessPanel";
import AdminSurveyPanel from "@/components/admin/AdminSurveyPanel";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import GuestDetailModal from "@/components/admin/GuestDetailModal";
import GuestFormModal from "@/components/admin/GuestFormModal";
import { DarkMultiSelect, DarkSelect } from "@/components/ui/DarkDropdown";
import {
  ROLE_META,
  TAG_META,
  type AdminEvent,
  type AdminGuest,
  type AdminSessionInfo,
  type GuestFilterType,
  type GuestFormValues,
  type GuestPagination,
  type GuestRole,
  type GuestSortDir,
  type GuestSortField,
  type GuestSummary,
  type GuestTag,
} from "@/components/admin/types";
import {
  CATEGORY_META,
  CHECKIN_CATEGORIES,
  type CheckInCategoryType,
} from "@/lib/checkin-categories";
import {
  buildTeamsInvitationText,
  buildWaInvitationText,
  normalizeWaPhone,
  PUBLIC_APP_URL,
} from "@/lib/wa-invitation-template";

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

const EMPTY_FORM: GuestFormValues = {
  nik: "",
  name: "",
  department: "",
  emailKantor: "",
  emailPribadi: "",
  phone: "",
  accommodation: "",
  tag: "PESERTA",
  role: "PESERTA",
  invitedCount: 1,
};

function pct(part: number, total: number): number {
  if (!total) return 0;
  return Math.round((part / total) * 1000) / 10;
}

const rsvpBadgeMap: Record<
  AdminGuest["attendance"],
  { label: string; cls: string; dot: string }
> = {
  HADIR: {
    label: "Join",
    cls: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
    dot: "bg-emerald-400",
  },
  TIDAK_HADIR: {
    label: "Tidak Join",
    cls: "border-rose-500/40 bg-rose-500/15 text-rose-300",
    dot: "bg-rose-400",
  },
  DIWAKILKAN: {
    label: "Diwakilkan",
    cls: "border-amber-500/40 bg-amber-500/15 text-amber-200",
    dot: "bg-amber-400",
  },
  MENUNGGU: {
    label: "Menunggu",
    cls: "border-white/15 bg-white/5 text-white/60",
    dot: "bg-white/40",
  },
};

function buildPageNumbers(current: number, total: number): (number | "dots")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "dots")[] = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) pages.push("dots");
  for (let p = left; p <= right; p++) pages.push(p);
  if (right < total - 1) pages.push("dots");
  pages.push(total);
  return pages;
}

export default function AdminClient({
  initialAuthenticated,
  initialSession,
  initialEvent,
  initialGuests,
  initialPagination,
  initialSummary,
}: {
  initialAuthenticated: boolean;
  initialSession: AdminSessionInfo | null;
  initialEvent: AdminEvent | null;
  initialGuests: AdminGuest[];
  initialPagination: GuestPagination;
  initialSummary: GuestSummary;
}) {
  const router = useRouter();
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [sessionInfo, setSessionInfo] = useState<AdminSessionInfo | null>(initialSession);
  const [prevInitSession, setPrevInitSession] = useState(initialSession);
  if (initialSession !== prevInitSession) {
    setPrevInitSession(initialSession);
    setSessionInfo(initialSession);
  }
  const isSuperAdmin = sessionInfo?.role === "SUPERADMIN";
  const canMutate = sessionInfo?.role !== "GROUP_ADMIN";

  const [passcode, setPasscode] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<"guests" | "survey" | "settings" | "access">("guests");
  const [scanUnlockConfirmOpen, setScanUnlockConfirmOpen] = useState(false);
  const [scanUnlocking, setScanUnlocking] = useState(false);
  const [scannerPinDisplay, setScannerPinDisplay] = useState(initialEvent?.scannerPin ?? "");
  const scannerPinFromDbRef = useRef(initialEvent?.scannerPin ?? "");
  const [guests, setGuests] = useState<AdminGuest[]>(initialGuests);
  const [pagination, setPagination] = useState<GuestPagination>(initialPagination);
  const [summary, setSummary] = useState<GuestSummary>(initialSummary);

  const [prevInitGuests, setPrevInitGuests] = useState(initialGuests);
  if (initialGuests !== prevInitGuests) {
    setPrevInitGuests(initialGuests);
    setGuests(initialGuests);
    setPagination(initialPagination);
    setSummary(initialSummary);
  }

  // Server-side query state (default sort by name asc)
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedFilters, setSelectedFilters] = useState<GuestFilterType[]>([]);
  const [selectedRoles, setSelectedRoles] = useState<GuestRole[]>([]);
  const [selectedTags, setSelectedTags] = useState<GuestTag[]>([]);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [actionMenuGuestId, setActionMenuGuestId] = useState<string | null>(null);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportFilename, setExportFilename] = useState("");
  const [exportStatus, setExportStatus] = useState<"idle" | "progress" | "done" | "error">("idle");
  const [exportProgressPct, setExportProgressPct] = useState(0);
  const exportInputRef = useRef<HTMLInputElement | null>(null);
  const [sortBy, setSortBy] = useState<GuestSortField>("name");
  const [sortDir, setSortDir] = useState<GuestSortDir>("asc");
  const [page, setPage] = useState<number>(initialPagination.page || 1);
  const [pageSize, setPageSize] = useState<number>(initialPagination.pageSize || 20);
  const [loadingList, setLoadingList] = useState(false);

  // Realtime polling
  const [liveEnabled, setLiveEnabled] = useState(true);
  const [lastUpdatedLabel, setLastUpdatedLabel] = useState<string>("Baru saja");

  // Modals (shared create/edit modal, detail modal, centered confirm dialog)
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [editingGuestId, setEditingGuestId] = useState<string | null>(null);
  const [formInitialValues, setFormInitialValues] = useState<GuestFormValues>(EMPTY_FORM);
  const [savingGuest, setSavingGuest] = useState(false);

  const [detailGuest, setDetailGuest] = useState<AdminGuest | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<AdminGuest | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Centered toast notification
  const [toast, setToast] = useState<{ text: string; type: "ok" | "err" } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Settings form
  const [eventForm, setEventForm] = useState(() => ({
    title: initialEvent?.title ?? "",
    subtitle: initialEvent?.subtitle ?? "",
    hostNames: initialEvent?.hostNames ?? "",
    eventDateLocal: initialEvent?.eventDate
      ? toJakartaDatetimeLocal(initialEvent.eventDate)
      : "",
    venue: initialEvent?.venue ?? "",
    address: initialEvent?.address ?? "",
    scannerPin: initialEvent?.scannerPin ?? "",
    enabledQrCategories: initialEvent?.enabledQrCategories ?? [...CHECKIN_CATEGORIES],
    quote: initialEvent?.quote ?? "",
  }));
  const [savingEvent, setSavingEvent] = useState(false);

  const notify = useCallback((text: string, type: "ok" | "err" = "ok") => {
    setToast({ text, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  function applyEventSettingsFromDatabase(event: AdminEvent) {
    const scannerPin = event.scannerPin ?? "";
    scannerPinFromDbRef.current = scannerPin;
    setScannerPinDisplay(scannerPin);
    setEventForm({
      title: event.title ?? "",
      subtitle: event.subtitle ?? "",
      hostNames: event.hostNames ?? "",
      eventDateLocal: event.eventDate
        ? toJakartaDatetimeLocal(event.eventDate)
        : "",
      venue: event.venue ?? "",
      address: event.address ?? "",
      scannerPin,
      enabledQrCategories: event.enabledQrCategories ?? [...CHECKIN_CATEGORIES],
      quote: event.quote ?? "",
    });
  }

  const refreshScannerPinFromDatabase = useCallback(async () => {
    const res = await fetch("/api/admin/event", { cache: "no-store" });
    if (res.status === 401) {
      setAuthenticated(false);
      return;
    }
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error ?? "Gagal memuat PIN scanner dari database.");
    }

    const scannerPin = data.event.scannerPin ?? "";
    const previousPin = scannerPinFromDbRef.current;
    scannerPinFromDbRef.current = scannerPin;
    setScannerPinDisplay(scannerPin);
    setEventForm((prev) =>
      prev.scannerPin === previousPin ? { ...prev, scannerPin } : prev,
    );
  }, []);

  // Debounce search-on-type
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery((prev) => {
        if (prev !== searchInput.trim()) {
          setPage(1);
        }
        return searchInput.trim();
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchGuests = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!authenticated) return;
      if (!opts?.silent) setLoadingList(true);
      try {
        const qs = new URLSearchParams({
          q: debouncedQuery,
          page: String(page),
          pageSize: String(pageSize),
          sortBy,
          sortDir,
          filters: selectedFilters.join(","),
          roles: selectedRoles.join(","),
          tags: selectedTags.join(","),
        });
        const res = await fetch(`/api/admin/guests?${qs.toString()}`, {
          cache: "no-store",
        });
        if (res.status === 401) {
          setAuthenticated(false);
          return;
        }
        const data = await res.json();
        if (data.ok) {
          setGuests(data.guests);
          setPagination(data.pagination);
          setSummary(data.summary);
          setLastUpdatedLabel(
            new Intl.DateTimeFormat("id-ID", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
              timeZone: "Asia/Jakarta",
            }).format(new Date()),
          );
          setDetailGuest((prev) =>
            prev ? data.guests.find((g: AdminGuest) => g.id === prev.id) ?? prev : null,
          );
        }
      } catch {
        if (!opts?.silent) notify("Gagal memuat data peserta.", "err");
      } finally {
        if (!opts?.silent) setLoadingList(false);
      }
    },
    [authenticated, debouncedQuery, page, pageSize, sortBy, sortDir, selectedFilters, selectedRoles, selectedTags, notify],
  );

  // Trigger fetch whenever query params change
  const firstMountRef = useRef(true);
  useEffect(() => {
    if (firstMountRef.current) {
      firstMountRef.current = false;
      return;
    }
    void fetchGuests();
  }, [fetchGuests]);

  // Realtime polling every 10 seconds when Live is active & no editing modal open
  useEffect(() => {
    if (!authenticated || !liveEnabled || tab !== "guests") return;
    if (formModalOpen || deleteTarget) return;
    const id = setInterval(() => {
      void fetchGuests({ silent: true });
    }, 10000);
    return () => clearInterval(id);
  }, [authenticated, liveEnabled, tab, formModalOpen, deleteTarget, fetchGuests]);

  useEffect(() => {
    if (!authenticated) return;
    const id = setInterval(() => {
      void refreshScannerPinFromDatabase().catch(() =>
        notify("Gagal memuat ulang PIN scanner dari database.", "err"),
      );
    }, 30000);
    return () => clearInterval(id);
  }, [authenticated, refreshScannerPinFromDatabase, notify]);

  const exportUrl = useMemo(() => {
    const qs = new URLSearchParams({
      q: debouncedQuery,
      filters: selectedFilters.join(","),
      roles: selectedRoles.join(","),
      tags: selectedTags.join(","),
      sortBy,
      sortDir,
    });
    return `/api/admin/guests/export?${qs.toString()}`;
  }, [debouncedQuery, selectedFilters, selectedRoles, selectedTags, sortBy, sortDir]);

  function toggleStatusFilter(key: GuestFilterType) {
    setPage(1);
    if (key === "ALL") {
      setSelectedFilters([]);
      return;
    }
    setSelectedFilters((prev) => {
      if (prev.includes(key)) {
        return prev.filter((item) => item !== key);
      }
      const exclusivePairs: Partial<Record<GuestFilterType, GuestFilterType>> = {
        SENT: "NOT_SENT",
        NOT_SENT: "SENT",
        OPENED: "NOT_OPENED",
        NOT_OPENED: "OPENED",
      };
      const opposite = exclusivePairs[key];
      const next = opposite ? prev.filter((item) => item !== opposite) : [...prev];
      return [...next, key];
    });
  }

  function toggleTagRoleOption(val: string) {
    setPage(1);
    if (val.startsWith("TAG:")) {
      const tag = val.slice(4) as GuestTag;
      setSelectedTags((prev) => (prev.includes(tag) ? [] : [tag]));
      return;
    }
    if (val.startsWith("ROLE:")) {
      const role = val.slice(5) as GuestRole;
      setSelectedRoles((prev) =>
        prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
      );
    }
  }

  function handleSort(field: GuestSortField) {
    if (sortBy === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir("asc");
    }
    setPage(1);
  }

  function renderSortIcon(field: GuestSortField) {
    if (sortBy !== field) {
      return <ArrowUpDown className="h-3 w-3 opacity-35" />;
    }
    return sortDir === "asc" ? (
      <ArrowUp className="h-3 w-3 text-amber-300" />
    ) : (
      <ArrowDown className="h-3 w-3 text-amber-300" />
    );
  }

  function openCreateModal() {
    setFormMode("create");
    setEditingGuestId(null);
    setFormInitialValues({ ...EMPTY_FORM });
    setFormModalOpen(true);
  }

  function openEditModal(guest: AdminGuest) {
    setFormMode("edit");
    setEditingGuestId(guest.id);
    setFormInitialValues({
      nik: guest.nik ?? "",
      name: guest.name,
      department: guest.department ?? "",
      emailKantor: guest.emailKantor ?? "",
      emailPribadi: guest.emailPribadi ?? "",
      phone: guest.phone ?? "",
      accommodation: guest.accommodation ?? "",
      tag: guest.tag,
      role: guest.role,
      invitedCount: guest.invitedCount,
    });
    setFormModalOpen(true);
  }

  async function handleSaveGuestForm(values: GuestFormValues) {
    if (!values.name.trim()) {
      notify("Nama tamu wajib diisi.", "err");
      return;
    }
    setSavingGuest(true);
    try {
      const isCreate = formMode === "create";
      const url = isCreate
        ? "/api/admin/guests"
        : `/api/admin/guests/${editingGuestId}`;
      const method = isCreate ? "POST" : "PATCH";
      const body = isCreate ? values : { action: "update", ...values };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        notify(data.error ?? "Gagal menyimpan data tamu.", "err");
        return;
      }

      setFormModalOpen(false);
      notify(isCreate ? "Peserta berhasil ditambahkan." : "Data peserta diperbarui.");
      await fetchGuests();
    } catch {
      notify("Terjadi kesalahan jaringan saat menyimpan.", "err");
    } finally {
      setSavingGuest(false);
    }
  }

  async function confirmDeleteGuest() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/guests/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        notify(data.error ?? "Gagal menghapus peserta.", "err");
        return;
      }
      setDeleteTarget(null);
      notify(`Peserta "${deleteTarget.name}" dihapus.`);
      await fetchGuests();
    } catch {
      notify("Gagal menghubungi server.", "err");
    } finally {
      setDeleting(false);
    }
  }

  async function confirmScanUnlock() {
    setScanUnlocking(true);
    try {
      const res = await fetch("/api/admin/scan-lockout/reset", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        notify(data.error ?? "Gagal membuka blokir scanner.", "err");
        return;
      }
      setScanUnlockConfirmOpen(false);
      notify("Blokir PIN scanner untuk jaringan ini sudah dibuka.");
    } catch {
      notify("Gagal menghubungi server.", "err");
    } finally {
      setScanUnlocking(false);
    }
  }

  async function handleCheckInAction(
    id: string,
    action: "checkin" | "reset_checkin",
  ) {
    try {
      const res = await fetch(`/api/admin/guests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        notify(data.error ?? "Gagal memperbarui status check-in.", "err");
        return;
      }
      notify(action === "checkin" ? "Check-in berhasil dicatat." : "Check-in di-reset.");
      await fetchGuests();
    } catch {
      notify("Gagal memperbarui check-in.", "err");
    }
  }

  async function handleSentAction(
    id: string,
    action: "mark_sent" | "reset_sent",
    sentVia = "MANUAL",
  ) {
    try {
      const res = await fetch(`/api/admin/guests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action === "mark_sent" ? { action, sentVia } : { action }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        notify(data.error ?? "Gagal memperbarui status kirim.", "err");
        return;
      }
      notify(action === "mark_sent" ? "Status ditandai Terkirim." : "Status kirim di-reset.");
      await fetchGuests();
    } catch {
      notify("Gagal memperbarui status kirim.", "err");
    }
  }

  function copyInviteLink(guest: AdminGuest) {
    const url = `${window.location.origin}/u/${guest.token}`;
    navigator.clipboard.writeText(url).then(
      () => notify(`Link undangan ${guest.name} disalin.`),
      () => notify("Gagal menyalin link.", "err"),
    );
  }

  function copyWaInvitation(guest: AdminGuest) {
    const text = buildWaInvitationText(guest, initialEvent, window.location.origin);
    navigator.clipboard.writeText(text).then(
      () => notify(`Undangan WA lengkap untuk ${guest.name} disalin.`),
      () => notify("Gagal menyalin teks undangan WA.", "err"),
    );
  }

  function copyTeamsInvitation(guest: AdminGuest) {
    const text = buildTeamsInvitationText(guest, initialEvent, window.location.origin);
    navigator.clipboard.writeText(text).then(
      () => notify(`Undangan Teams Markdown untuk ${guest.name} disalin.`),
      () => notify("Gagal menyalin teks undangan Teams.", "err"),
    );
  }

  function openExportModal() {
    const defaultName = `peserta-kngreat-${new Date().toISOString().slice(0, 10)}`;
    setExportFilename(defaultName);
    setExportStatus("idle");
    setExportProgressPct(0);
    setExportModalOpen(true);
    window.setTimeout(() => {
      exportInputRef.current?.focus();
      exportInputRef.current?.select();
    }, 30);
  }

  async function handleConfirmExport() {
    const cleanName = exportFilename.trim().replace(/\.csv$/i, "") || "peserta-kngreat";
    setExportStatus("progress");
    setExportProgressPct(30);
    try {
      const res = await fetch(exportUrl, { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal mengunduh CSV.");
      setExportProgressPct(75);
      const blob = await res.blob();
      setExportProgressPct(100);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${cleanName}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setExportStatus("done");
      notify(`File ${cleanName}.csv berhasil diunduh.`);
      window.setTimeout(() => setExportModalOpen(false), 650);
    } catch {
      setExportStatus("error");
      notify("Gagal mengekspor CSV.", "err");
    }
  }

  useEffect(() => {
    if (!actionMenuGuestId) return;
    function onPointerDown(e: PointerEvent) {
      const target = e.target as HTMLElement | null;
      if (!target?.closest("[data-action-menu-root]")) {
        setActionMenuGuestId(null);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [actionMenuGuestId]);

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
      const eventRes = await fetch("/api/admin/event", { cache: "no-store" });
      const eventData = await eventRes.json();
      if (!eventRes.ok || !eventData.ok) {
        setAuthError(eventData.error ?? "Gagal memuat pengaturan acara dari database.");
        return;
      }
      applyEventSettingsFromDatabase(eventData.event);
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

  async function handleToggleQrCategory(cat: CheckInCategoryType) {
    const exists = eventForm.enabledQrCategories.includes(cat);
    const next = exists
      ? eventForm.enabledQrCategories.filter((c) => c !== cat)
      : [...eventForm.enabledQrCategories, cat];
    if (next.length === 0) {
      notify("Minimal 1 sesi QR harus aktif.", "err");
      return;
    }
    setEventForm((p) => ({ ...p, enabledQrCategories: next }));
    const res = await fetch("/api/admin/event", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabledQrCategories: next }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      notify(data.error ?? "Gagal mengubah sesi QR.", "err");
      setEventForm((p) => ({ ...p, enabledQrCategories: eventForm.enabledQrCategories }));
      return;
    }
    notify(`Sesi ${CATEGORY_META[cat].shortLabel} ${exists ? "ditutup" : "dibuka"}.`);
  }

  async function handleSaveEvent(e: React.FormEvent) {
    e.preventDefault();
    setSavingEvent(true);
    try {
      const isoDate = new Date(`${eventForm.eventDateLocal}:00+07:00`).toISOString();
      const res = await fetch("/api/admin/event", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: eventForm.title,
          subtitle: eventForm.subtitle,
          hostNames: eventForm.hostNames,
          eventDate: isoDate,
          venue: eventForm.venue,
          address: eventForm.address,
          scannerPin:
            eventForm.scannerPin !== scannerPinFromDbRef.current
              ? eventForm.scannerPin
              : undefined,
          enabledQrCategories: eventForm.enabledQrCategories,
          quote: eventForm.quote,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        notify(data.error ?? "Gagal menyimpan pengaturan.", "err");
        return;
      }
      applyEventSettingsFromDatabase(data.event);
      notify("Pengaturan acara disimpan.");
      router.refresh();
    } catch {
      notify("Gagal menghubungi server.", "err");
    } finally {
      setSavingEvent(false);
    }
  }

  if (!authenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0d1016] px-4 text-white">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-3xl border border-[#c69a2f]/40 bg-[#14171d] p-7 shadow-2xl"
        >
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#c69a2f]/40 bg-[#c69a2f]/15 text-[#edd58c]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="text-center font-serif text-2xl font-bold text-[#edd58c]">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-center text-xs text-white/55">
            Masukkan passcode panitia untuk mengelola peserta &amp; acara.
          </p>

          <input
            type="password"
            required
            autoFocus
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Passcode Admin"
            className="mt-5 w-full rounded-xl border border-white/15 bg-black/50 px-4 py-3 text-center text-sm tracking-widest text-white placeholder:tracking-normal placeholder:text-white/30 focus:border-[#edd58c] focus:outline-none"
          />

          {authError && (
            <p className="mt-3 text-center text-xs text-rose-300">{authError}</p>
          )}

          <button
            type="submit"
            disabled={authLoading}
            className="mt-4 w-full rounded-xl bg-gradient-to-r from-[#c69a2f] via-[#edd58c] to-[#917c52] py-3 text-xs font-extrabold uppercase tracking-wider text-black transition hover:brightness-110 disabled:opacity-60"
          >
            {authLoading ? "Memverifikasi..." : "Masuk Dashboard"}
          </button>
        </form>
      </main>
    );
  }

  const startRow = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.pageSize + 1;
  const endRow = Math.min(pagination.total, pagination.page * pagination.pageSize);
  const pageNumbers = buildPageNumbers(pagination.page, pagination.totalPages);

  return (
    <main className="min-h-screen bg-[#0d1016] px-3 py-4 text-white sm:px-5 sm:py-5">
      {/* Centered Mobile-Friendly Toast */}
      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex justify-center px-4">
          <div
            className={`pointer-events-auto flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-medium shadow-2xl backdrop-blur-md ${
              toast.type === "err"
                ? "border-rose-500/40 bg-rose-950/90 text-rose-200"
                : "border-emerald-500/40 bg-zinc-900/95 text-emerald-200"
            }`}
          >
            {toast.type === "err" ? (
              <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            )}
            <span>{toast.text}</span>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-[1440px] space-y-4">
        {/* Top Header & Shortcuts */}
        <header className="space-y-2.5 rounded-2xl border border-white/10 bg-[#14171d] px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#c69a2f]/40 bg-[#c69a2f]/15 text-[#edd58c]">
                <Users className="h-4 w-4" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-serif text-lg font-bold leading-tight text-[#edd58c] sm:text-xl">
                    {initialEvent?.title ?? "Admin Dashboard"}
                  </h1>
                  {sessionInfo && (
                    <span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                      {sessionInfo.label}
                      {sessionInfo.role === "GROUP_ADMIN" && sessionInfo.departments.length > 0
                        ? ` • ${sessionInfo.departments.join(", ")}`
                        : ""}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/50">
                  <span>PIN Scanner: {scannerPinDisplay}</span>
                  <span>•</span>
                  <button
                    type="button"
                    onClick={() => setLiveEnabled((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                      liveEnabled
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-white/10 text-white/50"
                    }`}
                    title="Toggle pembaruan realtime tiap 10 detik"
                  >
                    <Radio className={`h-2.5 w-2.5 ${liveEnabled ? "animate-pulse" : ""}`} />
                    {liveEnabled ? `Live (${lastUpdatedLabel})` : "Live Jeda"}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTab("guests")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  tab === "guests"
                    ? "bg-amber-300 text-zinc-950"
                    : "border border-white/15 bg-white/5 text-white/70 hover:text-white"
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                Peserta ({summary.total})
              </button>
              <button
                type="button"
                onClick={() => setTab("survey")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  tab === "survey"
                    ? "bg-amber-300 text-zinc-950"
                    : "border border-white/15 bg-white/5 text-white/70 hover:text-white"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Survey
              </button>
              {isSuperAdmin && (
                <>
                  <button
                    type="button"
                    onClick={() => setScanUnlockConfirmOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20"
                  >
                    <Unlock className="h-3.5 w-3.5" />
                    Buka Blokir Scanner
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("settings")}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      tab === "settings"
                        ? "bg-amber-300 text-zinc-950"
                        : "border border-white/15 bg-white/5 text-white/70 hover:text-white"
                    }`}
                  >
                    <Settings className="h-3.5 w-3.5" />
                    Pengaturan
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("access")}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      tab === "access"
                        ? "bg-amber-300 text-zinc-950"
                        : "border border-white/15 bg-white/5 text-white/70 hover:text-white"
                    }`}
                  >
                    <Shield className="h-3.5 w-3.5" />
                    Akses Admin
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setLogoutConfirmOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
              >
                <LogOut className="h-3.5 w-3.5" />
                Keluar
              </button>
            </div>
          </div>

          {/* Shortcut ke Semua Fitur */}
          <div className="flex flex-wrap items-center gap-1.5 border-t border-white/[0.07] pt-2 text-[11px]">
            <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-white/40">
              Shortcut:
            </span>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-white/75 hover:border-amber-300/40 hover:text-amber-200"
            >
              <Home className="h-3 w-3 text-amber-300" />
              Beranda
            </a>
            <a
              href="/u/preview"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-white/75 hover:border-amber-300/40 hover:text-amber-200"
            >
              <Sparkles className="h-3 w-3 text-amber-300" />
              Preview Undangan
            </a>
            <a
              href="/s/preview"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-white/75 hover:border-amber-300/40 hover:text-amber-200"
            >
              <Sparkles className="h-3 w-3 text-emerald-300" />
              Preview Survey
            </a>
            <a
              href="/scan"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-white/75 hover:border-amber-300/40 hover:text-amber-200"
            >
              <QrCode className="h-3 w-3 text-emerald-300" />
              Scanner QR
            </a>
            <a
              href="/live"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-white/75 hover:border-amber-300/40 hover:text-amber-200"
            >
              <MonitorPlay className="h-3 w-3 text-sky-300" />
              Live Display
            </a>
            <a
              href="/admin/doorprize"
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-white/75 hover:border-amber-300/40 hover:text-amber-200"
            >
              <Trophy className="h-3 w-3 text-amber-300" />
              Doorprize
            </a>
          </div>
        </header>

        {tab === "guests" ? (
          <div className="space-y-3">
            {/* Compact KPI Strip (clickable multi-select quick filters) */}
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5 lg:grid-cols-10">
              {[
                { key: "ALL" as GuestFilterType, label: "Total", val: summary.total, cls: "text-white", icon: Users },
                { key: "SENT" as GuestFilterType, label: "Sent", val: summary.sent, cls: "text-emerald-300", icon: Send },
                { key: "NOT_SENT" as GuestFilterType, label: "Blm Sent", val: summary.notSent, cls: "text-white/60", icon: Clock },
                { key: "OPENED" as GuestFilterType, label: "Dibuka", val: summary.opened, cls: "text-sky-300", icon: Eye },
                { key: "NOT_OPENED" as GuestFilterType, label: "Blm Buka", val: summary.notOpened, cls: "text-white/60", icon: EyeOff },
                { key: "HADIR" as GuestFilterType, label: "Join", val: summary.hadir, cls: "text-emerald-300", icon: UserCheck },
                { key: "TIDAK_HADIR" as GuestFilterType, label: "Tdk Join", val: summary.tidakHadir, cls: "text-rose-300", icon: XCircle },
                { key: "CHECKED_IN" as GuestFilterType, label: "Check-in", val: summary.checkedIn, cls: "text-amber-300", icon: QrCode },
                { key: "MISSING_EMAIL" as GuestFilterType, label: "No Email", val: summary.missingEmail, cls: "text-orange-300", icon: MailWarning },
                { key: "MISSING_WA" as GuestFilterType, label: "No WA", val: summary.missingWa, cls: "text-orange-300", icon: PhoneOff },
              ].map((item) => {
                const active =
                  item.key === "ALL"
                    ? selectedFilters.length === 0
                    : selectedFilters.includes(item.key);
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleStatusFilter(item.key)}
                    className={`rounded-xl border px-2 py-2 text-center transition cursor-pointer ${
                      active
                        ? "border-amber-300/60 bg-amber-300/10"
                        : "border-white/10 bg-[#14171d] hover:border-white/25"
                    }`}
                  >
                    <p className="inline-flex items-center justify-center gap-1 truncate text-[10px] uppercase tracking-wider text-white/55">
                      <Icon className={`h-3 w-3 shrink-0 ${item.cls}`} />
                      <span className="truncate">{item.label}</span>
                    </p>
                    <p className={`mt-0.5 font-display text-lg font-extrabold leading-tight sm:text-xl ${item.cls}`}>
                      {item.val}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Progress Bar & Percentage Strip */}
            <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-[#14171d] p-3 sm:grid-cols-5">
              {[
                {
                  label: "Terkirim (Sent)",
                  val: summary.sent,
                  bar: "bg-emerald-400",
                  text: "text-emerald-300",
                },
                {
                  label: "Dibuka Undangan",
                  val: summary.opened,
                  bar: "bg-sky-400",
                  text: "text-sky-300",
                },
                {
                  label: "Respon RSVP",
                  val: summary.hadir + summary.tidakHadir + summary.diwakilkan,
                  bar: "bg-amber-300",
                  text: "text-amber-200",
                },
                {
                  label: "Check-in Lokasi",
                  val: summary.checkedIn,
                  bar: "bg-purple-400",
                  text: "text-purple-300",
                },
                {
                  label: "Email Lengkap",
                  val: Math.max(0, summary.total - summary.missingEmail),
                  bar: "bg-teal-400",
                  text: "text-teal-300",
                },
              ].map((p) => {
                const percent = pct(p.val, summary.total);
                return (
                  <div key={p.label} className="space-y-1">
                    <div className="flex items-center justify-between gap-1 text-[10px]">
                      <span className="truncate text-white/60">{p.label}</span>
                      <span className={`shrink-0 font-bold ${p.text}`}>
                        {percent}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${p.bar}`}
                        style={{ width: `${Math.min(100, percent)}%` }}
                      />
                    </div>
                    <p className="text-[9px] text-white/40">
                      {p.val} / {summary.total}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Toolbar: Search on type, Tag filter, Role filter, Status filter, Refresh, Export, Tambah */}
            <div className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-[#14171d] p-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-1 flex-wrap items-center gap-2">
                <div className="relative min-w-[220px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/40" />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Cari nama, NIK, dept, email, WA, bis/akomodasi..."
                    className="w-full rounded-xl border border-white/15 bg-black/50 py-2 pl-9 pr-8 text-xs text-white placeholder:text-white/35 focus:border-amber-300/60 focus:outline-none"
                  />
                  {searchInput && (
                    <button
                      type="button"
                      onClick={() => setSearchInput("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-white/40 hover:text-white"
                      aria-label="Hapus pencarian"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <DarkMultiSelect
                  className="min-w-[165px]"
                  ariaLabel="Filter Tag dan Role"
                  placeholder="Semua Tag / Role"
                  selectedValues={[
                    ...selectedTags.map((t) => `TAG:${t}`),
                    ...selectedRoles.map((r) => `ROLE:${r}`),
                  ]}
                  onToggle={toggleTagRoleOption}
                  onClear={() => {
                    setSelectedTags([]);
                    setSelectedRoles([]);
                    setPage(1);
                  }}
                  options={[
                    { value: "TAG:PESERTA", label: `Peserta (${summary.tagPeserta})`, group: "Tag" },
                    { value: "TAG:PANITIA", label: `Panitia (${summary.tagPanitia})`, group: "Tag" },
                    { value: "ROLE:PIC_BIS", label: `PIC Bis (${summary.picBis})`, group: "Role" },
                    { value: "ROLE:PIC", label: `PIC (${summary.pic})`, group: "Role" },
                  ]}
                />

                <DarkMultiSelect
                  className="min-w-[175px]"
                  align="right"
                  ariaLabel="Filter Status"
                  placeholder="Semua Status"
                  selectedValues={selectedFilters}
                  onToggle={(val) => toggleStatusFilter(val as GuestFilterType)}
                  onClear={() => toggleStatusFilter("ALL")}
                  options={[
                    { value: "SENT", label: "Sudah Dikirim (Sent)", group: "Pengiriman" },
                    { value: "NOT_SENT", label: "Belum Dikirim", group: "Pengiriman" },
                    { value: "OPENED", label: "Sudah Dibuka", group: "Akses Undangan" },
                    { value: "NOT_OPENED", label: "Belum Dibuka", group: "Akses Undangan" },
                    { value: "HADIR", label: "RSVP: Join", group: "RSVP" },
                    { value: "TIDAK_HADIR", label: "RSVP: Tidak Join", group: "RSVP" },
                    { value: "DIWAKILKAN", label: "RSVP: Diwakilkan", group: "RSVP" },
                    { value: "MENUNGGU", label: "RSVP: Menunggu", group: "RSVP" },
                    { value: "CHECKED_IN", label: "Sudah Check-in", group: "Lokasi" },
                    { value: "MISSING_EMAIL", label: "Belum Ada Email", group: "Kontak" },
                    { value: "MISSING_WA", label: "Belum Ada WA", group: "Kontak" },
                  ]}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void fetchGuests()}
                  disabled={loadingList}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-white/80 hover:bg-white/10 disabled:opacity-50"
                  title="Refresh data sekarang"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingList ? "animate-spin" : ""}`} />
                  <span className="hidden sm:inline">Refresh</span>
                </button>

                <button
                  type="button"
                  onClick={openExportModal}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                  title="Export CSV sesuai filter & urutan saat ini"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>

                {canMutate && (
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-300 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-200"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Tambah Tamu
                  </button>
                )}
              </div>
            </div>

            {/* Compact Responsive Table (Desktop/Tablet) + Card List (Mobile) — ZERO Horizontal Scroll */}
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#14171d]">
              {/* Mobile Card List (< md) */}
              <div className="divide-y divide-white/[0.06] md:hidden">
                {guests.length === 0 ? (
                  <div className="px-4 py-8 text-center text-xs text-white/45">
                    {loadingList
                      ? "Memuat data peserta..."
                      : "Tidak ada peserta yang cocok dengan filter/pencarian."}
                  </div>
                ) : (
                  guests.map((g, idx) => {
                    const rowNumber = (pagination.page - 1) * pagination.pageSize + idx + 1;
                    const tagInfo = TAG_META[g.tag];
                    const roleInfo = ROLE_META[g.role];
                    const rsvpInfo = rsvpBadgeMap[g.attendance];
                    return (
                      <div key={g.id} className="space-y-2 p-3 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-mono text-[10px] text-white/45">#{rowNumber}</span>
                              <button
                                type="button"
                                onClick={() => setDetailGuest(g)}
                                className="truncate text-left font-semibold text-white hover:text-[#edd58c] hover:underline underline-offset-2 cursor-pointer"
                              >
                                {g.name}
                              </button>
                              {g.tag === "PANITIA" && (
                                <span
                                  className={`inline-flex rounded-full border px-1.5 py-0.2 text-[9px] font-semibold ${tagInfo.cls}`}
                                >
                                  {tagInfo.label}
                                </span>
                              )}
                              {(g.role !== "PESERTA" || g.tag === "PESERTA") && (
                                <span
                                  className={`inline-flex rounded-full border px-1.5 py-0.2 text-[9px] font-semibold ${roleInfo.cls}`}
                                >
                                  {roleInfo.label}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-[10px] text-white/50">
                              {g.nik || "No NIK"} • {g.department || "No Dept"}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1" data-action-menu-root>
                            {canMutate && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openEditModal(g)}
                                  className="rounded-lg border border-amber-400/30 bg-amber-400/10 p-1.5 text-amber-200"
                                  title="Edit"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                {g.token !== "demo" && (
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTarget(g)}
                                    className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300"
                                    title="Hapus"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </>
                            )}
                            <div className="relative">
                              <button
                                type="button"
                                onClick={() =>
                                  setActionMenuGuestId((prev) => (prev === g.id ? null : g.id))
                                }
                                className="inline-flex items-center gap-0.5 rounded-lg border border-white/15 bg-white/5 px-2 py-1.5 text-[10px] font-semibold text-white/80 hover:border-[#c69a2f]/50 hover:text-[#edd58c]"
                                title="Bagikan / Copy Undangan"
                              >
                                <span>Kirim</span>
                                <ChevronDown className="h-3 w-3" />
                              </button>
                              {actionMenuGuestId === g.id && (
                                <div className="absolute right-0 top-full z-50 mt-1 w-40 overflow-hidden rounded-xl border border-[#c69a2f]/45 bg-[#0d0f12] p-1 shadow-[0_14px_34px_rgba(0,0,0,0.85)]">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      copyInviteLink(g);
                                      setActionMenuGuestId(null);
                                    }}
                                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] text-white/90 hover:bg-white/10"
                                  >
                                    <Copy className="h-3.5 w-3.5 text-white/70" />
                                    <span>Copy Link</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      copyWaInvitation(g);
                                      setActionMenuGuestId(null);
                                    }}
                                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] text-emerald-300 hover:bg-white/10"
                                  >
                                    <MessageSquareText className="h-3.5 w-3.5" />
                                    <span>Copy WA</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      copyTeamsInvitation(g);
                                      setActionMenuGuestId(null);
                                    }}
                                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] text-sky-300 hover:bg-white/10"
                                  >
                                    <Users className="h-3.5 w-3.5" />
                                    <span>Copy Teams</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-white/70">
                          {g.emailKantor && (
                            <span className="inline-flex max-w-full items-center gap-1 truncate">
                              <Briefcase className="h-3 w-3 shrink-0 text-sky-300" />
                              <span className="truncate">{g.emailKantor}</span>
                            </span>
                          )}
                          {g.emailPribadi && (
                            <span className="inline-flex max-w-full items-center gap-1 truncate text-white/55">
                              <Mail className="h-3 w-3 shrink-0 text-amber-300/80" />
                              <span className="truncate">{g.emailPribadi}</span>
                            </span>
                          )}
                          {g.phone && (() => {
                            const waDigits = normalizeWaPhone(g.phone);
                            const waHref = waDigits
                              ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
                                  buildWaInvitationText(g, initialEvent, PUBLIC_APP_URL),
                                )}`
                              : null;
                            return waHref ? (
                              <a
                                href={waHref}
                                target="_blank"
                                rel="noreferrer"
                                title="Kirim undangan via WhatsApp"
                                className="inline-flex items-center gap-1 text-emerald-300 hover:underline"
                              >
                                <Phone className="h-3 w-3 shrink-0" />
                                <span>{g.phone}</span>
                              </a>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-emerald-300">
                                <Phone className="h-3 w-3 shrink-0" />
                                {g.phone}
                              </span>
                            );
                          })()}
                          {g.accommodation && (
                            <span className="inline-flex max-w-full items-center gap-1 truncate text-white/65">
                              <Bus className="h-3 w-3 shrink-0 text-amber-300/80" />
                              <span className="truncate">{g.accommodation}</span>
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-semibold ${
                              g.sentAt
                                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                                : "border-white/10 bg-white/5 text-white/45"
                            }`}
                          >
                            <Send className="h-2.5 w-2.5" />
                            {g.sentAt ? "Sent" : "Belum Sent"}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-semibold ${
                              g.firstOpenedAt
                                ? "border-sky-500/40 bg-sky-500/15 text-sky-300"
                                : "border-white/10 bg-white/5 text-white/45"
                            }`}
                          >
                            {g.firstOpenedAt ? <Eye className="h-2.5 w-2.5" /> : <EyeOff className="h-2.5 w-2.5" />}
                            {g.firstOpenedAt ? `Buka ${g.openCount}×` : "Belum Buka"}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-semibold ${rsvpInfo.cls}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${rsvpInfo.dot}`} />
                            {rsvpInfo.label}
                          </span>
                          {g.wish && (
                            <button
                              type="button"
                              onClick={() => setDetailGuest(g)}
                              className="inline-flex max-w-[180px] items-center gap-1 truncate text-[10px] text-amber-300 underline"
                            >
                              <MessageSquareQuote className="h-3 w-3 shrink-0" />
                              <span className="truncate">{g.wish}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Desktop/Tablet Fit-to-Width Table (md+, NO horizontal scroll) */}
              <div className="hidden md:block">
                <table className="w-full table-fixed border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 bg-black/35 text-[10px] font-semibold uppercase tracking-wider text-white/55">
                      <th className="w-10 px-2 py-2 text-center">No</th>
                      <th className="w-[22%] px-2 py-2">
                        <button
                          type="button"
                          onClick={() => handleSort("name")}
                          className="inline-flex items-center gap-1 hover:text-white"
                        >
                          Nama &amp; NIK {renderSortIcon("name")}
                        </button>
                      </th>
                      <th className="w-[22%] px-2 py-2">
                        <button
                          type="button"
                          onClick={() => handleSort("contact")}
                          className="inline-flex items-center gap-1 hover:text-white"
                        >
                          Kontak (Email &amp; WA) {renderSortIcon("contact")}
                        </button>
                      </th>
                      <th className="hidden w-[16%] px-2 py-2 lg:table-cell">
                        <button
                          type="button"
                          onClick={() => handleSort("department")}
                          className="inline-flex items-center gap-1 hover:text-white"
                        >
                          Dept / Bis {renderSortIcon("department")}
                        </button>
                      </th>
                      <th className="hidden w-[78px] px-2 py-2 xl:table-cell">
                        <button
                          type="button"
                          onClick={() => handleSort("role")}
                          className="inline-flex items-center gap-1 hover:text-white"
                        >
                          Role {renderSortIcon("role")}
                        </button>
                      </th>
                      <th className="w-[104px] px-2 py-2">
                        <div className="flex flex-col items-start gap-0.5">
                          <button
                            type="button"
                            onClick={() => handleSort("sentAt")}
                            className="inline-flex items-center gap-1 hover:text-white"
                          >
                            Sent {renderSortIcon("sentAt")}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSort("firstOpenedAt")}
                            className="inline-flex items-center gap-1 text-[9px] text-white/45 hover:text-white"
                          >
                            Buka {renderSortIcon("firstOpenedAt")}
                          </button>
                        </div>
                      </th>
                      <th className="w-[16%] px-2 py-2">
                        <button
                          type="button"
                          onClick={() => handleSort("attendance")}
                          className="inline-flex items-center gap-1 hover:text-white"
                        >
                          RSVP &amp; Ucapan {renderSortIcon("attendance")}
                        </button>
                      </th>
                      <th className="w-[140px] px-2 py-2 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {guests.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-10 text-center text-xs text-white/45">
                          {loadingList
                            ? "Memuat data peserta..."
                            : "Tidak ada peserta yang cocok dengan filter/pencarian."}
                        </td>
                      </tr>
                    ) : (
                      guests.map((g, idx) => {
                        const rowNumber = (pagination.page - 1) * pagination.pageSize + idx + 1;
                        const tagInfo = TAG_META[g.tag];
                        const roleInfo = ROLE_META[g.role];
                        const rsvpInfo = rsvpBadgeMap[g.attendance];
                        return (
                          <tr
                            key={g.id}
                            className="transition-colors hover:bg-white/[0.03]"
                          >
                            <td className="px-2 py-1.5 text-center font-mono text-[10px] text-white/45">
                              {rowNumber}
                            </td>

                            <td className="px-2 py-1.5">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setDetailGuest(g)}
                                  className="truncate text-left font-semibold text-white hover:text-[#edd58c] hover:underline underline-offset-2 cursor-pointer"
                                  title={`Lihat detail ${g.name}`}
                                >
                                  {g.name}
                                </button>
                                {g.tag === "PANITIA" && (
                                  <span
                                    className={`shrink-0 rounded-full border px-1.5 py-0 text-[9px] font-semibold ${tagInfo.cls}`}
                                  >
                                    {tagInfo.label}
                                  </span>
                                )}
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-white/45">
                                <span className="truncate">{g.nik || "No NIK"}</span>
                                <span className="lg:hidden truncate text-white/55">
                                  • {g.department || "—"}
                                </span>
                                {g.role !== "PESERTA" && (
                                  <span
                                    className={`xl:hidden inline-flex rounded-full border px-1.5 py-0 text-[9px] font-semibold ${roleInfo.cls}`}
                                  >
                                    {roleInfo.label}
                                  </span>
                                )}
                                {g.tag === "PESERTA" && g.role === "PESERTA" && (
                                  <span
                                    className={`xl:hidden inline-flex rounded-full border px-1.5 py-0 text-[9px] font-semibold ${roleInfo.cls}`}
                                  >
                                    {roleInfo.label}
                                  </span>
                                )}
                                {g.checkedInAt && (
                                  <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/15 px-1 text-[9px] font-semibold text-emerald-300">
                                    <UserCheck className="h-2.5 w-2.5" />
                                    In
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="px-2 py-1.5 text-[10px]">
                              <div className="space-y-0.5">
                                {g.emailKantor && (
                                  <div className="flex items-center gap-1 text-white/80" title={`Email Kantor: ${g.emailKantor}`}>
                                    <Briefcase className="h-2.5 w-2.5 shrink-0 text-sky-300" />
                                    <span className="truncate">{g.emailKantor}</span>
                                  </div>
                                )}
                                {g.emailPribadi && (
                                  <div className="flex items-center gap-1 text-white/55" title={g.emailPribadi}>
                                    <Mail className="h-2.5 w-2.5 shrink-0 text-amber-300/80" />
                                    <span className="truncate">{g.emailPribadi}</span>
                                  </div>
                                )}
                                {g.phone && (() => {
                                  const waDigits = normalizeWaPhone(g.phone);
                                  const waHref = waDigits
                                    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
                                        buildWaInvitationText(g, initialEvent, PUBLIC_APP_URL),
                                      )}`
                                    : null;
                                  return waHref ? (
                                    <a
                                      href={waHref}
                                      target="_blank"
                                      rel="noreferrer"
                                      title="Kirim undangan via WhatsApp"
                                      className="flex items-center gap-1 text-emerald-300/90 hover:text-emerald-200 hover:underline"
                                    >
                                      <Phone className="h-2.5 w-2.5 shrink-0" />
                                      <span className="truncate">{g.phone}</span>
                                    </a>
                                  ) : (
                                    <div className="flex items-center gap-1 text-emerald-300/90">
                                      <Phone className="h-2.5 w-2.5 shrink-0" />
                                      <span className="truncate">{g.phone}</span>
                                    </div>
                                  );
                                })()}
                                {!g.emailKantor && !g.emailPribadi && !g.phone && (
                                  <span className="text-rose-300/75">Kontak kosong</span>
                                )}
                              </div>
                            </td>

                            <td className="hidden px-2 py-1.5 text-[10px] lg:table-cell">
                              <div className="truncate font-medium text-white/80" title={g.department ?? ""}>
                                {g.department || "—"}
                              </div>
                              {g.accommodation ? (
                                <div className="mt-0.5 flex items-center gap-1 text-white/55" title={g.accommodation}>
                                  <Bus className="h-2.5 w-2.5 shrink-0 text-amber-300/80" />
                                  <span className="truncate">{g.accommodation}</span>
                                </div>
                              ) : (
                                <span className="text-white/30">—</span>
                              )}
                            </td>

                            <td className="hidden px-2 py-1.5 xl:table-cell">
                              <div className="flex flex-wrap gap-1">
                                {g.tag === "PANITIA" && (
                                  <span
                                    className={`inline-flex rounded-full border px-1.5 py-0.5 text-[9px] font-semibold ${tagInfo.cls}`}
                                  >
                                    {tagInfo.label}
                                  </span>
                                )}
                                {(g.role !== "PESERTA" || g.tag === "PESERTA") && (
                                  <span
                                    className={`inline-flex rounded-full border px-1.5 py-0.5 text-[9px] font-semibold ${roleInfo.cls}`}
                                  >
                                    {roleInfo.label}
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="px-2 py-1.5 text-[10px]">
                              <div className="flex flex-col items-start gap-0.5">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0 text-[9px] font-semibold ${
                                    g.sentAt
                                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                                      : "border-white/10 bg-white/5 text-white/40"
                                  }`}
                                  title={g.sentAt ? `${g.sentVia ?? "Sent"} (${formatTimeId(g.sentAt)})` : "Belum dikirim"}
                                >
                                  <Send className="h-2.5 w-2.5" />
                                  {g.sentAt ? `Sent${g.sentCount > 1 ? ` ${g.sentCount}×` : ""}` : "Belum"}
                                </span>
                                {g.firstOpenedAt ? (
                                  <span
                                    className="inline-flex items-center gap-1 text-[10px] text-sky-300"
                                    title={`Pertama: ${formatTimeId(g.firstOpenedAt)}`}
                                  >
                                    <Eye className="h-2.5 w-2.5 shrink-0" />
                                    {g.openCount}×
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[9px] text-white/35">
                                    <EyeOff className="h-2.5 w-2.5" />
                                    Belum buka
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="px-2 py-1.5">
                              <div className="flex flex-col items-start gap-0.5">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9px] font-semibold ${rsvpInfo.cls}`}
                                >
                                  <span className={`h-1.5 w-1.5 rounded-full ${rsvpInfo.dot}`} />
                                  {rsvpInfo.label}
                                </span>
                                {g.wish && (
                                  <button
                                    type="button"
                                    onClick={() => setDetailGuest(g)}
                                    className="flex max-w-full items-center gap-1 text-left text-[10px] text-white/60 hover:text-amber-200"
                                  >
                                    <span className="truncate">{g.wish}</span>
                                    <span className="shrink-0 font-semibold text-amber-300 underline">
                                      Load more...
                                    </span>
                                  </button>
                                )}
                              </div>
                            </td>

                            <td className="px-2 py-1.5">
                              <div className="flex items-center justify-end gap-1" data-action-menu-root>
                                {canMutate && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => openEditModal(g)}
                                      className="rounded-lg border border-amber-400/30 bg-amber-400/10 p-1 text-amber-200 hover:bg-amber-400/20 cursor-pointer"
                                      title="Edit"
                                    >
                                      <Pencil className="h-3 w-3" />
                                    </button>
                                    {g.token !== "demo" && (
                                      <button
                                        type="button"
                                        onClick={() => setDeleteTarget(g)}
                                        className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                                        title="Hapus"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    )}
                                  </>
                                )}
                                <div className="relative">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActionMenuGuestId((prev) => (prev === g.id ? null : g.id))
                                    }
                                    className="inline-flex items-center gap-0.5 rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[10px] font-semibold text-white/80 hover:border-[#c69a2f]/50 hover:text-[#edd58c] cursor-pointer"
                                    title="Bagikan / Copy Undangan"
                                  >
                                    <span>Kirim</span>
                                    <ChevronDown className="h-3 w-3" />
                                  </button>
                                  {actionMenuGuestId === g.id && (
                                    <div className="absolute right-0 top-full z-50 mt-1 w-40 overflow-hidden rounded-xl border border-[#c69a2f]/45 bg-[#0d0f12] p-1 shadow-[0_14px_34px_rgba(0,0,0,0.85)]">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          copyInviteLink(g);
                                          setActionMenuGuestId(null);
                                        }}
                                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] text-white/90 hover:bg-white/10 cursor-pointer"
                                      >
                                        <Copy className="h-3.5 w-3.5 text-white/70" />
                                        <span>Copy Link</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          copyWaInvitation(g);
                                          setActionMenuGuestId(null);
                                        }}
                                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] text-emerald-300 hover:bg-white/10 cursor-pointer"
                                      >
                                        <MessageSquareText className="h-3.5 w-3.5" />
                                        <span>Copy WA</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          copyTeamsInvitation(g);
                                          setActionMenuGuestId(null);
                                        }}
                                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] text-sky-300 hover:bg-white/10 cursor-pointer"
                                      >
                                        <Users className="h-3.5 w-3.5" />
                                        <span>Copy Teams</span>
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Bottom Server-Side Pagination Bar */}
              <div className="flex flex-col gap-3 border-t border-white/10 bg-black/30 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-3 text-white/60">
                  <span>
                    Menampilkan{" "}
                    <strong className="text-white">
                      {startRow}–{endRow}
                    </strong>{" "}
                    dari <strong className="text-white">{pagination.total}</strong> peserta
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span>Tampilkan</span>
                    <DarkSelect
                      className="w-[68px]"
                      menuClassName="min-w-[68px]"
                      direction="up"
                      ariaLabel="Jumlah data per halaman"
                      value={String(pageSize)}
                      onChange={(val) => {
                        setPageSize(Number(val));
                        setPage(1);
                      }}
                      options={[10, 20, 50, 100].map((sz) => ({
                        value: String(sz),
                        label: String(sz),
                      }))}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    disabled={pagination.page <= 1 || loadingList}
                    onClick={() => setPage(1)}
                    className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-white/75 hover:bg-white/10 disabled:opacity-35"
                    aria-label="Halaman pertama"
                  >
                    <ChevronsLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={pagination.page <= 1 || loadingList}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-white/75 hover:bg-white/10 disabled:opacity-35"
                    aria-label="Sebelumnya"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>

                  {pageNumbers.map((item, idx) =>
                    item === "dots" ? (
                      <span key={`dots-${idx}`} className="px-1.5 text-white/40">
                        ...
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setPage(item)}
                        className={`min-w-[28px] rounded-lg px-2 py-1 text-xs font-semibold transition ${
                          item === pagination.page
                            ? "bg-amber-300 text-zinc-950"
                            : "border border-white/10 bg-white/5 text-white/75 hover:bg-white/10"
                        }`}
                      >
                        {item}
                      </button>
                    ),
                  )}

                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages || loadingList}
                    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                    className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-white/75 hover:bg-white/10 disabled:opacity-35"
                    aria-label="Berikutnya"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages || loadingList}
                    onClick={() => setPage(pagination.totalPages)}
                    className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-white/75 hover:bg-white/10 disabled:opacity-35"
                    aria-label="Halaman terakhir"
                  >
                    <ChevronsRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : tab === "access" && isSuperAdmin ? (
          <AdminAccessPanel onNotify={notify} />
        ) : tab === "settings" && isSuperAdmin ? (
          /* Settings Tab */
          <form
            onSubmit={handleSaveEvent}
            className="space-y-5 rounded-3xl border border-[#c69a2f]/30 bg-[#14171d] p-5 sm:p-7"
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
                Hanya QR yang berstatus &ldquo;Buka&rdquo; yang muncul di undangan tamu &amp; dapat di-scan. <span className="text-emerald-300/80 font-medium">(Auto-save aktif saat item diklik)</span>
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
        ) : tab === "survey" ? (
          <AdminSurveyPanel />
        ) : null}
      </div>

      {/* Shared Create & Edit Guest Modal */}
      <GuestFormModal
        open={formModalOpen}
        mode={formMode}
        initialValues={formInitialValues}
        saving={savingGuest}
        onClose={() => !savingGuest && setFormModalOpen(false)}
        onSubmit={handleSaveGuestForm}
      />

      {/* Detail & Full Wish Modal */}
      <GuestDetailModal
        guest={detailGuest}
        event={initialEvent}
        canMutate={canMutate}
        enabledQrCategories={eventForm.enabledQrCategories}
        onClose={() => setDetailGuest(null)}
        onEdit={(g) => openEditModal(g)}
        onCopyLink={copyInviteLink}
        onCopyWaText={copyWaInvitation}
        onCopyTeamsText={copyTeamsInvitation}
        onCheckInAction={handleCheckInAction}
        onSentAction={handleSentAction}
      />

      {/* Centered Mobile-Friendly Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Data Peserta"
        message={
          deleteTarget
            ? `Yakin ingin menghapus "${deleteTarget.name}"${deleteTarget.nik ? ` (${deleteTarget.nik})` : ""}? Data RSVP dan check-in peserta ini juga akan terhapus permanen.`
            : ""
        }
        confirmLabel="Ya, Hapus"
        variant="danger"
        loading={deleting}
        onConfirm={confirmDeleteGuest}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={scanUnlockConfirmOpen}
        title="Buka Blokir PIN Scanner"
        message="Reset batas percobaan PIN scanner untuk jaringan/IP Anda saat ini? Hanya percobaan yang sedang diblokir yang akan dibuka."
        confirmLabel="Buka Blokir"
        variant="primary"
        loading={scanUnlocking}
        onConfirm={confirmScanUnlock}
        onCancel={() => !scanUnlocking && setScanUnlockConfirmOpen(false)}
      />

      {/* Centered Mobile-Friendly Export CSV Confirmation Modal */}
      {exportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#c69a2f]/45 bg-[#14171d] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#edd58c]">
                  Export Data Peserta (CSV)
                </h3>
                <p className="mt-0.5 text-xs text-white/60">
                  Menyesuaikan filter &amp; urutan aktif ({pagination.total} data).
                </p>
              </div>
              <button
                type="button"
                disabled={exportStatus === "progress"}
                onClick={() => setExportModalOpen(false)}
                className="rounded-lg p-1 text-white/50 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-white/75">
                  Nama File
                </label>
                <div className="flex items-center overflow-hidden rounded-xl border border-white/15 bg-black/50 focus-within:border-[#c69a2f]">
                  <input
                    ref={exportInputRef}
                    type="text"
                    value={exportFilename}
                    onChange={(e) => setExportFilename(e.target.value)}
                    disabled={exportStatus === "progress"}
                    className="min-w-0 flex-1 bg-transparent px-3 py-2 text-xs text-white outline-none"
                  />
                  <span className="border-l border-white/10 bg-white/5 px-2.5 py-2 font-mono text-xs text-[#edd58c]">
                    .csv
                  </span>
                </div>
              </div>

              {exportStatus !== "idle" && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={exportStatus === "error" ? "text-rose-300" : "text-emerald-300"}>
                      {exportStatus === "progress"
                        ? "Menyiapkan & mengunduh CSV..."
                        : exportStatus === "done"
                          ? "Unduhan selesai!"
                          : "Gagal mengekspor CSV."}
                    </span>
                    <span className="font-mono text-white/60">{exportProgressPct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        exportStatus === "error" ? "bg-rose-400" : "bg-emerald-400"
                      }`}
                      style={{ width: `${exportProgressPct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={exportStatus === "progress"}
                onClick={() => setExportModalOpen(false)}
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white/80 hover:bg-white/10 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={exportStatus === "progress"}
                onClick={() => void handleConfirmExport()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-black hover:bg-emerald-400 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                {exportStatus === "progress" ? "Mengunduh..." : "Download CSV"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Centered Mobile-Friendly Logout Confirmation */}
      <ConfirmDialog
        open={logoutConfirmOpen}
        title="Keluar dari Admin?"
        message="Anda yakin ingin mengakhiri sesi Admin Dashboard saat ini?"
        confirmLabel="Ya, Keluar"
        variant="danger"
        onConfirm={() => {
          setLogoutConfirmOpen(false);
          void handleLogout();
        }}
        onCancel={() => setLogoutConfirmOpen(false)}
      />
    </main>
  );
}
