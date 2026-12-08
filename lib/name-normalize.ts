/**
 * Utilitas normalisasi nama tamu, token URL, dan pencarian fleksibel
 * agar tahan terhadap karakter khusus (seperti apostrof `'` / `’`, tanda hubung, titik, koma)
 * maupun gelar akademik/profesi (mis. `S.H.`, `SH`, `S.E.`, `Dr.`, `M.M.`, dll.).
 */

const CURLY_APOSTROPHES = /[\u2018\u2019\u02BC\u02B9\u0060\u00B4]/g;
const CURLY_DOUBLE_QUOTES = /[\u201C\u201D]/g;

/**
 * Normalisasi nama untuk penyimpanan/tampilan:
 * - NFKC Unicode normalization
 * - Menyeragamkan apostrof/kutip lengkung ke ASCII standar
 * - Merapikan spasi berlebih
 */
export function normalizeGuestName(raw: string): string {
  return raw
    .normalize("NFKC")
    .replace(CURLY_APOSTROPHES, "'")
    .replace(CURLY_DOUBLE_QUOTES, '"')
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Mengubah teks (nama, gelar, atau query) menjadi kunci pencarian yang toleran
 * terhadap apostrof, titik, koma, tanda hubung, dan spasi.
 *
 * Contoh:
 * - `"Riva'i, S.H."` -> `"rivai sh"`
 * - `"Dr. H. Budi Santoso, S.H., M.H."` -> `"dr h budi santoso sh mh"`
 */
export function normalizeSearchKey(raw: string): string {
  return raw
    .normalize("NFKC")
    .toLowerCase()
    .replace(CURLY_APOSTROPHES, "")
    .replace(/['"`.\u201C\u201D]/g, "")
    .replace(/[,-_/\\()[\]{}:;!?]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Mengubah teks menjadi kunci tanpa spasi sama sekali untuk mencocokkan
 * apostrof di tengah kata (mis. `"riva'i"` -> `"rivai"` vs `"riva i"`).
 */
function compactSearchKey(raw: string): string {
  return normalizeSearchKey(raw).replace(/\s+/g, "");
}

/**
 * Memeriksa apakah seluruh kata kunci pada `query` cocok terhadap
 * gabungan field target (nama, departemen, token), toleran terhadap
 * karakter khusus (`'`, `’`, `.`, `,`) dan gelar (`S.H.` vs `SH`).
 */
export function matchesSearchQuery(
  query: string,
  ...fields: Array<string | null | undefined>
): boolean {
  const normalizedQuery = normalizeSearchKey(query);
  if (!normalizedQuery) return true;

  const queryTokens = normalizedQuery.split(" ").filter(Boolean);
  const combinedRaw = fields.filter(Boolean).join(" ");
  const normalizedTarget = normalizeSearchKey(combinedRaw);
  const compactTarget = compactSearchKey(combinedRaw);

  // Cocokkan per kata (mis. "riva'i" -> ["rivai"] atau "ahmad sh" -> ["ahmad", "sh"])
  const allTokensMatch = queryTokens.every(
    (tok) =>
      normalizedTarget.includes(tok) || compactTarget.includes(tok),
  );
  if (allTokensMatch) return true;

  // Fallback: cocokkan gabungan tanpa spasi (mis. query "riva i" untuk "Riva'i")
  const compactQuery = normalizedQuery.replace(/\s+/g, "");
  return compactQuery.length > 0 && compactTarget.includes(compactQuery);
}

/**
 * Decode URI component dengan aman agar karakter `%` yang tidak valid
 * pada hasil scan QR tidak menyebabkan URIError crash.
 */
export function safeDecodeUriComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
