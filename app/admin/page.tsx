import type { Metadata } from "next";

import AdminClient from "@/components/admin/AdminClient";
import { getAdminSessionFromCookies } from "@/lib/admin-auth";
import { queryAdminGuests } from "@/lib/admin-guests-query";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  description: "Kelola tamu undangan, RSVP, check-in, dan PIN scanner.",
};

const EMPTY_SUMMARY = {
  total: 0,
  hadir: 0,
  tidakHadir: 0,
  diwakilkan: 0,
  menunggu: 0,
  checkedIn: 0,
  sent: 0,
  notSent: 0,
  opened: 0,
  notOpened: 0,
  missingEmail: 0,
  missingWa: 0,
  picBis: 0,
  pic: 0,
  tagPeserta: 0,
  tagPanitia: 0,
};

const EMPTY_PAGINATION = {
  page: 1,
  pageSize: 20,
  total: 0,
  totalPages: 1,
};

export default async function AdminPage() {
  const session = await getAdminSessionFromCookies();

  if (!session) {
    return (
      <AdminClient
        initialAuthenticated={false}
        initialSession={null}
        initialEvent={null}
        initialGuests={[]}
        initialPagination={EMPTY_PAGINATION}
        initialSummary={EMPTY_SUMMARY}
      />
    );
  }

  const event = await prisma.event.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
  });

  const allowedDepts =
    session.role !== "SUPERADMIN" && session.departments.length > 0
      ? session.departments
      : undefined;

  const initialData = event
    ? await queryAdminGuests(
        event.id,
        {
          q: "",
          page: 1,
          pageSize: 20,
          sortBy: "name",
          sortDir: "asc",
          filter: "ALL",
          filters: [],
          roleFilter: "ALL",
          roles: [],
          tagFilter: "ALL",
          tags: [],
        },
        allowedDepts,
      )
    : {
        guests: [],
        pagination: EMPTY_PAGINATION,
        summary: EMPTY_SUMMARY,
      };

  return (
    <AdminClient
      initialAuthenticated
      initialSession={session}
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
              scannerPin: session.role === "GROUP_ADMIN" ? "" : event.scannerPin,
              enabledQrCategories: event.enabledQrCategories,
              quote: event.quote ?? "",
            }
          : null
      }
      initialGuests={initialData.guests}
      initialPagination={initialData.pagination}
      initialSummary={initialData.summary}
    />
  );
}
