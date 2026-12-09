import type { Metadata } from "next";

import AdminClient from "@/components/admin/AdminClient";
import { getAdminSessionFromCookies } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  description: "Kelola tamu undangan, RSVP, check-in, dan PIN scanner.",
};

export default async function AdminPage() {
  const session = await getAdminSessionFromCookies();

  if (!session) {
    return (
      <AdminClient
        initialAuthenticated={false}
        initialEvent={null}
        initialGuests={[]}
      />
    );
  }

  const event = await prisma.event.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
  });

  const guests = event
    ? await prisma.guest.findMany({
        where: { eventId: event.id },
        orderBy: { createdAt: "desc" },
        include: {
          rsvp: {
            select: {
              attendance: true,
              guestCount: true,
              wish: true,
            },
          },
          checkIns: {
            orderBy: { checkedInAt: "desc" },
            select: {
              category: true,
              checkedInAt: true,
              checkedInBy: true,
            },
          },
        },
      })
    : [];

  return (
    <AdminClient
      initialAuthenticated
      initialEvent={
        event
          ? {
              id: event.id,
              title: event.title,
              subtitle: event.subtitle ?? "",
              hostNames: event.hostNames,
              eventDate: event.eventDate.toISOString(),
              venue: event.venue ?? "",
              address: event.address ?? "",
              scannerPin: event.scannerPin,
              enabledQrCategories: event.enabledQrCategories,
              quote: event.quote ?? "",
            }
          : null
      }
      initialGuests={guests.map((g) => {
        const absensi = g.checkIns.find((c) => c.category === "ABSENSI");
        return {
          id: g.id,
          token: g.token,
          name: g.name,
          department: g.department,
          phone: g.phone,
          accommodation: g.accommodation,
          invitedCount: g.invitedCount,
          firstOpenedAt: g.firstOpenedAt?.toISOString() ?? null,
          lastOpenedAt: g.lastOpenedAt?.toISOString() ?? null,
          openCount: g.openCount,
          attendance: g.rsvp?.attendance ?? "MENUNGGU",
          rsvpGuestCount: g.rsvp?.guestCount ?? 0,
          wish: g.rsvp?.wish ?? null,
          checkedInAt: absensi?.checkedInAt.toISOString() ?? null,
          checkedInBy: absensi?.checkedInBy ?? null,
          claims: Object.fromEntries(
            g.checkIns.map((c) => [c.category, c.checkedInAt.toISOString()]),
          ),
        };
      })}
    />
  );
}
