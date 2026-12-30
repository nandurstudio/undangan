/**
 * Encrypts all plaintext PII fields in `guests` (`name`, `nik`, `department`,
 * `email_kantor`, `email_pribadi`, `phone`, `address`, `accommodation`) using
 * AES-256-GCM (`enc:v1:...`). Safe to run multiple times (idempotent).
 *
 * Usage:
 *   node scripts/encrypt_guest_pii.mjs
 */
import "dotenv/config";
import crypto from "node:crypto";
import pg from "pg";

const PREFIX = "enc:v1:";

function getEncryptionKey() {
  const raw =
    process.env.DATA_ENCRYPTION_KEY?.trim() ||
    process.env.AUTH_SESSION_SECRET?.trim() ||
    "kngreat-local-dev-key-change-in-prod";
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }
  return crypto.createHash("sha256").update(`kngreat:aes256:${raw}`).digest();
}

function encryptField(value, key) {
  if (value === null || value === undefined || value === "") return value;
  if (typeof value === "string" && value.startsWith(PREFIX)) return value;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(String(value), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

async function main() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error("DATABASE_URL belum di-set");
    process.exit(1);
  }
  const key = getEncryptionKey();
  const pool = new pg.Pool({ connectionString: dbUrl });

  try {
    const { rows } = await pool.query(
      `SELECT id, name, nik, department, email_kantor, email_pribadi, phone, address, accommodation FROM guests`,
    );

    let updated = 0;
    for (const row of rows) {
      const next = {
        name: encryptField(row.name, key),
        nik: encryptField(row.nik, key),
        department: encryptField(row.department, key),
        email_kantor: encryptField(row.email_kantor, key),
        email_pribadi: encryptField(row.email_pribadi, key),
        phone: encryptField(row.phone, key),
        address: encryptField(row.address, key),
        accommodation: encryptField(row.accommodation, key),
      };

      const changed = Object.keys(next).some((k) => next[k] !== row[k]);
      if (!changed) continue;

      await pool.query(
        `UPDATE guests
         SET name = $1, nik = $2, department = $3, email_kantor = $4,
             email_pribadi = $5, phone = $6, address = $7, accommodation = $8,
             updated_at = NOW()
         WHERE id = $9`,
        [
          next.name,
          next.nik,
          next.department,
          next.email_kantor,
          next.email_pribadi,
          next.phone,
          next.address,
          next.accommodation,
          row.id,
        ],
      );
      updated += 1;
    }

    console.log(`ENCRYPT_DONE total=${rows.length} updated=${updated}`);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
