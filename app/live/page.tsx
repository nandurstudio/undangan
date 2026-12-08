import type { Metadata } from "next";

import LiveWelcomeClient from "@/components/live/LiveWelcomeClient";
import { getLiveStats } from "@/lib/invitation";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Live Welcome Display",
  description: "Layar sambutan real-time tamu KNGREAT 2026.",
};

type LivePageProps = {
  searchParams: Promise<{ video?: string | string[] }>;
};

export default async function LivePage({ searchParams }: LivePageProps) {
  const [sp, event] = await Promise.all([
    searchParams,
    prisma.event.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        subtitle: true,
        hostNames: true,
        venue: true,
        eventDate: true,
      },
    }),
  ]);

  if (!event) {
    return (
      <main className="min-h-dvh bg-[#0d0f12] text-white flex items-center justify-center p-6">
        <p className="text-sm text-white/70">Belum ada event aktif.</p>
      </main>
    );
  }

  const [stats, recentCheckIns, recentWishes] = await Promise.all([
    getLiveStats(event.id),
    prisma.checkIn.findMany({
      where: { guest: { eventId: event.id } },
      orderBy: { checkedInAt: "desc" },
      take: 8,
      include: {
        guest: { select: { id: true, name: true, department: true } },
      },
    }),
    prisma.rsvp.findMany({
      where: { guest: { eventId: event.id }, wish: { not: null } },
      orderBy: { updatedAt: "desc" },
      take: 12,
      include: {
        guest: { select: { name: true, department: true } },
      },
    }),
  ]);

  const videoParam = Array.isArray(sp.video) ? sp.video[0] : sp.video;
  const initialVideoUrl =
    videoParam?.trim() || process.env.NEXT_PUBLIC_LIVE_VIDEO_URL || "";

  return (
    <LiveWelcomeClient
      initialEvent={{
        ...event,
        eventDate: event.eventDate.toISOString(),
      }}
      initialStats={stats}
      initialCheckIns={recentCheckIns.map((c) => ({
        id: c.id,
        checkedInAt: c.checkedInAt.toISOString(),
        guestCount: c.guestCount,
        guest: c.guest,
      }))}
      initialWishes={recentWishes.map((w) => ({
        id: w.id,
        attendance: w.attendance,
        wish: w.wish,
        updatedAt: w.updatedAt.toISOString(),
        guest: w.guest,
      }))}
      initialVideoUrl={initialVideoUrl}
    />
  );
}
