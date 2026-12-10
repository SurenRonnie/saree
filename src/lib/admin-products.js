import "server-only";
import path from "node:path";
import { readFile } from "node:fs/promises";
import { z } from "zod";
import sharp from "sharp";
import { db } from "./db";
import { slugify } from "./utils";
import { HttpError } from "./api";
import { sanitizeHtml } from "./admin-ai";
import { BADGES, FABRIC_BASES, SAREE_ATTRS, baseForColour } from "./saree-attrs";

/* ───────────── Image file access ───────────── */

const UPLOAD_ROOT = () => path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR || "./storage/uploads");
const PUBLIC_ROOT = () => path.resolve(/* turbopackIgnore: true */ process.cwd(), "public");

/** Map a local URL ("/uploads/…" or a bundled "/images/…", "/textures/…") to its disk path, with a traversal guard. */
export function uploadPath(url) {
  if (typeof url !== "string") return null;
  const clean = decodeURIComponent(url.split("?")[0]);
  let root;
  let rel;
  if (clean.startsWith("/uploads/")) [root, rel] = [UPLOAD_ROOT(), clean.slice("/uploads/".length)];
  else if (/^\/(images|textures)\//.test(clean)) [root, rel] = [PUBLIC_ROOT(), clean.slice(1)];
  else return null;
  const abs = path.resolve(root, rel);
  if (!abs.startsWith(root + path.sep)) return null;
  return abs;
}

/** Read an image from our uploads, the site's public folder, or an https URL (incl. Vercel Blob). */
export async function readImageBuffer(url) {
  const local = uploadPath(url);
  if (local) {
    try {
      return await readFile(/* turbopackIgnore: true */ local);
    } catch {
      // On Vercel the public/ folder is served by the CDN, not bundled with functions: fetch it instead.
      const site = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
      if (!site || url.startsWith("/uploads/")) throw new HttpError(404, "Image not found on disk");
      url = `${site.replace(/\/$/, "")}${url}`;
    }
  }
  if (/^https:\/\//i.test(url)) {
    const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new HttpError(400, `Could not fetch image (${res.status})`);
    const len = Number(res.headers.get("content-length") || 0);
    if (len > 15 * 1024 * 1024) throw new HttpError(413, "Image too large");
    return Buffer.from(await res.arrayBuffer());
  }
  throw new HttpError(400, "Unsupported image URL");
}

const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp", "avif", "heif"]);
/** Validates a buffer is a real image by magic bytes via sharp. */
export async function assertImage(buffer, maxBytes = 10 * 1024 * 1024) {
  if (!buffer?.length) throw new HttpError(400, "Empty file");
  if (buffer.length > maxBytes) throw new HttpError(413, `File exceeds ${Math.round(maxBytes / 1024 / 1024)}MB`);
  let meta;
  try {
    meta = await sharp(buffer, { failOn: "error" }).metadata();
  } catch {
    throw new HttpError(415, "Not a valid image");
  }
  if (!ALLOWED_FORMATS.has(meta.format)) throw new HttpError(415, `Unsupported image type: ${meta.format}`);
  if ((meta.width || 0) < 64 || (meta.height || 0) < 64) throw new HttpError(422, "Image is too small (min 64px)");
  return meta;
}

/* ───────────── Slugs & SKUs ───────────── */

export async function uniqueSlug(base, excludeId) {
  const root = slugify(base) || "saree";
  let slug = root;
  for (let i = 2; i < 500; i++) {
    const hit = await db.product.findFirst({ where: { slug, ...(excludeId ? { NOT: { id: excludeId } } : {}) }, select: { id: true } });
    if (!hit) return slug;
    slug = `${root.slice(0, 84)}-${i}`;
  }
  return `${root.slice(0, 80)}-${Date.now().toString(36)}`;
}

const SKU_PREFIX = "VRM-SAR-";
/** VRM-SAR-### — the next free number (at least 3 digits). */
export async function generateSku() {
  const rows = await db.product.findMany({ where: { sku: { startsWith: SKU_PREFIX } }, select: { sku: true } });
  let max = 0;
  for (const r of rows) {
    const n = parseInt(r.sku.slice(SKU_PREFIX.length), 10);
    if (Number.isFinite(n) && n > max) max = n;
  }
  for (let n = max + 1; ; n++) {
    const sku = `${SKU_PREFIX}${String(n).padStart(3, "0")}`;
    if (!(await db.product.findUnique({ where: { sku }, select: { id: true } }))) return sku;
  }
}

/* ───────────── Categories ───────────── */

/** { type: Set, material: Set, occasion: Set, colour: Set, collection: Set } of live category slugs. */
export async function categorySlugSets() {
  const rows = await db.category.findMany({ select: { slug: true, group: true } });
  const sets = { type: new Set(), material: new Set(), occasion: new Set(), colour: new Set(), collection: new Set() };
  for (const r of rows) sets[r.group]?.add(r.slug);
  return sets;
}

/* ───────────── Validation ───────────── */

const optStr = (max = 500) =>
  z
    .union([z.string(), z.null(), z.undefined()])
    .transform((v) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null));
const optInt = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((v) => (v === "" || v === null || v === undefined ? null : Math.round(Number(v))))
  .refine((v) => v === null || (Number.isFinite(v) && v >= 0), "Must be a positive number");
const strArr = (max = 40, len = 120) =>
  z
    .array(z.string())
    .optional()
    .default([])
    .transform((a) => [...new Set(a.map((s) => s.trim()).filter(Boolean).map((s) => s.slice(0, len)))].slice(0, max));
const slugArr = z
  .array(z.string())
  .optional()
  .default([])
  .transform((a) => [...new Set(a.map((s) => slugify(s)).filter(Boolean))].slice(0, 20));
// known options are offered in the UI; custom values are allowed (e.g. a new border style)
const optionOf = () => optStr(80);
const hexStr = optStr(9).refine((v) => v === null || /^#[0-9a-f]{6}$/i.test(v), "Use a colour like #7a1636");
const num01 = (min, max) =>
  z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .transform((v) => (v === "" || v === null || v === undefined || !Number.isFinite(Number(v)) ? undefined : Math.min(max, Math.max(min, Number(v)))));

export const fabricInput = z
  .object({
    base: z.string().optional().nullable(),
    tint: z.string().optional().nullable(),
    zari: z.enum(["gold", "silver"]).optional().nullable(),
    sheer: z.boolean().optional().nullable(),
    sheen: num01(0, 1),
    roughness: num01(0.1, 1),
    tile: num01(0.1, 2),
  })
  .partial()
  .nullable()
  .optional()
  .transform((f) => {
    if (!f) return null;
    const out = {};
    if (f.base && FABRIC_BASES[f.base]) out.base = f.base;
    if (f.tint && /^#[0-9a-f]{6}$/i.test(f.tint)) out.tint = f.tint.toLowerCase();
    if (f.zari) out.zari = f.zari;
    if (f.sheer) out.sheer = true;
    for (const k of ["sheen", "roughness", "tile"]) if (f[k] !== undefined) out[k] = Math.round(f[k] * 100) / 100;
    return Object.keys(out).length ? out : null;
  });

export const imageInput = z.object({
  url: z.string().min(1).max(1000),
  alt: optStr(200),
  width: optInt,
  height: optInt,
  blurData: optStr(4000),
  aiImage: z.boolean().optional(),
});

export const productInput = z
  .object({
    name: z.string().trim().min(2, "Name is required").max(200),
    slug: optStr(100),
    sku: optStr(60),
    kind: z.enum(["photo", "hanger"]).default("photo"),
    focus: optStr(20).transform((v) => (v && /^\d{1,3}% \d{1,3}%$/.test(v) ? v : "50% 25%")),
    category: optStr(80),
    family: optStr(40),
    type: slugArr,
    material: slugArr,
    occasion: slugArr,
    collection: slugArr,
    colour: optStr(40),
    color: optStr(60),
    hex: hexStr,
    pattern: optionOf(SAREE_ATTRS.pattern),
    border: optionOf(SAREE_ATTRS.border),
    weaving: optionOf(SAREE_ATTRS.weaving),
    embellishment: optionOf(SAREE_ATTRS.embellishment),
    blouse: z.boolean().default(true),
    ships: optStr(40).transform((v) => v || "Ready to ship"),
    fabricType: optStr(80),
    zari: optStr(120),
    weave: optStr(200),
    length: optStr(60),
    weight: optStr(30),
    care: optStr(120),
    shortDescription: optStr(300),
    description: optStr(20000).transform((v) => (v ? sanitizeHtml(v, ["h3"]) || null : null)),
    highlights: strArr(10, 200),
    price: z.coerce.number().int().min(1, "Price is required"),
    mrp: z.coerce.number().int().min(0).optional(),
    costPrice: optInt,
    stock: z.coerce.number().int().min(0).default(0),
    lowStockAt: z.coerce.number().int().min(0).default(2),
    status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).default("DRAFT"),
    badge: optStr(30),
    isFeatured: z.boolean().default(false),
    codAvailable: z.boolean().default(true),
    fabric: fabricInput,
    tags: strArr(30, 40).transform((a) => [...new Set(a.map((t) => t.toLowerCase()))]),
    seoTitle: optStr(70),
    seoDesc: optStr(170),
    aiGenerated: z.boolean().default(false),
    images: z.array(imageInput).max(20).optional().default([]),
  })
  .transform((d) => ({ ...d, mrp: d.mrp && d.mrp >= d.price ? d.mrp : d.price }));

/** Accepts partial updates (for quick edit / bulk) */
export const productPatch = z.object({
  price: z.coerce.number().int().min(1).optional(),
  mrp: z.coerce.number().int().min(0).optional(),
  stock: z.coerce.number().int().min(0).optional(),
  lowStockAt: z.coerce.number().int().min(0).optional(),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).optional(),
  isFeatured: z.boolean().optional(),
  codAvailable: z.boolean().optional(),
  badge: z.string().max(30).nullable().optional(),
  seoTitle: z.string().max(70).optional(),
  seoDesc: z.string().max(170).optional(),
});

export { BADGES };

/* ───────────── Save ───────────── */

/**
 * Create or update a product from validated `productInput` data.
 * Handles: unique slug, auto SKU, category slugs checked per group, default 3D fabric, images (full replace).
 */
export async function saveProduct(data, id) {
  const existing = id ? await db.product.findUnique({ where: { id }, select: { id: true, slug: true, sku: true } }) : null;
  if (id && !existing) throw new HttpError(404, "Product not found");

  const slug = await uniqueSlug(data.slug || data.name, id);
  const sku = data.sku ? data.sku.toUpperCase() : existing?.sku || (await generateSku());
  if (data.sku) {
    const clash = await db.product.findFirst({ where: { sku, ...(id ? { NOT: { id } } : {}) }, select: { id: true } });
    if (clash) throw new HttpError(409, `SKU ${sku} is already used by another product`);
  }

  // categories: keep only live slugs of the right group
  const sets = await categorySlugSets();
  const type = data.type.filter((s) => sets.type.has(s));
  const material = data.material.filter((s) => sets.material.has(s));
  const occasion = data.occasion.filter((s) => sets.occasion.has(s));
  const collection = data.collection.filter((s) => sets.collection.has(s));
  const colour = data.colour && sets.colour.has(data.colour) ? data.colour : null;
  const all = new Set([...type, ...occasion, ...material, ...collection]);
  const category = data.category && all.has(data.category) ? data.category : type[0] || occasion[0] || material[0] || null;

  const { images, slug: _s, sku: _sku, fabric, ...rest } = data;
  const fields = {
    ...rest,
    slug,
    sku,
    type,
    material,
    occasion,
    collection,
    colour,
    category,
    fabric: fabric?.base ? fabric : { base: baseForColour(colour), ...(fabric || {}) },
  };

  const imgRows = images.map((im, i) => ({
    url: im.url,
    alt: im.alt || [data.name, data.color].filter(Boolean).join(" — "),
    width: im.width ?? null,
    height: im.height ?? null,
    blurData: im.blurData ?? null,
    aiImage: Boolean(im.aiImage),
    position: i,
  }));

  const product = await db.$transaction(async (tx) => {
    const p = id ? await tx.product.update({ where: { id }, data: fields }) : await tx.product.create({ data: fields });
    await tx.productImage.deleteMany({ where: { productId: p.id } });
    if (imgRows.length) await tx.productImage.createMany({ data: imgRows.map((r) => ({ ...r, productId: p.id })) });
    return p;
  });
  return { product, previousSlug: existing?.slug };
}

/** Full product for the editor. */
export async function getProductForEdit(id) {
  return db.product.findUnique({
    where: { id },
    include: { images: { orderBy: { position: "asc" } } },
  });
}

/** slug → name map of every category (for AI prompts). */
export async function categoryNames() {
  const rows = await db.category.findMany({ select: { slug: true, name: true } });
  return Object.fromEntries(rows.map((r) => [r.slug, r.name]));
}
