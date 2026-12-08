import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../lib/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL belum di-set.");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const eventData = {
  title: "KNGREAT",
  subtitle: "GRAMMY",
  hostNames: "KALBE NUTRITIONALS",
  eventDate: new Date("2026-12-14T08:00:00+07:00"),
  venue: "Mercure Hotel Karawang",
  address:
    "Jl. Galuh Mas Raya, Kec. Telukjambe Bar., Kabupaten Karawang, Jawa Barat 41361",
  mapsUrl: "https://maps.google.com/?q=Mercure+Karawang,+Jl.+Galuh+Mas+Raya,+Karawang",
  quote: null,
};

const venues = [
  {
    name: "Mercure Hotel Karawang",
    address:
      "Jl. Galuh Mas Raya, Kec. Telukjambe Bar., Kabupaten Karawang, Jawa Barat 41361",
    mapsUrl: "https://maps.google.com/?q=Mercure+Karawang,+Jl.+Galuh+Mas+Raya,+Karawang",
    embedUrl:
      "https://www.google.com/maps?q=Mercure+Karawang,+Jl.+Galuh+Mas+Raya,+Karawang&output=embed",
    sortOrder: 1,
  },
];

async function main() {
  const event = await prisma.event.upsert({
    where: { slug: "contoh-2026" },
    update: eventData,
    create: { slug: "contoh-2026", ...eventData },
  });

  for (const name of ["Sesi 1", "Sesi 2"]) {
    await prisma.session.upsert({
      where: { eventId_name: { eventId: event.id, name } },
      update: {},
      create: { eventId: event.id, name, quota: 100 },
    });
  }

  await prisma.venue.deleteMany({ where: { eventId: event.id } });
  await prisma.venue.createMany({
    data: venues.map((venue) => ({ ...venue, eventId: event.id })),
  });

  const session = await prisma.session.findFirst({
    where: { eventId: event.id },
    orderBy: { name: "asc" },
  });

  const demoGuest = await prisma.guest.upsert({
    where: { token: "demo" },
    update: {
      eventId: event.id,
      sessionId: session?.id,
      name: "John Doe",
      department: "SHP PLant Digitalization",
      accommodation: "Bus 1 — SHP Cikampek",
      invitedCount: 1,
    },
    create: {
      eventId: event.id,
      sessionId: session?.id,
      token: "demo",
      name: "John Doe",
      department: "SHP PLant Digitalization",
      accommodation: "Bus 1 — SHP Cikampek",
      invitedCount: 1,
    },
  });

  // Simulasi dummy chat dengan beberapa kondisi: HADIR & TIDAK_HADIR
  const dummyGuests = [
    {
      token: "demo-guest-1",
      name: "Jane Smith",
      department: "Quality Assurance",
      attendance: "HADIR" as const,
      guestCount: 1,
      wish: "Selamat atas terselenggaranya KNGREAT 2026! Semoga Kalbe Nutritionals makin solid, inovatif, dan terus bertumbuh.",
    },
    {
      token: "demo-guest-2",
      name: "Michael Tan",
      department: "Supply Chain & Logistics",
      attendance: "TIDAK_HADIR" as const,
      guestCount: 0,
      wish: "Mohon maaf yang sebesar-besarnya belum bisa hadir langsung karena ada dinas luar kota yang mendesak. Sukses selalu untuk seluruh tim!",
    },
    {
      token: "demo-guest-3",
      name: "Siti Rahmawati",
      department: "Human Capital",
      attendance: "HADIR" as const,
      guestCount: 1,
      wish: "Senang sekali bisa ikut merayakan acara puncak KNGREAT 2026! Sampai jumpa di Mercure Hotel Karawang.",
    },
    {
      token: "demo-guest-4",
      name: "Budi Santoso",
      department: "Engineering & Maintenance",
      attendance: "HADIR" as const,
      guestCount: 1,
      wish: "Siap hadir tepat waktu! Mari kita bersama-sama GRAMMY di KNGREAT 2026.",
    },
  ];

  // Pastikan demo guest memiliki RSVP awal
  await prisma.rsvp.upsert({
    where: { guestId: demoGuest.id },
    update: {
      attendance: "HADIR",
      guestCount: 1,
      wish: "Semoga sukses dan berkah untuk agenda KNGREAT 2026 tahun ini!",
    },
    create: {
      guestId: demoGuest.id,
      attendance: "HADIR",
      guestCount: 1,
      wish: "Semoga sukses dan berkah untuk agenda KNGREAT 2026 tahun ini!",
    },
  });

  for (const g of dummyGuests) {
    const guestRecord = await prisma.guest.upsert({
      where: { token: g.token },
      update: {
        eventId: event.id,
        sessionId: session?.id,
        name: g.name,
        department: g.department,
        invitedCount: 1,
      },
      create: {
        eventId: event.id,
        sessionId: session?.id,
        token: g.token,
        name: g.name,
        department: g.department,
        invitedCount: 1,
      },
    });

    await prisma.rsvp.upsert({
      where: { guestId: guestRecord.id },
      update: {
        attendance: g.attendance,
        guestCount: g.guestCount,
        delegateNik: null,
        wish: g.wish,
      },
      create: {
        guestId: guestRecord.id,
        attendance: g.attendance,
        guestCount: g.guestCount,
        delegateNik: null,
        wish: g.wish,
      },
    });
  }

  console.log(`Seed selesai: event "${event.title}" (${event.slug})`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
