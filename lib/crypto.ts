import crypto from "node:crypto";

const PREFIX = "enc:v1:";

/**
 * Derives a 32-byte AES-256 key from `DATA_ENCRYPTION_KEY` (or falls back to
 * `AUTH_SESSION_SECRET` with a domain-separated SHA-256 hash).
 */
function getEncryptionKey(): Buffer {
  const raw =
    process.env.DATA_ENCRYPTION_KEY?.trim() ||
    process.env.AUTH_SESSION_SECRET?.trim() ||
    "kngreat-local-dev-key-change-in-prod";

  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }
  return crypto.createHash("sha256").update(`kngreat:aes256:${raw}`).digest();
}

export function isEncryptedValue(value: string | null | undefined): boolean {
  return typeof value === "string" && value.startsWith(PREFIX);
}

/**
 * Encrypts a string with AES-256-GCM. Returns `null`/`""` unchanged and avoids
 * double-encrypting values that already carry the `enc:v1:` prefix.
 */
export function encryptField(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  if (value === "") return "";
  if (isEncryptedValue(value)) return value;

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `${PREFIX}${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

/**
 * Decrypts an `enc:v1:` AES-256-GCM string. Plaintext legacy values pass through
 * unchanged so migration between plaintext and encrypted rows is seamless.
 */
export function decryptField(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  if (!isEncryptedValue(value)) return value;

  const payload = value.slice(PREFIX.length);
  const parts = payload.split(".");
  if (parts.length !== 3) return value;

  try {
    const [ivB64, tagB64, dataB64] = parts;
    const key = getEncryptionKey();
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(ivB64, "base64url"),
    );
    decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataB64, "base64url")),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    // Do not crash rendering if an old/mismatched key is encountered
    return "[Encrypted]";
  }
}

export function decryptGuestFields<
  T extends {
    name?: string | null;
    nik?: string | null;
    department?: string | null;
    emailKantor?: string | null;
    emailPribadi?: string | null;
    phone?: string | null;
    address?: string | null;
    accommodation?: string | null;
  },
>(guest: T): T {
  return {
    ...guest,
    ...(guest.name !== undefined ? { name: decryptField(guest.name) ?? "" } : {}),
    ...(guest.nik !== undefined ? { nik: decryptField(guest.nik) } : {}),
    ...(guest.department !== undefined
      ? { department: decryptField(guest.department) }
      : {}),
    ...(guest.emailKantor !== undefined
      ? { emailKantor: decryptField(guest.emailKantor) }
      : {}),
    ...(guest.emailPribadi !== undefined
      ? { emailPribadi: decryptField(guest.emailPribadi) }
      : {}),
    ...(guest.phone !== undefined ? { phone: decryptField(guest.phone) } : {}),
    ...(guest.address !== undefined ? { address: decryptField(guest.address) } : {}),
    ...(guest.accommodation !== undefined
      ? { accommodation: decryptField(guest.accommodation) }
      : {}),
  };
}
