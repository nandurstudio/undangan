import type { CheckInCategoryType } from "@/lib/checkin-categories";

export type GuestTag = "PESERTA" | "PANITIA";
export type GuestRole = "PESERTA" | "PIC_BIS" | "PIC";
export type GuestAttendance = "MENUNGGU" | "HADIR" | "TIDAK_HADIR" | "DIWAKILKAN";
export type AdminSessionRole = "SUPERADMIN" | "PANITIA" | "GROUP_ADMIN";

export type AdminSessionInfo = {
  role: AdminSessionRole;
  label: string;
  departments: string[];
};

export type AdminAccessUser = {
  id: string;
  name: string;
  role: AdminSessionRole;
  departments: string[];
  passcode: string;
  isActive: boolean;
  createdAt: string;
};

export type AdminEvent = {
  id: string;
  title: string;
  subtitle: string;
  hostNames: string;
  eventDate: string;
  venue: string;
  address: string;
  scannerPin: string;
  enabledQrCategories: CheckInCategoryType[];
  quote: string;
};

export type AdminGuest = {
  id: string;
  token: string;
  nik: string | null;
  name: string;
  department: string | null;
  emailKantor: string | null;
  emailPribadi: string | null;
  phone: string | null;
  accommodation: string | null;
  tag: GuestTag;
  role: GuestRole;
  invitedCount: number;
  sentAt: string | null;
  sentVia: string | null;
  sentCount: number;
  firstOpenedAt: string | null;
  lastOpenedAt: string | null;
  openCount: number;
  attendance: GuestAttendance;
  rsvpGuestCount: number;
  wish: string | null;
  delegateName: string | null;
  delegateNik: string | null;
  rsvpUpdatedAt: string | null;
  checkedInAt: string | null;
  checkedInBy: string | null;
  claims: Partial<Record<CheckInCategoryType, string>>;
  createdAt: string;
  updatedAt: string;
};

export type GuestSummary = {
  total: number;
  hadir: number;
  tidakHadir: number;
  diwakilkan: number;
  menunggu: number;
  checkedIn: number;
  sent: number;
  notSent: number;
  opened: number;
  notOpened: number;
  missingEmail: number;
  missingWa: number;
  picBis: number;
  pic: number;
  tagPeserta: number;
  tagPanitia: number;
};

export type GuestPagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type GuestFilterType =
  | "ALL"
  | "HADIR"
  | "TIDAK_HADIR"
  | "DIWAKILKAN"
  | "MENUNGGU"
  | "CHECKED_IN"
  | "SENT"
  | "NOT_SENT"
  | "OPENED"
  | "NOT_OPENED"
  | "MISSING_EMAIL"
  | "MISSING_WA";

export type GuestRoleFilter = "ALL" | GuestRole;
export type GuestTagFilter = "ALL" | GuestTag;

export type GuestSortField =
  | "name"
  | "nik"
  | "contact"
  | "department"
  | "accommodation"
  | "role"
  | "attendance"
  | "sentAt"
  | "firstOpenedAt"
  | "createdAt";

export type GuestSortDir = "asc" | "desc";

export type GuestFormValues = {
  nik: string;
  name: string;
  department: string;
  emailKantor: string;
  emailPribadi: string;
  phone: string;
  accommodation: string;
  tag: GuestTag;
  role: GuestRole;
  invitedCount: number;
};

export const TAG_META: Record<GuestTag, { label: string; cls: string }> = {
  PESERTA: {
    label: "Peserta",
    cls: "border-white/15 bg-white/5 text-white/70",
  },
  PANITIA: {
    label: "Panitia",
    cls: "border-purple-400/40 bg-purple-500/15 text-purple-200",
  },
};

export const ROLE_META: Record<GuestRole, { label: string; cls: string }> = {
  PESERTA: {
    label: "Peserta",
    cls: "border-white/15 bg-white/5 text-white/75",
  },
  PIC_BIS: {
    label: "PIC Bis",
    cls: "border-amber-400/40 bg-amber-500/15 text-amber-200",
  },
  PIC: {
    label: "PIC",
    cls: "border-sky-400/40 bg-sky-500/15 text-sky-200",
  },
};
