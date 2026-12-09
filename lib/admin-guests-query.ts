import type { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type {
  AdminGuest,
  GuestFilterType,
  GuestPagination,
  GuestRole,
  GuestRoleFilter,
  GuestSortDir,
  GuestSortField,
  GuestSummary,
  GuestTag,
  GuestTagFilter,
} from "@/components/admin/types";

export const ALLOWED_PAGE_SIZES = [10, 20, 50, 100] as const;

export type GuestQueryParams = {
  q?: string;
  page?: number;
  pageSize?: number;
  sortBy?: GuestSortField;
  sortDir?: GuestSortDir;
  filter?: GuestFilterType;
  filters?: GuestFilterType[];
  roleFilter?: GuestRoleFilter;
  roles?: GuestRole[];
  tagFilter?: GuestTagFilter;
  tags?: GuestTag[];
};

const VALID_STATUS_FILTERS: GuestFilterType[] = [
  "HADIR",
  "TIDAK_HADIR",
  "DIWAKILKAN",
  "MENUNGGU",
  "CHECKED_IN",
  "SENT",
  "NOT_SENT",
  "OPENED",
  "NOT_OPENED",
  "MISSING_EMAIL",
  "MISSING_WA",
];

export function parseGuestQueryParams(searchParams: URLSearchParams): Required<GuestQueryParams> {
  const q = (searchParams.get("q") ?? "").trim();
  const rawPage = Number.parseInt(searchParams.get("page") ?? "1", 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const rawSize = Number.parseInt(searchParams.get("pageSize") ?? "20", 10);
  const pageSize = (ALLOWED_PAGE_SIZES as readonly number[]).includes(rawSize)
    ? rawSize
    : 20;

  const allowedSorts: GuestSortField[] = [
    "name",
    "nik",
    "contact",
    "department",
    "accommodation",
    "role",
    "attendance",
    "sentAt",
    "firstOpenedAt",
    "createdAt",
  ];
  const rawSortBy = searchParams.get("sortBy") as GuestSortField | null;
  const sortBy: GuestSortField =
    rawSortBy && allowedSorts.includes(rawSortBy) ? rawSortBy : "name";

  const sortDir: GuestSortDir = searchParams.get("sortDir") === "desc" ? "desc" : "asc";

  const allowedFilters: GuestFilterType[] = ["ALL", ...VALID_STATUS_FILTERS];
  const rawFilter = searchParams.get("filter") as GuestFilterType | null;
  const filter: GuestFilterType =
    rawFilter && allowedFilters.includes(rawFilter) ? rawFilter : "ALL";

  const rawFiltersParam = (searchParams.get("filters") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is GuestFilterType => VALID_STATUS_FILTERS.includes(s as GuestFilterType));
  const filters: GuestFilterType[] =
    rawFiltersParam.length > 0
      ? Array.from(new Set(rawFiltersParam))
      : filter !== "ALL"
        ? [filter]
        : [];

  const allowedRoles: GuestRoleFilter[] = ["ALL", "PESERTA", "PIC_BIS", "PIC"];
  const rawRole = searchParams.get("roleFilter") as GuestRoleFilter | null;
  const roleFilter: GuestRoleFilter =
    rawRole && allowedRoles.includes(rawRole) ? rawRole : "ALL";

  const validRoles: GuestRole[] = ["PESERTA", "PIC_BIS", "PIC"];
  const rawRolesParam = (searchParams.get("roles") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is GuestRole => validRoles.includes(s as GuestRole));
  const roles: GuestRole[] =
    rawRolesParam.length > 0
      ? Array.from(new Set(rawRolesParam))
      : roleFilter !== "ALL"
        ? [roleFilter]
        : [];

  const allowedTags: GuestTagFilter[] = ["ALL", "PESERTA", "PANITIA"];
  const rawTag = searchParams.get("tagFilter") as GuestTagFilter | null;
  const tagFilter: GuestTagFilter =
    rawTag && allowedTags.includes(rawTag) ? rawTag : "ALL";

  const validTags: GuestTag[] = ["PESERTA", "PANITIA"];
  const rawTagsParam = (searchParams.get("tags") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is GuestTag => validTags.includes(s as GuestTag));
  const tags: GuestTag[] =
    rawTagsParam.length > 0
      ? Array.from(new Set(rawTagsParam))
      : tagFilter !== "ALL"
        ? [tagFilter]
        : [];

  return { q, page, pageSize, sortBy, sortDir, filter, filters, roleFilter, roles, tagFilter, tags };
}

function buildScopeWhere(
  eventId: string,
  allowedDepartments?: string[],
): Prisma.GuestWhereInput {
  if (!allowedDepartments || allowedDepartments.length === 0) {
    return { eventId };
  }
  return {
    eventId,
    OR: allowedDepartments.map((d) => ({
      department: { equals: d, mode: "insensitive" },
    })),
  };
}

function buildGuestWhere(
  eventId: string,
  params: Pick<
    Required<GuestQueryParams>,
    "q" | "filter" | "filters" | "roleFilter" | "roles" | "tagFilter" | "tags"
  >,
  allowedDepartments?: string[],
): Prisma.GuestWhereInput {
  const andConditions: Prisma.GuestWhereInput[] = [buildScopeWhere(eventId, allowedDepartments)];

  const activeTags = params.tags.length > 0 ? params.tags : params.tagFilter !== "ALL" ? [params.tagFilter] : [];
  if (activeTags.length > 0) {
    andConditions.push({ tag: { in: activeTags } });
  }

  const activeRoles = params.roles.length > 0 ? params.roles : params.roleFilter !== "ALL" ? [params.roleFilter] : [];
  if (activeRoles.length > 0) {
    andConditions.push({ role: { in: activeRoles } });
  }

  const activeFilters =
    params.filters.length > 0
      ? params.filters
      : params.filter !== "ALL"
        ? [params.filter]
        : [];

  // RSVP statuses combined with OR if multiple selected
  const rsvpOr: Prisma.GuestWhereInput[] = [];
  for (const f of activeFilters) {
    switch (f) {
      case "HADIR":
        rsvpOr.push({ rsvp: { is: { attendance: "HADIR" } } });
        break;
      case "TIDAK_HADIR":
        rsvpOr.push({ rsvp: { is: { attendance: "TIDAK_HADIR" } } });
        break;
      case "DIWAKILKAN":
        rsvpOr.push({ rsvp: { is: { attendance: "DIWAKILKAN" } } });
        break;
      case "MENUNGGU":
        rsvpOr.push({
          OR: [{ rsvp: null }, { rsvp: { is: { attendance: "MENUNGGU" } } }],
        });
        break;
      case "CHECKED_IN":
        andConditions.push({ checkIns: { some: { category: "ABSENSI" } } });
        break;
      case "SENT":
        andConditions.push({ sentAt: { not: null } });
        break;
      case "NOT_SENT":
        andConditions.push({ sentAt: null });
        break;
      case "OPENED":
        andConditions.push({ firstOpenedAt: { not: null } });
        break;
      case "NOT_OPENED":
        andConditions.push({ firstOpenedAt: null });
        break;
      case "MISSING_EMAIL":
        andConditions.push({
          AND: [
            { OR: [{ emailKantor: null }, { emailKantor: "" }] },
            { OR: [{ emailPribadi: null }, { emailPribadi: "" }] },
          ],
        });
        break;
      case "MISSING_WA":
        andConditions.push({ OR: [{ phone: null }, { phone: "" }] });
        break;
      default:
        break;
    }
  }
  if (rsvpOr.length > 0) {
    andConditions.push({ OR: rsvpOr });
  }

  if (params.q) {
    const q = params.q;
    const qLower = q.toLowerCase();
    const matchedRoles: GuestRole[] = [];
    if ("peserta".includes(qLower)) matchedRoles.push("PESERTA");
    if ("pic bis".includes(qLower) || "pic_bis".includes(qLower) || "bis".includes(qLower)) {
      matchedRoles.push("PIC_BIS");
    }
    if (qLower === "pic" || "pic".includes(qLower)) matchedRoles.push("PIC");

    const searchOr: Prisma.GuestWhereInput[] = [
      { name: { contains: q, mode: "insensitive" } },
      { department: { contains: q, mode: "insensitive" } },
      { nik: { contains: q, mode: "insensitive" } },
      { emailKantor: { contains: q, mode: "insensitive" } },
      { emailPribadi: { contains: q, mode: "insensitive" } },
      { phone: { contains: q, mode: "insensitive" } },
      { accommodation: { contains: q, mode: "insensitive" } },
    ];
    if (matchedRoles.length > 0) {
      searchOr.push({ role: { in: matchedRoles } });
    }
    const matchedTags: GuestTag[] = [];
    if ("peserta".includes(qLower)) matchedTags.push("PESERTA");
    if ("panitia".includes(qLower)) matchedTags.push("PANITIA");
    if (matchedTags.length > 0) {
      searchOr.push({ tag: { in: matchedTags } });
    }
    andConditions.push({ OR: searchOr });
  }

  return { AND: andConditions };
}

function buildGuestOrderBy(
  sortBy: GuestSortField,
  sortDir: GuestSortDir,
): Prisma.GuestOrderByWithRelationInput[] {
  switch (sortBy) {
    case "nik":
      return [{ nik: { sort: sortDir, nulls: "last" } }, { name: "asc" }];
    case "contact":
      return [
        { emailKantor: { sort: sortDir, nulls: "last" } },
        { emailPribadi: { sort: sortDir, nulls: "last" } },
        { phone: { sort: sortDir, nulls: "last" } },
        { name: "asc" },
      ];
    case "department":
      return [{ department: { sort: sortDir, nulls: "last" } }, { name: "asc" }];
    case "accommodation":
      return [{ accommodation: { sort: sortDir, nulls: "last" } }, { name: "asc" }];
    case "role":
      return [{ role: sortDir }, { name: "asc" }];
    case "attendance":
      return [{ rsvp: { attendance: sortDir } }, { name: "asc" }];
    case "sentAt":
      return [{ sentAt: { sort: sortDir, nulls: "last" } }, { name: "asc" }];
    case "firstOpenedAt":
      return [{ firstOpenedAt: { sort: sortDir, nulls: "last" } }, { name: "asc" }];
    case "createdAt":
      return [{ createdAt: sortDir }, { name: "asc" }];
    case "name":
    default:
      return [{ name: sortDir }, { createdAt: "asc" }];
  }
}

const guestInclude = {
  rsvp: {
    select: {
      attendance: true,
      guestCount: true,
      wish: true,
      delegateName: true,
      delegateNik: true,
      updatedAt: true,
    },
  },
  checkIns: {
    orderBy: { checkedInAt: "desc" as const },
    select: {
      category: true,
      checkedInAt: true,
      checkedInBy: true,
    },
  },
} satisfies Prisma.GuestInclude;

type GuestRow = Prisma.GuestGetPayload<{ include: typeof guestInclude }>;

function mapGuestRow(g: GuestRow): AdminGuest {
  const absensi = g.checkIns.find((c) => c.category === "ABSENSI");
  return {
    id: g.id,
    token: g.token,
    nik: g.nik,
    name: g.name,
    department: g.department,
    emailKantor: g.emailKantor,
    emailPribadi: g.emailPribadi,
    phone: g.phone,
    accommodation: g.accommodation,
    tag: g.tag,
    role: g.role,
    invitedCount: g.invitedCount,
    sentAt: g.sentAt?.toISOString() ?? null,
    sentVia: g.sentVia ?? null,
    sentCount: g.sentCount,
    firstOpenedAt: g.firstOpenedAt?.toISOString() ?? null,
    lastOpenedAt: g.lastOpenedAt?.toISOString() ?? null,
    openCount: g.openCount,
    attendance: g.rsvp?.attendance ?? "MENUNGGU",
    rsvpGuestCount: g.rsvp?.guestCount ?? 0,
    wish: g.rsvp?.wish ?? null,
    delegateName: g.rsvp?.delegateName ?? null,
    delegateNik: g.rsvp?.delegateNik ?? null,
    rsvpUpdatedAt: g.rsvp?.updatedAt?.toISOString() ?? null,
    checkedInAt: absensi?.checkedInAt.toISOString() ?? null,
    checkedInBy: absensi?.checkedInBy ?? null,
    claims: Object.fromEntries(
      g.checkIns.map((c) => [c.category, c.checkedInAt.toISOString()]),
    ),
    createdAt: g.createdAt.toISOString(),
    updatedAt: g.updatedAt.toISOString(),
  };
}

export async function queryAdminGuests(
  eventId: string,
  params: Required<GuestQueryParams>,
  allowedDepartments?: string[],
): Promise<{
  guests: AdminGuest[];
  pagination: GuestPagination;
  summary: GuestSummary;
}> {
  const scopeWhere = buildScopeWhere(eventId, allowedDepartments);
  const where = buildGuestWhere(eventId, params, allowedDepartments);
  const orderBy = buildGuestOrderBy(params.sortBy, params.sortDir);

  const [
    totalFiltered,
    totalAll,
    hadir,
    tidakHadir,
    diwakilkan,
    checkedIn,
    sent,
    opened,
    missingEmail,
    missingWa,
    picBis,
    pic,
    tagPeserta,
    tagPanitia,
  ] = await Promise.all([
    prisma.guest.count({ where }),
    prisma.guest.count({ where: scopeWhere }),
    prisma.guest.count({ where: { AND: [scopeWhere, { rsvp: { is: { attendance: "HADIR" } } }] } }),
    prisma.guest.count({ where: { AND: [scopeWhere, { rsvp: { is: { attendance: "TIDAK_HADIR" } } }] } }),
    prisma.guest.count({ where: { AND: [scopeWhere, { rsvp: { is: { attendance: "DIWAKILKAN" } } }] } }),
    prisma.guest.count({ where: { AND: [scopeWhere, { checkIns: { some: { category: "ABSENSI" } } }] } }),
    prisma.guest.count({ where: { AND: [scopeWhere, { sentAt: { not: null } }] } }),
    prisma.guest.count({ where: { AND: [scopeWhere, { firstOpenedAt: { not: null } }] } }),
    prisma.guest.count({
      where: {
        AND: [
          scopeWhere,
          { OR: [{ emailKantor: null }, { emailKantor: "" }] },
          { OR: [{ emailPribadi: null }, { emailPribadi: "" }] },
        ],
      },
    }),
    prisma.guest.count({
      where: { AND: [scopeWhere, { OR: [{ phone: null }, { phone: "" }] }] },
    }),
    prisma.guest.count({ where: { AND: [scopeWhere, { role: "PIC_BIS" }] } }),
    prisma.guest.count({ where: { AND: [scopeWhere, { role: "PIC" }] } }),
    prisma.guest.count({ where: { AND: [scopeWhere, { tag: "PESERTA" }] } }),
    prisma.guest.count({ where: { AND: [scopeWhere, { tag: "PANITIA" }] } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalFiltered / params.pageSize));
  const safePage = Math.min(params.page, totalPages);

  const rows = await prisma.guest.findMany({
    where,
    orderBy,
    skip: (safePage - 1) * params.pageSize,
    take: params.pageSize,
    include: guestInclude,
  });

  const menunggu = Math.max(0, totalAll - hadir - tidakHadir - diwakilkan);

  return {
    guests: rows.map(mapGuestRow),
    pagination: {
      page: safePage,
      pageSize: params.pageSize,
      total: totalFiltered,
      totalPages,
    },
    summary: {
      total: totalAll,
      hadir,
      tidakHadir,
      diwakilkan,
      menunggu,
      checkedIn,
      sent,
      notSent: Math.max(0, totalAll - sent),
      opened,
      notOpened: Math.max(0, totalAll - opened),
      missingEmail,
      missingWa,
      picBis,
      pic,
      tagPeserta,
      tagPanitia,
    },
  };
}

export async function queryAllGuestsForExport(
  eventId: string,
  params: Pick<
    Required<GuestQueryParams>,
    "q" | "filter" | "filters" | "roleFilter" | "roles" | "tagFilter" | "tags" | "sortBy" | "sortDir"
  >,
  allowedDepartments?: string[],
): Promise<AdminGuest[]> {
  const where = buildGuestWhere(eventId, params, allowedDepartments);
  const orderBy = buildGuestOrderBy(params.sortBy, params.sortDir);
  const rows = await prisma.guest.findMany({
    where,
    orderBy,
    include: guestInclude,
  });
  return rows.map(mapGuestRow);
}
