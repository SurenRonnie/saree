import { z } from "zod";
import { BANNER_THEMES, BANNER_LAYOUTS, BANNER_PLACEMENTS } from "@/lib/banner-meta";

export const PLACEMENTS = BANNER_PLACEMENTS;

const optText = (max) => z.preprocess((v) => (v === undefined ? undefined : String(v ?? "").trim() || null), z.string().max(max).nullable().optional());

/** "" / null → null, ISO or datetime-local string → Date. */
const optDate = z.preprocess(
  (v) => (v === undefined ? undefined : v === null || String(v).trim() === "" ? null : new Date(v)),
  z.date({ invalid_type_error: "Invalid date" }).nullable().optional()
);

export const bannerBase = z.object({
  title: z.string().trim().min(1, "Title is required").max(140),
  subtitle: optText(300),
  eyebrow: optText(80),
  alt: optText(200),
  image: optText(1000),
  focus: optText(30),
  ctaLabel: optText(40),
  ctaHref: z.preprocess(
    (v) => (v === undefined ? undefined : String(v ?? "").trim() || null),
    z.string().max(500).regex(/^(\/|https?:\/\/)/, "Link must start with / or http(s)://").nullable().optional()
  ),
  badge: z.preprocess((v) => (v === undefined ? undefined : String(v ?? "").replace(/\s+/g, " ").trim() || null), z.string().max(60).nullable().optional()),
  layout: z.enum(BANNER_LAYOUTS).default("pedestal"),
  theme: z.enum(BANNER_THEMES).default("maroon"),
  productId: optText(40),
  startsAt: optDate,
  endsAt: optDate,
  placement: z.enum(PLACEMENTS).default("home_hero"),
  isActive: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(-100000).max(100000).optional(),
});
