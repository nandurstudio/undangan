import { z } from "zod";

const optionalEmail = z
  .string()
  .trim()
  .max(160)
  .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
    message: "Format email tidak valid.",
  })
  .optional()
  .nullable();

export const guestPayloadSchema = z.object({
  nik: z.string().trim().max(40).optional().nullable(),
  name: z.string().trim().min(1, "Nama tamu wajib diisi.").max(120),
  department: z.string().trim().max(120).optional().nullable(),
  emailKantor: optionalEmail,
  emailPribadi: optionalEmail,
  phone: z.string().trim().max(32).optional().nullable(),
  accommodation: z.string().trim().max(160).optional().nullable(),
  tag: z.enum(["PESERTA", "PANITIA"]).default("PESERTA"),
  role: z.enum(["PESERTA", "PIC_BIS", "PIC"]).default("PESERTA"),
  invitedCount: z.coerce.number().int().min(1).max(20).default(1),
});

export type GuestPayload = z.infer<typeof guestPayloadSchema>;
