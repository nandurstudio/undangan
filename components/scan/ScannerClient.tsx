"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  CATEGORY_META,
  CHECKIN_CATEGORIES,
  type CheckInCategoryType,
} from "@/lib/checkin-categories";

type Stats = {
  totalInvited: number;
  attendingResponses: number;
  estimatedGuests: number;
  checkedInGuests: number;
};

type RecentItem = {
  id: string;
  category: CheckInCategoryType;
  checkedInAt: string;
  checkedInBy: string | null;
  guestCount: number;
  guest: {
    id: string;
    name: string;
    department: string | null;
    token: string;
  };
};

type SearchGuest = {
  id: string;
  name: string;
  department: string | null;
  token: string;
  attendance: string;
  claims: Partial<Record<CheckInCategoryType, string>>;
};

type ScanOutcome =
  | {
      type: "checked_in" | "already_checked_in" | "reopened";
      category: CheckInCategoryType;
      guest: {
        token: string;
        name: string;
        department: string | null;
        attendance: string;
      };
      checkedInAt?: string;
      checkedInBy?: string | null;
      guestCount?: number;
    }
  | {
      type: "error";
      message: string;
    };

function playBeep(kind: "ok" | "warn" | "error") {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.frequency.value = kind === "ok" ? 880 : kind === "warn" ? 520 : 260;
    osc.type = kind === "error" ? "sawtooth" : "sine";
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
  } catch {
    // Abaikan jika browser memblokir Web Audio
  }
}

function formatTimeId(iso: string) {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

export default function ScannerClient({
  eventTitle,
  initialAuthenticated,
  initialOperatorName,
  initialToken,
  initialCategory,
  initialEnabledCategories,
  initialStats,
}: {
  eventTitle: string;
  initialAuthenticated: boolean;
  initialOperatorName: string;
  initialToken: string | null;
  initialCategory: CheckInCategoryType;
  initialEnabledCategories: CheckInCategoryType[];
  initialStats: Stats | null;
}) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [operatorName, setOperatorName] = useState(
    initialOperatorName || "Petugas Meja 1",
  );
  const [pin, setPin] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [enabledCategories, setEnabledCategories] = useState<
    CheckInCategoryType[]
  >(initialEnabledCategories);

  const [stats, setStats] = useState<Stats | null>(initialStats);
  const [recentCheckIns, setRecentCheckIns] = useState<RecentItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchGuest[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [cameras, setCameras] = useState<{ id: string; label: string }[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState("");
  const [processingScan, setProcessingScan] = useState(false);
  const [outcome, setOutcome] = useState<ScanOutcome | null>(null);

  const scannerRef = useRef<{
    stop: () => Promise<void>;
    clear: () => void;
  } | null>(null);
  const lastScannedRef = useRef<{ value: string; at: number }>({
    value: "",
    at: 0,
  });
  const handledInitialTokenRef = useRef(false);

  const refreshStatus = useCallback(
    async (query = "") => {
      if (!authenticated) return;
      try {
        const res = await fetch(
          `/api/scan/status?q=${encodeURIComponent(query)}`,
        );
        if (res.status === 401) {
          setAuthenticated(false);
          return;
        }
        const data = await res.json();
        if (data.ok) {
          setStats(data.stats);
          if (Array.isArray(data.enabledQrCategories)) {
            setEnabledCategories(data.enabledQrCategories);
          }
          setRecentCheckIns(data.recentCheckIns ?? []);
          if (query.trim().length >= 2) {
            setSearchResults(data.searchResults ?? []);
          } else {
            setSearchResults([]);
          }
        }
      } catch {
        // Silent retry on next action
      }
    },
    [authenticated],
  );

  const processScanAction = useCallback(
    async (
      raw: string,
      overrideCategory?: CheckInCategoryType,
      action: "checkin" | "reopen" = "checkin",
    ) => {
      if (!raw.trim() || processingScan) return;
      setProcessingScan(true);

      const categoryToUse = overrideCategory ?? "ABSENSI";

      try {
        const res = await fetch("/api/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            raw,
            category: categoryToUse,
            action,
          }),
        });

        if (res.status === 401) {
          setAuthenticated(false);
          setProcessingScan(false);
          return;
        }

        const data = await res.json();
        if (!res.ok || !data.ok) {
          playBeep("error");
          setOutcome({
            type: "error",
            message: data.error ?? "QR Code tidak valid.",
          });
        } else {
          playBeep(
            data.status === "checked_in" || data.status === "reopened"
              ? "ok"
              : "warn",
          );
          setStats(data.stats);
          setOutcome({
            type: data.status,
            category: data.category,
            guest: data.guest,
            checkedInAt: data.checkIn?.checkedInAt,
            checkedInBy: data.checkIn?.checkedInBy,
            guestCount: data.checkIn?.guestCount,
          });
          void refreshStatus(searchQuery);
        }
      } catch {
        playBeep("error");
        setOutcome({
          type: "error",
          message: "Gagal menghubungi server check-in.",
        });
      } finally {
        setProcessingScan(false);
      }
    },
    [processingScan, refreshStatus, searchQuery],
  );

  useEffect(() => {
    if (!authenticated) return;
    const timer = window.setTimeout(() => {
      void refreshStatus();
      if (initialToken && !handledInitialTokenRef.current) {
        handledInitialTokenRef.current = true;
        void processScanAction(initialToken, initialCategory, "checkin");
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [
    authenticated,
    initialCategory,
    initialToken,
    processScanAction,
    refreshStatus,
  ]);

  useEffect(() => {
    if (!authenticated || searchQuery.trim().length < 2) return;
    const timer = window.setTimeout(() => {
      setIsSearching(true);
      void refreshStatus(searchQuery).finally(() => setIsSearching(false));
    }, 280);
    return () => window.clearTimeout(timer);
  }, [authenticated, searchQuery, refreshStatus]);

  const stopCamera = useCallback(async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch {
        // Ignore stop errors
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(
    async (explicitCameraId?: string) => {
      setCameraError("");
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        await stopCamera();

        const qr = new Html5Qrcode("qr-reader-region");
        scannerRef.current = qr;

        const targetId = explicitCameraId || selectedCameraId;
        const cameraConfig: string | MediaTrackConstraints = targetId
          ? targetId
          : { facingMode: "environment" };

        await qr.start(
          cameraConfig,
          { fps: 10, qrbox: { width: 240, height: 240 } },
          (decodedText) => {
            const now = Date.now();
            if (
              decodedText === lastScannedRef.current.value &&
              now - lastScannedRef.current.at < 3000
            ) {
              return;
            }
            lastScannedRef.current = { value: decodedText, at: now };
            void processScanAction(decodedText);
          },
          () => {
            // Ignore per-frame decode misses
          },
        );
        setCameraActive(true);

        try {
          const devices = await Html5Qrcode.getCameras();
          if (Array.isArray(devices) && devices.length > 0) {
            const mapped = devices.map((cam, idx) => ({
              id: cam.id,
              label: cam.label?.trim() || `Kamera ${idx + 1}`,
            }));
            setCameras(mapped);
            if (!targetId) {
              const back = mapped.find((c) =>
                /back|rear|environment|belakang/i.test(c.label),
              );
              setSelectedCameraId(back?.id ?? mapped[0].id);
            }
          }
        } catch {
          // Abaikan jika browser tidak mengizinkan enumerasi kamera tambahan
        }
      } catch {
        setCameraError(
          "Tidak dapat mengakses kamera. Pastikan izin kamera aktif atau gunakan pencarian manual di bawah.",
        );
        setCameraActive(false);
      }
    },
    [processScanAction, selectedCameraId, stopCamera],
  );

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, [stopCamera]);

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    if (!/^\d{4}$/.test(pin)) {
      setAuthError("Masukkan 4 digit angka PIN.");
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch("/api/scan/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin, operatorName }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setAuthError(data.error ?? "PIN tidak valid.");
        return;
      }
      setPin("");
      setAuthenticated(true);
    } catch {
      setAuthError("Gagal terhubung ke server.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await stopCamera();
    await fetch("/api/scan/auth", { method: "DELETE" });
    setAuthenticated(false);
    setOutcome(null);
  }

  if (!authenticated) {
    return (
      <main className="min-h-dvh bg-[#0d0f12] text-white flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm rounded-3xl border border-[#c69a2f]/40 bg-[#14171d]/95 p-6 sm:p-8 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c69a2f]/40 bg-[#c69a2f]/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#edd58c]">
              Portal Petugas
            </span>
            <h1 className="mt-3 font-cinzel text-2xl font-bold uppercase tracking-[0.12em] text-[#edd58c]">
              Scanner Check-in
            </h1>
            {initialToken && (
              <p className="mt-3 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-[11px] leading-relaxed text-amber-200">
                Halaman ini <strong>khusus Petugas Meja</strong>. Tamu undangan harap buka undangan lewat <strong>QR di email</strong> pakai kamera HP Anda.
              </p>
            )}
            <p className="mt-1 text-xs text-white/65">{eventTitle}</p>
          </div>

          <form onSubmit={handleUnlock} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#edd58c]/90">
                Nama Petugas / Meja
              </label>
              <input
                type="text"
                value={operatorName}
                onChange={(e) => setOperatorName(e.target.value)}
                maxLength={60}
                className="w-full rounded-xl border border-[#c69a2f]/35 bg-black/50 px-4 py-2.5 text-sm text-white outline-none focus:border-[#edd58c]"
                placeholder="Contoh: Meja Registrasi 1"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#edd58c]/90">
                PIN Scanner (4 Digit)
              </label>
              <input
                type="password"
                inputMode="numeric"
                pattern="\d{4}"
                maxLength={4}
                value={pin}
                onChange={(e) =>
                  setPin(e.target.value.replace(/\D/g, "").slice(0, 4))
                }
                className="w-full rounded-xl border border-[#c69a2f]/35 bg-black/50 px-4 py-3 text-center font-mono text-2xl tracking-[0.6em] text-[#edd58c] outline-none focus:border-[#edd58c]"
                placeholder="••••"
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
              {authLoading ? "Memverifikasi..." : "Buka Scanner"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-[#0d0f12] text-white px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-5">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#c69a2f]/30 bg-[#14171d]/90 px-4 py-3.5">
          <div>
            <h1 className="font-cinzel text-lg sm:text-xl font-bold uppercase tracking-[0.12em] text-[#edd58c]">
              Scanner {eventTitle}
            </h1>
            <p className="text-xs text-white/65">
              Petugas:{" "}
              <span className="font-semibold text-white">{operatorName}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white/80 transition hover:bg-white/10"
          >
            Kunci Scanner
          </button>
        </header>

        {/* Indikator Sesi QR Dinamis (1 Scanner Auto-Detect Semua QR) */}
        <section className="rounded-2xl border border-[#c69a2f]/30 bg-[#14171d] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-semibold text-white/85">
              Mode Dinamis: 1 Scanner mendeteksi otomatis semua jenis QR
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CHECKIN_CATEGORIES.map((cat) => {
              const isEnabled = enabledCategories.includes(cat);
              return (
                <span
                  key={cat}
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    isEnabled
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : "border-white/10 bg-black/40 text-white/40"
                  }`}
                >
                  {CATEGORY_META[cat].shortLabel}
                </span>
              );
            })}
          </div>
        </section>

        {/* Live Stats */}
        {stats && (
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-[#c69a2f]/30 bg-[#14171d] p-3.5 text-center">
              <div className="font-display text-2xl sm:text-3xl font-bold text-[#edd58c]">
                {stats.checkedInGuests}
              </div>
              <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-white/60">
                Absensi Hadir
              </div>
            </div>
            <div className="rounded-2xl border border-[#c69a2f]/30 bg-[#14171d] p-3.5 text-center">
              <div className="font-display text-2xl sm:text-3xl font-bold text-emerald-400">
                {stats.estimatedGuests}
              </div>
              <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-white/60">
                RSVP Hadir
              </div>
            </div>
            <div className="rounded-2xl border border-[#c69a2f]/30 bg-[#14171d] p-3.5 text-center">
              <div className="font-display text-2xl sm:text-3xl font-bold text-white/90">
                {stats.totalInvited}
              </div>
              <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-white/60">
                Total Tamu
              </div>
            </div>
          </div>
        )}

        {/* Result Banner / Modal */}
        {outcome && (
          <div
            className={`rounded-2xl border p-4 sm:p-5 shadow-xl transition-all ${
              outcome.type === "checked_in" || outcome.type === "reopened"
                ? "border-emerald-500/50 bg-emerald-950/50"
                : outcome.type === "already_checked_in"
                  ? "border-amber-400/60 bg-amber-950/50"
                  : "border-rose-500/50 bg-rose-950/50"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                {outcome.type === "error" ? (
                  <>
                    <span className="inline-block rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-300">
                      Gagal Diproses
                    </span>
                    <p className="mt-2 text-sm font-semibold text-rose-100">
                      {outcome.message}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          outcome.type === "checked_in" ||
                          outcome.type === "reopened"
                            ? "bg-emerald-500/25 text-emerald-300"
                            : "bg-amber-500/25 text-amber-300"
                        }`}
                      >
                        {outcome.type === "checked_in"
                          ? "Berhasil Diproses"
                          : outcome.type === "reopened"
                            ? "QR Dibuka Kembali"
                            : "Sudah Pernah Diklaim / Scan"}
                      </span>
                      <span className="rounded-full border border-[#c69a2f]/40 bg-[#c69a2f]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#edd58c]">
                        {CATEGORY_META[outcome.category].label}
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold text-white">
                      {outcome.guest.name}
                    </h2>
                    {outcome.guest.department && (
                      <p className="text-xs text-white/75">
                        {outcome.guest.department}
                      </p>
                    )}
                    {outcome.checkedInAt && (
                      <p className="mt-1.5 text-xs text-white/65">
                        Pukul {formatTimeId(outcome.checkedInAt)} WIB &bull;
                        Petugas: {outcome.checkedInBy ?? "Operator"}
                      </p>
                    )}
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                {outcome.type === "already_checked_in" && (
                  <button
                    type="button"
                    disabled={processingScan}
                    onClick={() =>
                      void processScanAction(
                        outcome.guest.token,
                        outcome.category,
                        "reopen",
                      )
                    }
                    className="rounded-lg border border-amber-400/50 bg-amber-500/20 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/30"
                  >
                    Reopen QR
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOutcome(null)}
                  className="rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Camera QR Scanner */}
        <section className="rounded-3xl border border-[#c69a2f]/35 bg-[#14171d] p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-cinzel text-base font-bold uppercase tracking-wider text-[#edd58c]">
                Kamera QR Code
              </h2>
              <p className="text-[11px] text-white/55">
                Otomatis membaca QR Absensi, Makan, Gimmick, &amp; H+7
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                cameraActive
                  ? void stopCamera()
                  : void startCamera(selectedCameraId || undefined)
              }
              className={`rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                cameraActive
                  ? "border border-rose-400/50 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30"
                  : "bg-gradient-to-r from-[#c69a2f] via-[#edd58c] to-[#917c52] text-black hover:brightness-110"
              }`}
            >
              {cameraActive ? "Matikan Kamera" : "Aktifkan Kamera"}
            </button>
          </div>

          {cameras.length > 0 && (
            <div className="mb-3 flex items-center gap-2">
              <label
                htmlFor="scanner-camera-select"
                className="shrink-0 text-[11px] font-semibold text-white/70"
              >
                Kamera:
              </label>
              <select
                id="scanner-camera-select"
                value={selectedCameraId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedCameraId(nextId);
                  if (cameraActive) {
                    void startCamera(nextId);
                  }
                }}
                className="min-w-0 flex-1 rounded-xl border border-[#c69a2f]/35 bg-[#0d0f12] px-3 py-1.5 text-xs text-white focus:border-[#edd58c] focus:outline-none"
              >
                {cameras.map((cam) => (
                  <option key={cam.id} value={cam.id}>
                    {cam.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="relative mx-auto w-full max-w-sm overflow-hidden rounded-2xl border border-[#c69a2f]/25 bg-black/60 min-h-[220px]">
            {/* Node kosong khusus dikelola html5-qrcode agar tidak bentrok dengan React DOM */}
            <div id="qr-reader-region" className="w-full" />
            {!cameraActive && (
              <div className="absolute inset-0 flex items-center justify-center px-4 text-center pointer-events-none">
                <p className="text-xs text-white/50">
                  Tekan &ldquo;Aktifkan Kamera&rdquo; untuk mulai memindai QR Code
                  tamu.
                </p>
              </div>
            )}
          </div>

          {cameraError && (
            <p className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              {cameraError}
            </p>
          )}
        </section>

        {/* Manual Search Fallback & Mitigasi Reopen */}
        <section className="rounded-3xl border border-[#c69a2f]/30 bg-[#14171d] p-4 sm:p-6">
          <h2 className="font-cinzel text-base font-bold uppercase tracking-wider text-[#edd58c]">
            Cari Tamu / Klaim Manual / Reopen QR
          </h2>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              const val = e.target.value;
              setSearchQuery(val);
              if (val.trim().length < 2) {
                setSearchResults([]);
                setIsSearching(false);
              }
            }}
            placeholder="Ketik nama, departemen, atau token tamu (min. 2 huruf)..."
            className="mt-3 w-full rounded-xl border border-[#c69a2f]/30 bg-black/50 px-4 py-2.5 text-sm text-white outline-none focus:border-[#edd58c]"
          />

          {isSearching && (
            <p className="mt-2 text-xs text-white/50">Mencari tamu...</p>
          )}

          {searchResults.length > 0 && (
            <div className="mt-3 divide-y divide-white/10 rounded-xl border border-white/10 bg-black/30">
              {searchResults.map((g) => (
                <div key={g.id} className="px-4 py-3 space-y-2">
                  <div>
                    <p className="text-sm font-semibold text-white">{g.name}</p>
                    <p className="text-xs text-white/60">
                      {g.department ?? "Umum"} &bull; Token: {g.token}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {CHECKIN_CATEGORIES.map((cat) => {
                      const claimedAt = g.claims?.[cat];
                      return (
                        <button
                          key={cat}
                          type="button"
                          disabled={processingScan}
                          onClick={() =>
                            void processScanAction(
                              g.token,
                              cat,
                              claimedAt ? "reopen" : "checkin",
                            )
                          }
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                            claimedAt
                              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:border-amber-400/50 hover:bg-amber-500/20 hover:text-amber-200"
                              : "border-[#c69a2f]/40 bg-[#c69a2f]/15 text-[#edd58c] hover:bg-[#c69a2f]/30"
                          }`}
                        >
                          {claimedAt ? "✓ " : "+ "}
                          {CATEGORY_META[cat].shortLabel}
                          {claimedAt ? " (Reopen)" : ""}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Check-ins */}
        <section className="rounded-3xl border border-[#c69a2f]/30 bg-[#14171d] p-4 sm:p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-cinzel text-base font-bold uppercase tracking-wider text-[#edd58c]">
              Aktivitas Scan Terakhir
            </h2>
            <button
              type="button"
              onClick={() => void refreshStatus(searchQuery)}
              className="text-xs font-semibold text-[#edd58c] hover:underline"
            >
              Refresh
            </button>
          </div>

          {recentCheckIns.length === 0 ? (
            <p className="text-xs text-white/50 italic">
              Belum ada aktivitas scan.
            </p>
          ) : (
            <div className="divide-y divide-white/10">
              {recentCheckIns.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {item.guest.name}
                    </p>
                    <p className="text-xs text-white/60">
                      {item.guest.department ?? "Umum"} &bull;{" "}
                      <span className="text-[#edd58c]">
                        {CATEGORY_META[item.category].shortLabel}
                      </span>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-semibold text-[#edd58c]">
                      {formatTimeId(item.checkedInAt)} WIB
                    </span>
                    <p className="text-[10px] text-white/50">
                      {item.checkedInBy ?? "Operator"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
