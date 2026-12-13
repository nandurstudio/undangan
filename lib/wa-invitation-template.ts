import type { AdminEvent, AdminGuest } from "@/components/admin/types";

export const PUBLIC_APP_URL =
  process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3002";

export function normalizeWaPhone(phone: string | null | undefined): string | null {
  const digits = String(phone ?? "").replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("62")) return digits;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

function formatEventDateId(iso: string | null | undefined): string {
  if (!iso) return "Senin, 14 Desember 2026";
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso)) + " WIB";
}

export function buildWaInvitationText(
  guest: Pick<AdminGuest, "name" | "nik" | "department" | "accommodation" | "token">,
  event: Pick<AdminEvent, "title" | "subtitle" | "eventDate" | "venue" | "address"> | null,
  origin: string,
): string {
  const baseUrl = origin.replace(/\/+$/, "");
  const inviteUrl = `${baseUrl}/u/${guest.token}`;
  const eventTitle = event?.title || "KNGREAT 2026";
  const subtitle = event?.subtitle || "Kalbe Nutritionals — The Appreciation Night";
  const dateLabel = formatEventDateId(event?.eventDate);
  const venue = event?.venue || "Mercure Hotel Karawang";
  const address = event?.address ? ` — _${event.address}_` : "";

  const identityLines = [
    `Yth. Bapak/Ibu *${guest.name}*`,
    guest.nik ? `• NIK: \`\`\`${guest.nik}\`\`\`` : null,
    guest.department ? `• Departemen: *${guest.department}*` : null,
    guest.accommodation ? `• Transportasi / Bis: *${guest.accommodation}*` : null,
  ].filter(Boolean);

  return [
    `✨ *UNDANGAN RESMI ${eventTitle.toUpperCase()}* ✨`,
    `_${subtitle}_`,
    "",
    ...identityLines,
    "",
    `Dengan hormat, kami mengundang Bapak/Ibu untuk menghadiri acara puncak penghargaan *${eventTitle}*:`,
    `📅 *${dateLabel}*`,
    `📍 *${venue}*${address}`,
    "",
    `Silakan buka undangan digital, konfirmasi kehadiran *(RSVP)*, dan akses *QR Code* tiket Anda melalui tautan pribadi berikut:`,
    `🔗 ${inviteUrl}`,
    "",
    `_Mohon segera melakukan konfirmasi kehadiran melalui tautan di atas dan simpan QR Code Anda untuk registrasi di lokasi._`,
    "",
    `Atas perhatian dan kehadirannya, kami ucapkan terima kasih.`,
    `*Panitia ${eventTitle} — Kalbe Nutritionals*`,
  ].join("\n");
}

export function buildTeamsInvitationText(
  guest: Pick<AdminGuest, "name" | "nik" | "department" | "accommodation" | "token">,
  event: Pick<AdminEvent, "title" | "subtitle" | "eventDate" | "venue" | "address"> | null,
  origin: string,
): string {
  const baseUrl = origin.replace(/\/+$/, "");
  const inviteUrl = `${baseUrl}/u/${guest.token}`;
  const eventTitle = event?.title || "KNGREAT 2026";
  const subtitle = event?.subtitle || "Kalbe Nutritionals — The Appreciation Night";
  const dateLabel = formatEventDateId(event?.eventDate);
  const venue = event?.venue || "Mercure Hotel Karawang";
  const address = event?.address ? ` — _${event.address}_` : "";

  const identityLines = [
    `Yth. Bapak/Ibu **${guest.name}**`,
    guest.nik ? `- NIK: \`${guest.nik}\`` : null,
    guest.department ? `- Departemen: **${guest.department}**` : null,
    guest.accommodation ? `- Transportasi / Bis: **${guest.accommodation}**` : null,
  ].filter(Boolean);

  return [
    `✨ **UNDANGAN RESMI ${eventTitle.toUpperCase()}** ✨`,
    `_${subtitle}_`,
    "",
    ...identityLines,
    "",
    `Dengan hormat, kami mengundang Bapak/Ibu untuk menghadiri acara puncak penghargaan **${eventTitle}**:`,
    `- 📅 **${dateLabel}**`,
    `- 📍 **${venue}**${address}`,
    "",
    `Silakan buka undangan digital, konfirmasi kehadiran **(RSVP)**, dan akses **QR Code** tiket Anda melalui tautan pribadi berikut:`,
    `🔗 [Buka Undangan & QR Tiket](${inviteUrl}) (${inviteUrl})`,
    "",
    `_Mohon segera melakukan konfirmasi kehadiran melalui tautan di atas dan simpan QR Code Anda untuk registrasi di lokasi._`,
    "",
    `Atas perhatian dan kehadirannya, kami ucapkan terima kasih.`,
    `**Panitia ${eventTitle} — Kalbe Nutritionals**`,
  ].join("\n");
}
