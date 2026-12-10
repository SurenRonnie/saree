import "server-only";
import { ZodError } from "zod";
import { db } from "./db";
import { slugify } from "./utils";
import { aiEnabled } from "./ai";
import { aiEnrichRow, cleanHex, normalizeAttr, normalizeColour, sanitizeHtml } from "./admin-ai";
import { categoryNames, productInput, saveProduct } from "./admin-products";
import { importRemoteImage } from "./storage";
import { FAMILIES, KINDS } from "./saree-attrs";
import { IMPORT_KEYS } from "@/components/admin/import/fields";

/* ───────────── Parsers ───────────── */

const str = (v) => (v === null || v === undefined ? "" : String(v).trim());

/** "₹1,999.00" → 1999. null when absent/unparseable. */
export function parseNum(v) {
  const s = str(v).replace(/,/g, "");
  if (!s) return null;
  const m = s.match(/-?\d+(?:\.\d+)?/);
  if (!m) return null;
  const n = Number(m[0]);
  return Number.isFinite(n) ? Math.round(n) : null;
}

/** yes/true/1/y → true, no/false/0/n → false, else undefined */
export function parseBool(v) {
  const s = str(v).toLowerCase();
  if (/^(yes|y|true|1|on)$/.test(s)) return true;
  if (/^(no|n|false|0|off)$/.test(s)) return false;
  return undefined;
}

export const parseList = (v) =>
  str(v)
    .split("|")
    .map((x) => x.trim())
    .filter(Boolean);

const PRIVATE_HOST = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[?::1\]?$|\[?f[cd])/i;
function safeRemoteUrl(u) {
  try {
    const url = new URL(u);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    if (PRIVATE_HOST.test(url.hostname)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

const zodMessage = (e) => {
  const f = e.flatten();
  const parts = Object.entries(f.fieldErrors).map(([k, v]) => `${k}: ${v?.[0]}`);
  return [...f.formErrors, ...parts].join("; ") || "Validation failed";
};

const ATTR_KEYS = ["pattern", "border", "weaving", "embellishment", "ships"];
const GROUP_KEYS = ["type", "material", "occasion", "collection"];
const familyKeys = () => FAMILIES.map((f) => f.value);
const kindKeys = () => KINDS.map((k) => k.value);

/* ───────────── Category lookup ───────────── */

/** Loaded once per request: per-group maps from lowercased slug / name → slug. */
export async function loadCategoryIndex() {
  const rows = await db.category.findMany({ select: { slug: true, name: true, group: true } });
  const idx = {};
  for (const r of rows) {
    idx[r.group] ||= new Map();
    idx[r.group].set(r.slug.toLowerCase(), r.slug);
    idx[r.group].set(r.name.toLowerCase(), r.slug);
    idx[r.group].set(slugify(r.name), r.slug);
  }
  return idx;
}

function resolveSlugs(values, group, idx, warnings) {
  const map = idx[group] || new Map();
  const out = [];
  for (const v of values) {
    const s = map.get(v.toLowerCase()) || map.get(slugify(v));
    if (s) out.push(s);
    else warnings.push(`Unknown ${group} "${v}" skipped — create it in Categories first`);
  }
  return [...new Set(out)];
}

/* ───────────── Row → product input ───────────── */

/** Convert one mapped CSV row (strings) into a partial productInput-shaped object (only provided fields). */
export function normaliseRow(raw, idx, warnings) {
  const r = {};
  for (const k of IMPORT_KEYS) r[k] = str(raw?.[k]);
  const out = {};
  const setIf = (k, v) => {
    if (v !== null && v !== undefined && v !== "" && !(Array.isArray(v) && !v.length)) out[k] = v;
  };

  setIf("name", r.name.slice(0, 200));
  setIf("sku", r.sku.toUpperCase().slice(0, 60));
  setIf("slug", slugify(r.slug).slice(0, 100));
  for (const k of ["price", "mrp", "costPrice", "stock", "lowStockAt"]) {
    if (!r[k]) continue;
    const n = parseNum(r[k]);
    if (n === null || n < 0) warnings.push(`Ignored ${k} "${r[k]}" (not a number)`);
    else out[k] = n;
  }
  if (r.status) {
    const s = r.status.toUpperCase();
    if (["DRAFT", "ACTIVE", "ARCHIVED"].includes(s)) out.status = s;
    else if (/^(published|live|yes|true|1)$/i.test(r.status)) out.status = "ACTIVE";
    else warnings.push(`Unknown status "${r.status}", using default`);
  }
  if (r.kind) {
    const k = r.kind.toLowerCase();
    if (kindKeys().includes(k)) out.kind = k;
    else warnings.push(`Unknown photo kind "${r.kind}" (use photo or hanger)`);
  }
  setIf("badge", r.badge.slice(0, 30));

  for (const g of GROUP_KEYS) if (r[g]) setIf(g, resolveSlugs(parseList(r[g]), g, idx, warnings));
  if (r.colour) {
    const [c] = resolveSlugs([r.colour], "colour", idx, []);
    const slug = c || normalizeColour(r.colour, [...new Set(idx.colour?.values() || [])]);
    if (slug) out.colour = slug;
    else warnings.push(`Unknown colour "${r.colour}" skipped`);
  }
  if (r.category) {
    const all = GROUP_KEYS.map((g) => idx[g]).filter(Boolean);
    const hit = all.map((m) => m.get(r.category.toLowerCase()) || m.get(slugify(r.category))).find(Boolean);
    if (hit) out.category = hit;
    else warnings.push(`Unknown primary category "${r.category}" skipped`);
  }
  if (r.family) {
    const f = r.family.toLowerCase();
    if (familyKeys().includes(f)) out.family = f;
    else warnings.push(`Unknown weave family "${r.family}" skipped`);
  }

  setIf("color", r.shade.slice(0, 60));
  if (r.hex) {
    const h = cleanHex(r.hex);
    if (h) out.hex = h;
    else warnings.push(`Ignored hex "${r.hex}" (use #rrggbb)`);
  }
  for (const k of ["fabricType", "zari", "weave", "length", "weight", "care"]) setIf(k, r[k]);
  for (const k of ATTR_KEYS) {
    if (!r[k]) continue;
    out[k] = normalizeAttr(k, r[k]) || r[k].slice(0, 80);
  }

  setIf("shortDescription", r.shortDescription);
  if (r.description) out.description = sanitizeHtml(/<[a-z]/i.test(r.description) ? r.description : r.description.split(/\n{2,}/).map((p) => `<p>${p}</p>`).join(""), ["h3"]);
  setIf("highlights", parseList(r.highlights));
  setIf("tags", parseList(r.tags).map((t) => t.toLowerCase()));
  setIf("seoTitle", r.seoTitle);
  setIf("seoDesc", r.seoDesc);
  for (const k of ["isFeatured", "codAvailable", "blouse"]) {
    const b = parseBool(r[k]);
    if (b !== undefined) out[k] = b;
    else if (r[k]) warnings.push(`Ignored ${k} "${r[k]}" (use yes/no)`);
  }
  out._images = parseList(r.images);
  out._aiImages = parseBool(r.aiImages) === true;
  return out;
}

/** Existing product → productInput-shaped object (so a partial CSV row can be overlaid without wiping data). */
function existingToInput(p) {
  // drop read-only columns
  const { id, createdAt, updatedAt, ratingAvg, ratingCount, soldCount, viewCount, images, ...rest } = p;
  return { ...rest, images: images.map((im) => ({ url: im.url, alt: im.alt, width: im.width, height: im.height, blurData: im.blurData, aiImage: im.aiImage })) };
}

async function resolveImages(urls, { download }, warnings) {
  const out = [];
  for (const u of urls.slice(0, 20)) {
    if (/^\/(uploads|images)\//.test(u)) {
      out.push({ url: u });
      continue;
    }
    const safe = safeRemoteUrl(u);
    if (!safe) {
      warnings.push(`Skipped invalid image URL "${u.slice(0, 80)}"`);
      continue;
    }
    if (!download) {
      out.push({ url: safe });
      continue;
    }
    try {
      out.push(await importRemoteImage(safe, { folder: "products" }));
    } catch (e) {
      warnings.push(`Image download failed (${u.slice(0, 60)}): ${e.message}`);
    }
  }
  return out;
}

/**
 * Import one mapped row.
 * options: { enrich, downloadImages, updateExisting, defaultStatus }
 * ctx: { idx?, names? } — filled lazily and reused across rows of one request.
 * → { ok, id, slug, action: "created"|"updated", error, warnings }
 */
export async function importRow(raw, options, ctx) {
  const warnings = [];
  try {
    ctx.idx ||= await loadCategoryIndex();
    const row = normaliseRow(raw, ctx.idx, warnings);
    const { _images, _aiImages, ...provided } = row;

    let existing = null;
    if (provided.sku) {
      existing = await db.product.findFirst({
        where: { sku: { equals: provided.sku, mode: "insensitive" } },
        include: { images: { orderBy: { position: "asc" } } },
      });
      if (existing && !options.updateExisting) return { ok: false, error: `SKU exists (${existing.sku})`, warnings, skipped: true };
    }

    if (!existing) {
      if (!provided.name) return { ok: false, error: "Name is required", warnings };
      if (!provided.price) return { ok: false, error: "Price is required", warnings };
    }

    const data = existing ? { ...existingToInput(existing), ...provided } : { status: options.defaultStatus || "DRAFT", ...provided };
    if (_images.length) {
      const imgs = await resolveImages(_images, { download: options.downloadImages }, warnings);
      if (imgs.length) data.images = row._aiImages ? imgs.map((im) => ({ ...im, aiImage: true })) : imgs;
    }
    if (!data.images) data.images = [];

    if (options.enrich) {
      try {
        ctx.names ||= await categoryNames();
        const extra = await aiEnrichRow(data, ctx.names);
        for (const [k, v] of Object.entries(extra)) {
          const cur = data[k];
          if (v && (!cur || (Array.isArray(cur) && !cur.length))) data[k] = v;
        }
      } catch (e) {
        warnings.push(`AI enrichment failed: ${String(e.message || e).slice(0, 120)}`);
      }
    }

    const parsed = productInput.parse(data);
    const { product } = await saveProduct(parsed, existing?.id);
    return { ok: true, id: product.id, slug: product.slug, action: existing ? "updated" : "created", warnings };
  } catch (e) {
    const error = e instanceof ZodError ? zodMessage(e) : e?.code === "P2002" ? "Duplicate value (SKU or slug already exists)" : String(e?.message || e).slice(0, 240);
    return { ok: false, error, warnings };
  }
}

export const canEnrich = () => aiEnabled(); // async
