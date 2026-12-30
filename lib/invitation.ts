import { decryptField, decryptGuestFields } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";

export async function getInvitationByToken(token: string) {
  if (token === "preview") {
    const activeEvent = await prisma.event.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      include: {
        venues: { orderBy: { sortOrder: "asc" } },
      },
    });
    if (!activeEvent) return null;
    const now = new Date();
    return {
      id: "00000000-0000-0000-0000-000000000000",
      eventId: activeEvent.id,
      sessionId: null,
      token: "preview",
      nik: "PREVIEW-001",
      name: "John Doe",
      department: "GENERAL AFFAIR",
      emailKantor: null,
      emailPribadi: null,
      phone: null,
      accommodation: "Bus 1 — SHP Cikampek",
      tag: "PESERTA" as const,
      role: "PESERTA" as const,
      invitedCount: 1,
      sentAt: null,
      sentVia: null,
      sentCount: 0,
      firstOpenedAt: null,
      lastOpenedAt: null,
      openCount: 0,
      createdAt: now,
      updatedAt: now,
      event: activeEvent,
      session: null,
      rsvp: null,
      surveyResponse: null,
      checkIns: [],
    };
  }

  const guest = await prisma.guest.findUnique({
    where: { token },
    include: {
      event: {
        include: {
          venues: { orderBy: { sortOrder: "asc" } },
        },
      },
      session: true,
      rsvp: true,
      surveyResponse: true,
      checkIns: { orderBy: { checkedInAt: "desc" } },
    },
  });

  if (!guest) return null;
  return decryptGuestFields(guest);
}

export async function getGuestbook(eventId: string) {
  const rows = await prisma.rsvp.findMany({
    where: {
      guest: { eventId },
      wish: { not: null },
    },
    orderBy: { updatedAt: "desc" },
    take: 50,
    include: {
      guest: {
        select: { name: true, department: true },
      },
    },
  });

  return rows.map((row) => ({
    ...row,
    guest: {
      name: decryptField(row.guest.name) ?? "",
      department: decryptField(row.guest.department),
    },
  }));
}

export async function getLiveStats(eventId: string) {
  const [attending, guestSum, checkInSum, totalInvited] = await Promise.all([
    prisma.rsvp.count({
      where: { guest: { eventId }, attendance: "HADIR" },
    }),
    prisma.rsvp.aggregate({
      where: { guest: { eventId }, attendance: "HADIR" },
      _sum: { guestCount: true },
    }),
    prisma.checkIn.aggregate({
      where: { guest: { eventId }, category: "ABSENSI" },
      _sum: { guestCount: true },
    }),
    prisma.guest.count({ where: { eventId } }),
  ]);

  return {
    totalInvited,
    attendingResponses: attending,
    estimatedGuests: guestSum._sum.guestCount ?? 0,
    checkedInGuests: checkInSum._sum.guestCount ?? 0,
  };
}

export function checkRevealTime(revealAt: Date) {
  return Date.now() >= revealAt.getTime();
}
