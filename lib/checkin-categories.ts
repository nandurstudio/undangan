export const CHECKIN_CATEGORIES = [
  "ABSENSI",
  "MAKAN",
  "GIMMICK",
  "H_PLUS_7",
] as const;

export type CheckInCategoryType = (typeof CHECKIN_CATEGORIES)[number];

export const CATEGORY_META: Record<
  CheckInCategoryType,
  {
    label: string;
    shortLabel: string;
    voucherTitle: string;
    doneLabel: string;
    isVoucher: boolean;
  }
> = {
  ABSENSI: {
    label: "Absensi Kehadiran",
    shortLabel: "Absensi",
    voucherTitle: "Akses Registrasi Utama",
    doneLabel: "Sudah Check-in",
    isVoucher: false,
  },
  MAKAN: {
    label: "E-Voucher Makan",
    shortLabel: "Makan",
    voucherTitle: "KNGREAT 2026 • Gala Meal Pass",
    doneLabel: "Sudah Diklaim",
    isVoucher: true,
  },
  GIMMICK: {
    label: "E-Voucher Buah Tangan",
    shortLabel: "Buah Tangan",
    voucherTitle: "KNGREAT 2026 • Exclusive Buah Tangan",
    doneLabel: "Sudah Diklaim",
    isVoucher: true,
  },
  H_PLUS_7: {
    label: "E-Voucher Gimmick (Setelah Acara)",
    shortLabel: "Gimmick (H+7)",
    voucherTitle: "KNGREAT 2026 • Post-Event Gimmick",
    doneLabel: "Sudah Diklaim",
    isVoucher: true,
  },
};

export function normalizeCategory(value?: string | null): CheckInCategoryType {
  const upper = (value ?? "").trim().toUpperCase();
  if ((CHECKIN_CATEGORIES as readonly string[]).includes(upper)) {
    return upper as CheckInCategoryType;
  }
  return "ABSENSI";
}
