/**
 * Skenario Uji Coba Pengiriman Pesan Berantai (Multi-Channel Blast)
 * Target uji coba: Nandang Duryat (PLANT GENERAL) -> 3 destinasi (Email Pribadi, Email Kantor, WhatsApp)
 *
 * Cara pakai:
 *   node scripts/test-blast-scenario.mjs --dry-run   (default: preview payload & template tanpa kirim sungguhan)
 *   node scripts/test-blast-scenario.mjs --send      (kirim jika SMTP_HOST / WA_WEBHOOK_URL sudah diset di .env)
 */

import "dotenv/config";

const args = new Set(process.argv.slice(2));
const shouldSend = args.has("--send");

// Data kandidat uji coba diambil dari environment agar tidak menyimpan PII karyawan di repositori
const recipient = {
  nik: process.env.TEST_NIK || "K00000000",
  name: process.env.TEST_NAME || "John Doe",
  department: process.env.TEST_DEPARTMENT || "Corporate Digital & IT",
  token: process.env.TEST_TOKEN || "demo",
  emailPribadi: process.env.TEST_EMAIL_PRIBADI || "john.doe@example.com",
  emailKantor: process.env.TEST_EMAIL_KANTOR || "john.doe@company.example.com",
  whatsapp: process.env.TEST_WA || "081200000000",
};

const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://kngreat.com").replace(/\/+$/, "");
const invitationUrl = `${baseUrl}/u/${encodeURIComponent(recipient.token)}`;

/** Normalisasi nomor HP Indonesia (08xx / +628xx -> 628xx) */
function normalizeWaNumber(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("62")) return digits;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

/** Template pesan WhatsApp dengan personalisasi Nama & Departemen */
function buildWhatsAppMessage(p, url) {
  return [
    `Yth. Bapak/Ibu *${p.name}*`,
    `Departemen: *${p.department}*`,
    "",
    `Dengan hormat, kami mengundang Bapak/Ibu untuk menghadiri acara puncak penghargaan *KNGREAT 2026 — GRAMMY* Kalbe Nutritionals:`,
    `📅 Senin, 14 Desember 2026`,
    `📍 Mercure Hotel Karawang`,
    "",
    `Silakan buka undangan digital, konfirmasi kehadiran (RSVP), dan akses QR Code tiket Anda melalui tautan pribadi berikut:`,
    `${url}`,
    "",
    `Atas perhatian dan kehadirannya, kami ucapkan terima kasih.`,
    `_Panitia KNGREAT 2026 — Kalbe Nutritionals_`,
  ].join("\n");
}

/** Template Email HTML & Plaintext dengan personalisasi Nama & Departemen */
function buildEmailPayload(p, url, toEmail, channelLabel) {
  const subject = `Undangan Resmi KNGREAT 2026 — ${p.name} (${p.department})`;
  const text = [
    `Yth. Bapak/Ibu ${p.name} (${p.department}),`,
    "",
    `Kami mengundang Bapak/Ibu untuk menghadiri acara puncak KNGREAT 2026 — GRAMMY Kalbe Nutritionals pada Senin, 14 Desember 2026 di Mercure Hotel Karawang.`,
    "",
    `Buka Undangan & RSVP Anda di: ${url}`,
    "",
    `Salam hangat,`,
    `Panitia KNGREAT 2026 — Kalbe Nutritionals`,
  ].join("\n");

  const html = `
    <div style="font-family: Georgia, serif; background:#0d0f12; color:#f6ecd4; padding:28px; border:1px solid #c69a2f; border-radius:12px; max-width:560px; margin:auto;">
      <p style="font-size:12px; letter-spacing:2px; text-transform:uppercase; color:#c69a2f; margin:0 0 8px;">Kalbe Nutritionals • KNGREAT 2026 — GRAMMY</p>
      <h2 style="margin:0 0 14px; color:#edd58c;">Yth. ${p.name}</h2>
      <p style="margin:0 0 12px; font-size:14px; color:#d7ceb8;">Departemen: <strong style="color:#ffffff;">${p.department}</strong></p>
      <p style="margin:0 0 16px; line-height:1.6; font-size:14px;">
        Dengan hormat, kami mengundang Bapak/Ibu untuk menghadiri acara puncak penghargaan <strong>KNGREAT 2026 — GRAMMY</strong> pada <strong>Senin, 14 Desember 2026</strong> di <strong>Mercure Hotel Karawang</strong>.
      </p>
      <p style="margin:22px 0;">
        <a href="${url}" style="display:inline-block; background:#c69a2f; color:#0d0f12; font-weight:bold; text-decoration:none; padding:12px 22px; border-radius:999px; font-family:sans-serif; font-size:13px;">
          Buka Undangan &amp; QR Tiket
        </a>
      </p>
      <p style="font-size:12px; color:#a89368; margin:0;">Tautan langsung: <a href="${url}" style="color:#edd58c;">${url}</a></p>
    </div>
  `.trim();

  return { channel: channelLabel, to: toEmail, subject, text, html };
}

async function main() {
  const waTarget = normalizeWaNumber(recipient.whatsapp);
  const waMessage = buildWhatsAppMessage(recipient, invitationUrl);
  const emailPribadiPayload = buildEmailPayload(
    recipient,
    invitationUrl,
    recipient.emailPribadi,
    "EMAIL_PRIBADI",
  );
  const emailKantorPayload = buildEmailPayload(
    recipient,
    invitationUrl,
    recipient.emailKantor,
    "EMAIL_KANTOR",
  );

  const queue = [
    emailPribadiPayload,
    emailKantorPayload,
    {
      channel: "WHATSAPP",
      to: waTarget,
      rawPhone: recipient.whatsapp,
      message: waMessage,
      delayMsAfterSend: 10_000, // jeda anti-ban saat blast massal
    },
  ];

  console.log("=== SKENARIO BLAST 3 KANAL (DRY-RUN:", !shouldSend, ") ===");
  console.log("Peserta:", `${recipient.name} | ${recipient.department} | NIK ${recipient.nik}`);
  console.log("Link Undangan:", invitationUrl);
  console.log("");

  for (const [idx, item] of queue.entries()) {
    console.log(`[${idx + 1}/3] Channel: ${item.channel} -> Target: ${item.to}`);
    if (item.channel === "WHATSAPP") {
      console.log("--- Preview Pesan WA ---");
      console.log(item.message);
      console.log("------------------------\n");
    } else {
      console.log(`Subject: ${item.subject}`);
      console.log(`Preview Text: ${item.text.replace(/\n/g, " | ")}\n`);
    }
  }

  if (shouldSend) {
    const webhookUrl = process.env.N8N_WEBHOOK_URL;
    if (!webhookUrl) {
      console.error("ERROR: N8N_WEBHOOK_URL belum diset di .env untuk mode --send.");
      process.exitCode = 1;
      return;
    }
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.N8N_WEBHOOK_SECRET
          ? { "x-webhook-secret": process.env.N8N_WEBHOOK_SECRET }
          : {}),
      },
      body: JSON.stringify({ recipient, invitationUrl, queue }),
    });
    console.log("Webhook response:", res.status, await res.text());
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
