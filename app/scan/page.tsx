import type { Metadata } from "next";

import ScannerClient from "@/components/scan/ScannerClient";
import { normalizeCategory } from "@/lib/checkin-categories";
import { getLiveStats } from "@/lib/invitation";
import { prisma } from "@/lib/prisma";
import { getScannerSessionFromCookies } from "@/lib/scanner-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Scanner Check-in QR",
  description: "Portal registrasi dan check-in QR 4 sesi KNGREAT 2026.",
};

type ScanPageProps = {
  searchParams: Promise<{ t?: string | string[]; c?: string | string[] }>;
};

export default async function ScanPage({ searchParams }: ScanPageProps) {
  const [sp, session, activeEvent] = await Promise.all([
    searchParams,
    getScannerSessionFromCookies(),
    prisma.event.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true, enabledQrCategories: true },
    }),
  ]);

  const rawToken = Array.isArray(sp.t) ? sp.t[0] : sp.t;
  const rawCategory = Array.isArray(sp.c) ? sp.c[0] : sp.c;
  const initialToken = rawToken?.trim() || null;
  const initialCategory = normalizeCategory(rawCategory);

  const initialStats =
    session && activeEvent ? await getLiveStats(activeEvent.id) : null;

  return (
    <ScannerClient
      eventTitle={activeEvent ? `${activeEvent.title} 2026` : "KNGREAT 2026"}
      initialAuthenticated={Boolean(session)}
      initialOperatorName={session?.operatorName ?? ""}
      initialToken={initialToken}
      initialCategory={initialCategory}
      initialEnabledCategories={
        activeEvent?.enabledQrCategories ?? ["ABSENSI"]
      }
      initialStats={initialStats}
    />
  );
}
