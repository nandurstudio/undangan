import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown, Trophy } from "lucide-react";

import DoorprizeSearch from "@/components/doorprize/DoorprizeSearch";
import { DOORPRIZE_MANAGEMENT_EXCLUSION } from "@/lib/doorprize-exclusions";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Daftar Pemenang Doorprize",
  description: "Cari peserta dan cek status pemenang doorprize KNGREAT 2026.",
};

type DoorprizePageProps = {
  searchParams: Promise<{
    q?: string | string[];
    page?: string | string[];
    pageSize?: string | string[];
    sort?: string | string[];
    dir?: string | string[];
  }>;
};

const PAGE_SIZES = [10, 20, 50] as const;
type SortKey = "name" | "department" | "status" | "hadiah" | "wonAt";
type SortDir = "asc" | "desc";

function firstParam(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

function formatWonAt(iso: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(iso) + " WIB";
}

function buildHref(
  q: string,
  page: number,
  pageSize: number,
  sort: SortKey,
  dir: SortDir,
) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));
  params.set("sort", sort);
  params.set("dir", dir);
  return `/doorprize?${params.toString()}`;
}

function sortIcon(active: boolean, dir: SortDir) {
  if (!active) return <ArrowUpDown className="h-3 w-3 shrink-0" />;
  return dir === "asc"
    ? <ArrowUp className="h-3 w-3 shrink-0" />
    : <ArrowDown className="h-3 w-3 shrink-0" />;
}

export default async function DoorprizeViewPage({ searchParams }: DoorprizePageProps) {
  const sp = await searchParams;
  const q = (firstParam(sp.q) ?? "").trim();
  const parsedPage = Number.parseInt(firstParam(sp.page) ?? "1", 10);
  const requestedPageSize = Number.parseInt(firstParam(sp.pageSize) ?? "20", 10);
  const pageSize = PAGE_SIZES.includes(requestedPageSize as (typeof PAGE_SIZES)[number])
    ? requestedPageSize
    : 20;
  const sortCandidate = firstParam(sp.sort);
  const sort: SortKey =
    sortCandidate === "department" ||
    sortCandidate === "status" ||
    sortCandidate === "hadiah" ||
    sortCandidate === "wonAt"
      ? sortCandidate
      : "name";
  const dir: SortDir = firstParam(sp.dir) === "desc" ? "desc" : "asc";
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const event = await prisma.event.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true },
  });

  if (!event) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[#0d0f12] p-6 text-white">
        <p className="text-sm text-white/70">Belum ada event aktif.</p>
      </main>
    );
  }

  const where = q
    ? {
        eventId: event.id,
        doorprizeWinner: { isNot: null },
        ...DOORPRIZE_MANAGEMENT_EXCLUSION,
        OR: [
          { name: { contains: q, mode: "insensitive" as const } },
          { nik: { contains: q, mode: "insensitive" as const } },
          { department: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : {
        eventId: event.id,
        doorprizeWinner: { isNot: null },
        ...DOORPRIZE_MANAGEMENT_EXCLUSION,
      };

  const orderBy =
    sort === "department"
      ? [{ department: dir }, { name: "asc" as const }]
      : sort === "status"
        ? [{ doorprizeWinner: { claimedAt: dir } }, { name: "asc" as const }]
        : sort === "hadiah"
          ? [{ doorprizeWinner: { doorprize: { description: dir } } }, { name: "asc" as const }]
          : sort === "wonAt"
            ? [{ doorprizeWinner: { wonAt: dir } }, { name: "asc" as const }]
            : [{ name: dir }, { createdAt: "asc" as const }];

  const total = await prisma.guest.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const guests = await prisma.guest.findMany({
    where,
    orderBy,
    skip: (safePage - 1) * pageSize,
    take: pageSize,
    select: {
      id: true,
      name: true,
      department: true,
    },
  });
  const winners = guests.length
    ? await prisma.doorprizeWinner.findMany({
        where: { guestId: { in: guests.map((guest) => guest.id) } },
        select: {
          guestId: true,
          wonAt: true,
          claimedAt: true,
          claimedBy: true,
          doorprize: { select: { description: true } },
        },
      })
    : [];
  const winnerByGuestId = new Map(
    winners.map((winner) => [winner.guestId, winner]),
  );
  const startRow = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endRow = Math.min(total, safePage * pageSize);

  const toggleDir = (key: SortKey) =>
    sort === key && dir === "asc" ? "desc" : "asc";

  return (
    <main className="min-h-dvh overflow-x-hidden bg-[#0d0f12] px-3 py-6 text-white sm:px-6 sm:py-8">
      <div className="mx-auto w-full max-w-6xl">
        <header className="rounded-2xl border border-[#c69a2f]/35 bg-[#14171d] px-4 py-5 shadow-[0_18px_50px_rgba(0,0,0,0.35)] sm:px-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#c69a2f]/40 bg-[#c69a2f]/10 text-[#edd58c]">
              <Trophy className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#edd58c]/75">
                Pengumuman Resmi
              </p>
              <h1 className="mt-1 text-lg font-bold text-white sm:text-2xl">
                Daftar Pemenang Doorprize
              </h1>
              <p className="mt-1 text-xs text-white/55">{event.title}</p>
            </div>
          </div>
        </header>

        <section className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-[#14171d]">
          <div className="border-b border-white/10 p-3 sm:p-4">
            <DoorprizeSearch
              initialQuery={q}
              initialPageSize={pageSize}
              sort={sort}
              dir={dir}
            />
          </div>

          <div className="flex items-center justify-between gap-3 px-3 py-2 text-[11px] text-white/55 sm:px-4">
            <span>
              {total === 0 ? "Tidak ada data" : `Menampilkan ${startRow}-${endRow} dari ${total} peserta`}
            </span>
            {q && (
              <Link
                href="/doorprize"
                className="shrink-0 text-[#edd58c] hover:underline"
              >
                Hapus pencarian
              </Link>
            )}
          </div>

          {guests.length === 0 ? (
            <div className="px-4 py-12 text-center text-sm text-white/45">
              Tidak ada peserta yang cocok dengan pencarian.
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <table className="w-full table-fixed border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 bg-black/35 text-[10px] font-semibold uppercase tracking-wider text-white/55">
                      <th className="w-12 px-3 py-3 text-center">No</th>
                      <th className="w-[28%] px-3 py-3">
                        <Link
                          href={buildHref(q, 1, pageSize, "name", toggleDir("name"))}
                          className="inline-flex items-center gap-1 hover:text-white"
                        >
                          Nama {sortIcon(sort === "name", dir)}
                        </Link>
                      </th>
                      <th className="w-[22%] px-3 py-3">
                        <Link
                          href={buildHref(q, 1, pageSize, "department", toggleDir("department"))}
                          className="inline-flex items-center gap-1 hover:text-white"
                        >
                          Departemen {sortIcon(sort === "department", dir)}
                        </Link>
                      </th>
                      <th className="w-[18%] px-3 py-3">
                        <Link
                          href={buildHref(q, 1, pageSize, "status", toggleDir("status"))}
                          className="inline-flex items-center gap-1 hover:text-white"
                        >
                          Status {sortIcon(sort === "status", dir)}
                        </Link>
                      </th>
                      <th className="px-3 py-3">
                        <Link
                          href={buildHref(q, 1, pageSize, "hadiah", toggleDir("hadiah"))}
                          className="inline-flex items-center gap-1 hover:text-white"
                        >
                          Hadiah {sortIcon(sort === "hadiah", dir)}
                        </Link>
                      </th>
                      <th className="w-[150px] px-3 py-3">
                        <Link
                          href={buildHref(q, 1, pageSize, "wonAt", toggleDir("wonAt"))}
                          className="inline-flex items-center gap-1 hover:text-white"
                        >
                          Waktu {sortIcon(sort === "wonAt", dir)}
                        </Link>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.07]">
                    {guests.map((guest, index) => {
                      const winner = winnerByGuestId.get(guest.id);
                      return (
                        <tr key={guest.id} className="hover:bg-white/[0.03]">
                          <td className="px-3 py-3 text-center font-mono text-[10px] text-white/45">
                            {(safePage - 1) * pageSize + index + 1}
                          </td>
                          <td className="px-3 py-3">
                            <span className="block font-semibold text-white">
                              {guest.name}
                            </span>
                          </td>
                          <td className="px-3 py-3">
                            <span className="block text-white/75">
                              {guest.department || "—"}
                            </span>
                          </td>
                          <td className="px-3 py-3">
                            {winner?.claimedAt ? (
                              <span className="inline-flex rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 text-[10px] font-bold text-emerald-300">
                                Sudah Diambil
                              </span>
                            ) : (
                              <span className="inline-flex rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-1 text-[10px] font-semibold text-amber-200/80">
                                Belum Diambil
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-3">
                            <span className="block text-[#edd58c]">
                              {winner?.doorprize.description || "—"}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-[10px] text-white/55">
                            {winner?.claimedAt
                              ? `${formatWonAt(winner.claimedAt)}${winner.claimedBy ? ` · ${winner.claimedBy}` : ""}`
                              : winner
                                ? `Diundi: ${formatWonAt(winner.wonAt)}`
                                : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-white/[0.07] md:hidden">
                {guests.map((guest, index) => {
                  const winner = winnerByGuestId.get(guest.id);
                  return (
                    <article key={guest.id} className="px-3 py-3">
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 w-8 shrink-0 text-center font-mono text-[10px] text-white/40">
                          {(safePage - 1) * pageSize + index + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <h2 className="min-w-0 truncate text-sm font-semibold text-white">{guest.name}</h2>
                            {winner?.claimedAt ? (
                              <span className="shrink-0 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 text-[9px] font-bold text-emerald-300">
                                Sudah Diambil
                              </span>
                            ) : (
                              <span className="shrink-0 rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-1 text-[9px] font-semibold text-amber-200/80">
                                Belum Diambil
                              </span>
                            )}
                          </div>
                          <p className="mt-1 truncate text-[11px] text-white/55">
                            {guest.department || "Departemen tidak tersedia"}
                          </p>
                          {winner && (
                            <div className="mt-2 rounded-xl border border-[#c69a2f]/25 bg-[#c69a2f]/[0.07] px-3 py-2">
                              <p className="text-xs font-bold text-[#edd58c]">{winner.doorprize.description}</p>
                              <p className="mt-0.5 text-[10px] text-white/45">
                                {winner.claimedAt
                                  ? `Diambil: ${formatWonAt(winner.claimedAt)}${winner.claimedBy ? ` · ${winner.claimedBy}` : ""}`
                                  : `Diundi: ${formatWonAt(winner.wonAt)}`}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}

          <div className="flex flex-col gap-2 border-t border-white/10 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <p className="text-[11px] text-white/45">
              Halaman {safePage} dari {totalPages}
            </p>
            <nav className="flex flex-wrap items-center gap-1" aria-label="Paging">
              <Link
                aria-disabled={safePage <= 1}
                title="Halaman pertama"
                className={`rounded-lg border px-2.5 py-1.5 text-xs ${
                  safePage <= 1
                    ? "pointer-events-none border-white/5 text-white/25"
                    : "border-white/15 text-white/75 hover:border-[#c69a2f]/50 hover:text-[#edd58c]"
                }`}
                href={buildHref(q, 1, pageSize, sort, dir)}
              >
                &laquo;
              </Link>
              <Link
                aria-disabled={safePage <= 1}
                title="Sebelumnya"
                className={`rounded-lg border px-2.5 py-1.5 text-xs ${
                  safePage <= 1
                    ? "pointer-events-none border-white/5 text-white/25"
                    : "border-white/15 text-white/75 hover:border-[#c69a2f]/50 hover:text-[#edd58c]"
                }`}
                href={buildHref(q, Math.max(1, safePage - 1), pageSize, sort, dir)}
              >
                &lsaquo;
              </Link>
              {Array.from(
                new Set(
                  [1, safePage - 1, safePage, safePage + 1, totalPages].filter(
                    (p) => p >= 1 && p <= totalPages,
                  ),
                ),
              )
                .sort((a, b) => a - b)
                .map((p, idx, arr) => {
                  const prev = arr[idx - 1];
                  return (
                    <span key={p} className="inline-flex items-center gap-1">
                      {prev && p - prev > 1 && (
                        <span className="px-1 text-xs text-white/35">...</span>
                      )}
                      <Link
                        href={buildHref(q, p, pageSize, sort, dir)}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                          p === safePage
                            ? "border-[#c69a2f] bg-[#c69a2f]/20 text-[#edd58c]"
                            : "border-white/15 text-white/75 hover:border-[#c69a2f]/50 hover:text-[#edd58c]"
                        }`}
                      >
                        {p}
                      </Link>
                    </span>
                  );
                })}
              <Link
                aria-disabled={safePage >= totalPages}
                title="Berikutnya"
                className={`rounded-lg border px-2.5 py-1.5 text-xs ${
                  safePage >= totalPages
                    ? "pointer-events-none border-white/5 text-white/25"
                    : "border-white/15 text-white/75 hover:border-[#c69a2f]/50 hover:text-[#edd58c]"
                }`}
                href={buildHref(q, Math.min(totalPages, safePage + 1), pageSize, sort, dir)}
              >
                &rsaquo;
              </Link>
              <Link
                aria-disabled={safePage >= totalPages}
                title="Halaman terakhir"
                className={`rounded-lg border px-2.5 py-1.5 text-xs ${
                  safePage >= totalPages
                    ? "pointer-events-none border-white/5 text-white/25"
                    : "border-white/15 text-white/75 hover:border-[#c69a2f]/50 hover:text-[#edd58c]"
                }`}
                href={buildHref(q, totalPages, pageSize, sort, dir)}
              >
                &raquo;
              </Link>
            </nav>
          </div>
        </section>
      </div>
    </main>
  );
}
