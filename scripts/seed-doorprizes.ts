import "dotenv/config";
import { prisma } from "../lib/prisma";

const DOORPRIZES_ORDERED = [
  // Urutan dari bawah ke atas (Sheet 2: baris 20 -> baris 3)
  { description: "Voucher Indomaret 50.000", jumlah: 50 },
  { description: "Voucher Indomaret 100.000", jumlah: 25 },
  { description: "ECENTIO TUMBLR NAVY", jumlah: 3 },
  { description: "KiiP DTH20 OWS Ear Clip Earphone", jumlah: 5 },
  { description: "Atria Queen Fry Pan Panci Masak Isi 2 Alumunium Aloy 20X4CM & 26X4.7CM", jumlah: 10 },
  { description: "KIIP WIRELESS Y6 ROUND BLUETOOTH WIRELESS SPEAKER PORTABLE", jumlah: 5 },
  { description: "ecentio Chopper Blender Daging Kaca 2L 250W 6 Pisau Stainless Steel 304", jumlah: 5 },
  { description: "KIIP E33C POWER BANK SLIM 10000MAH DUAL INPUT TYPE-C MICRO USB PORT", jumlah: 5 },
  { description: "Oxone OX605 Set Pisau Dapur NEW VERSION Free Talenan", jumlah: 5 },
  { description: "PHILIPS SETRIKA DST0510", jumlah: 5 },
  { description: "Advance Digitals Oven Listrik Votre V-120 ukuran 12L", jumlah: 5 },
  { description: "HAN RIVER VACUUM CLEANER PORTABLE HISAP DAN MENGEPEL HRXCQ01 - PUTIH + ALAT PEL", jumlah: 5 },
  { description: "TAS KOPER POLO CITY HARDCASE SIZE 24 INCH - 073 - PLATINUM SILVER", jumlah: 3 },
  { description: "XIAOMI BAND ACTIVE SERIES | BAND 9 ACTIVE", jumlah: 3 },
  { description: "Blender Cosmos CB171P", jumlah: 3 },
  { description: "MITOCHIBA KIPAS ANGIN 4 IN 1 AERO SERIES 16 INCH 1733CF HITAM", jumlah: 3 },
  { description: "Midea Rice Cooker Anti Basi 1.8L – Magic Com 3in1", jumlah: 1 },
  { description: "Kulkas 2 Pintu - Inverter (Grand Prize)", jumlah: 1 },
];

async function main() {
  const event = await prisma.event.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
  });

  if (!event) {
    throw new Error("Event aktif tidak ditemukan.");
  }

  await prisma.doorprize.deleteMany({ where: { eventId: event.id } });

  await prisma.doorprize.createMany({
    data: DOORPRIZES_ORDERED.map((item, idx) => ({
      eventId: event.id,
      description: item.description,
      jumlah: item.jumlah,
      sortOrder: idx + 1,
    })),
  });

  console.log(`Berhasil memasukkan ${DOORPRIZES_ORDERED.length} hadiah doorprize ke event "${event.title}".`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
