import "server-only";
import { z } from "zod";
import { db } from "./db";
import { HttpError } from "./api";
import { slugify } from "./utils";
import { GROUP_META } from "./saree-attrs";

export const GROUP_KEYS = GROUP_META.map((g) => g.key);
const ARRAY_GROUPS = ["type", "material", "occasion", "collection"];

const optText = (max) => z.preprocess((v) => (v === undefined ? undefined : String(v ?? "").trim() || null), z.string().max(max).nullable().optional());
const hex = z.preprocess((v) => (v === undefined ? undefined : String(v ?? "").trim() || null), z.string().regex(/^#[0-9a-f]{6}$/i, "Use a #rrggbb colour").nullable().optional());

export const categoryInput = z.object({
  group: z.enum(GROUP_KEYS),
  section: z.string().trim().min(1, "Section is required").max(60),
  name: z.string().trim().min(1, "Name is required").max(80),
  slug: z.preprocess((v) => (v === undefined ? undefined : slugify(String(v ?? ""))), z.string().max(90).optional()),
  native: optText(60),
  blurb: optText(600),
  image: optText(1000),
  focus: optText(30),
  hex,
  swatch: optText(400),
  tone: z.array(z.string().regex(/^#[0-9a-f]{6}$/i)).max(2).optional(),
  featured: z.boolean().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(-100000).max(100000).optional(),
  seoTitle: optText(70),
  seoDesc: optText(170),
});

/** Slugs share one namespace with price bands (/collections/<slug>), so check both. */
export async function assertFreeSlug(slug, selfId) {
  if (!slug) throw new HttpError(422, "Slug is required");
  const hit = await db.category.findFirst({ where: { slug, ...(selfId ? { NOT: { id: selfId } } : {}) }, select: { id: true } });
  if (hit) throw new HttpError(409, `The URL /collections/${slug} is already used by another category`);
  const row = await db.setting.findUnique({ where: { key: "catalog" } });
  if ((row?.value?.priceBands || []).some((b) => b.slug === slug)) throw new HttpError(409, `/collections/${slug} is a price band`);
}

/** Number of products using a category slug in its group. */
export async function usageCount(group, slug) {
  if (group === "colour") return db.product.count({ where: { colour: slug } });
  return db.product.count({ where: { [group]: { has: slug } } });
}

/** Rewrite product references after a slug rename (or removal when `to` is null). */
export async function moveReferences(group, from, to) {
  if (from === to) return;
  if (group === "colour") {
    await db.product.updateMany({ where: { colour: from }, data: { colour: to } });
  } else if (ARRAY_GROUPS.includes(group)) {
    // column names come from the fixed GROUP list above, never from input
    if (to) await db.$executeRawUnsafe(`UPDATE "Product" SET "${group}" = array_replace("${group}", $1, $2) WHERE $1 = ANY("${group}")`, from, to);
    else await db.$executeRawUnsafe(`UPDATE "Product" SET "${group}" = array_remove("${group}", $1) WHERE $1 = ANY("${group}")`, from);
  }
  await db.product.updateMany({ where: { category: from }, data: { category: to } });
  await db.banner.updateMany({ where: { ctaHref: `/collections/${from}` }, data: { ctaHref: to ? `/collections/${to}` : "/collections" } });
}
