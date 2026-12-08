// Pure catalogue logic over the storefront data (see lib/store-data.js). No server or client APIs,
// so the same functions run in server components and, via useCatalog(), in client components.
// Within a facet values are OR-ed, across facets AND-ed.

import { discountPct } from "./format";

export const DISCOUNTS = [10, 20, 30, 40];

// old URLs and common spellings
export const ALIASES = {
  kanchipuram: "kanjivaram",
  kanjeevaram: "kanjivaram",
  kanchi: "kanjivaram",
  "soft-silk-sarees": "soft-silk",
  party: "party-wear",
  office: "office-wear",
  daily: "daily-wear",
  casual: "casual-wear",
  silk: "pure-silk",
};

export const FACETS = [
  { key: "price", label: "Price", kind: "price" },
  { key: "type", label: "Saree Type", kind: "taxonomy" },
  { key: "material", label: "Fabric", kind: "taxonomy" },
  { key: "occasion", label: "Occasion", kind: "taxonomy" },
  { key: "colour", label: "Colour", kind: "colour" },
  { key: "collection", label: "Collection", kind: "taxonomy" },
  { key: "pattern", label: "Pattern", kind: "text" },
  { key: "border", label: "Border", kind: "text" },
  { key: "weaving", label: "Weaving method", kind: "text" },
  { key: "embellishment", label: "Embellishment", kind: "text" },
  { key: "blouse", label: "Blouse piece", kind: "text" },
  { key: "ships", label: "Availability", kind: "text" },
  { key: "discount", label: "Discount", kind: "discount" },
];
export const FACET_KEYS = FACETS.map((f) => f.key);

export const SORTS = [
  { id: "recommended", label: "Recommended" },
  { id: "new", label: "New arrivals" },
  { id: "popular", label: "Best sellers" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "discount", label: "Biggest discount" },
  { id: "rating", label: "Top rated" },
];

const SYNONYMS = {
  kanchipuram: "kanjivaram",
  kanjeevaram: "kanjivaram",
  kanchi: "kanjivaram",
  pattu: "silk",
  shaadi: "wedding",
  marriage: "wedding",
  dulhan: "bridal",
  bride: "bridal",
  diwali: "festive",
  navratri: "festive",
  pongal: "festive",
  onam: "kasavu",
  saari: "saree",
  sari: "saree",
  sequence: "sequin",
  georgete: "georgette",
};

const norm = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9₹ ]+/g, " ");
const tokens = (q) =>
  norm(q)
    .split(/\s+/)
    .filter((t) => t && !["saree", "sarees", "for", "the", "and", "in", "with", "a"].includes(t))
    .map((t) => SYNONYMS[t] || t);
const stemOf = (t) => (t.length > 4 ? t.replace(/s$/, "") : t);

export const emptyFilters = () => Object.fromEntries(FACET_KEYS.map((k) => [k, []]));

export function parseFilters(searchParams) {
  const f = emptyFilters();
  for (const k of FACET_KEYS) {
    const raw = searchParams.get(k);
    if (raw) f[k] = raw.split(",").filter(Boolean);
  }
  return f;
}

export function filtersToQuery(f, extra = {}) {
  const sp = new URLSearchParams();
  for (const k of FACET_KEYS) if (f[k]?.length) sp.set(k, f[k].join(","));
  for (const [k, v] of Object.entries(extra)) if (v) sp.set(k, v);
  const s = sp.toString();
  return s ? `?${s}` : "";
}

const attr = (p, key) => {
  if (key === "blouse") return [p.blouse ? "Included" : "Not included"];
  const v = p[key];
  return Array.isArray(v) ? v : v == null ? [] : [v];
};
const uniq = (arr) => [...new Set(arr)];
const rank = (p) => p.sold * 0.6 + p.rating * 40 + (Date.parse(p.added) / 8.64e7 - 20300) * 0.8;

export const isNew = (p) => p.collection.includes("new-arrivals");

const memo = new WeakMap();

/** Build every catalogue helper over one storefront data snapshot (memoised per snapshot). */
export function createCatalog(data) {
  if (memo.has(data)) return memo.get(data);
  const PRODUCTS = data.products;
  const GROUPS = data.groups;
  const PRICE_BANDS = data.priceBands;
  const CATEGORIES = data.featured;

  const BY_SLUG = new Map(PRODUCTS.map((p) => [p.slug, p]));
  const INDEX = new Map();
  for (const g of GROUPS) for (const s of g.sections) for (const val of s.values) INDEX.set(val.slug, { ...val, group: g.key, groupLabel: g.label, section: s.title });
  for (const b of PRICE_BANDS) INDEX.set(b.slug, { ...b, group: "price", groupLabel: "Price" });

  const valuesOf = (key) => GROUPS.find((g) => g.key === key)?.sections.flatMap((s) => s.values) || [];
  const groupOf = (key) => GROUPS.find((g) => g.key === key);
  const resolveSlug = (slug) => INDEX.get(ALIASES[slug] || slug) || null;
  const allSlugs = () => [...INDEX.keys()];
  const labelOf = (slug) => INDEX.get(slug)?.label || slug;
  const getProduct = (slug) => BY_SLUG.get(slug);

  /** Every saree in a storefront slug (attribute value, price band or alias). */
  function productsIn(slug) {
    const r = resolveSlug(slug);
    if (!r) return [];
    if (r.group === "price") return PRODUCTS.filter((p) => p.price >= r.min && p.price <= (r.max ?? Infinity));
    return PRODUCTS.filter((p) => {
      const val = p[r.group];
      return Array.isArray(val) ? val.includes(r.slug) : val === r.slug;
    });
  }
  const COUNTS = new Map();
  const categoryCount = (slug) => {
    if (!COUNTS.has(slug)) COUNTS.set(slug, productsIn(slug).length);
    return COUNTS.get(slug);
  };

  const FEATURED = new Map(CATEGORIES.map((c) => [c.slug, c]));
  /** Display info for any storefront slug. */
  function getCategory(slug) {
    const r = resolveSlug(slug);
    if (!r) return null;
    const f = FEATURED.get(r.slug);
    const first = productsIn(r.slug)[0];
    const image = f?.image || r.image || first?.hanger || "/images/photos/cat-kanchipuram.webp";
    return {
      ...r,
      name: f?.name || r.label,
      native: f?.native || r.native || null,
      blurb: f?.blurb || r.blurb || `Shop ${r.label.toLowerCase()} sarees at ${data.site.name} — Cash on Delivery across India.`,
      image,
      imageKind: f || r.image ? "photo" : first?.kind || "photo",
      focus: f?.focus || r.focus || first?.focus || "50% 30%",
    };
  }

  /** Colourways of the same weave family (max 8, includes p). */
  const familyOf = (p) => [p, ...PRODUCTS.filter((x) => x.family === p.family && x.slug !== p.slug)].slice(0, 8);

  /* ---------- search ---------- */
  const HAY = new Map(
    PRODUCTS.map((p) => [
      p.slug,
      norm(
        [p.name, p.sku, p.color, labelOf(p.colour), p.fabricType, p.weave, p.zari, p.pattern, p.border, p.embellishment, ...p.type.map(labelOf), ...p.material.map(labelOf), ...p.occasion.map(labelOf), ...p.collection.map(labelOf), p.description].join(" ")
      ),
    ])
  );

  function scoreProduct(p, q) {
    const ts = tokens(q);
    if (!ts.length) return 1;
    const h = HAY.get(p.slug) || "";
    const name = norm(p.name);
    let score = 0;
    for (const t of ts) {
      const stem = stemOf(t);
      if (!h.includes(stem)) return 0;
      score += name.includes(stem) ? 3 : 1;
    }
    return score;
  }

  function searchCategories(q, limit = 6) {
    const ts = tokens(q);
    if (!ts.length) return [];
    const out = [];
    const consider = (slug, label, group) => {
      const l = norm(label);
      if (ts.every((t) => l.includes(stemOf(t)) || norm(group).includes(t))) out.push({ slug, label, group });
    };
    for (const g of GROUPS) for (const val of valuesOf(g.key)) consider(val.slug, val.label, g.label);
    for (const b of PRICE_BANDS) consider(b.slug, b.label, "Price");
    return out.slice(0, limit);
  }

  const searchProducts = (q, list = PRODUCTS) =>
    list
      .map((p) => [p, scoreProduct(p, q)])
      .filter(([, s]) => s > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([p]) => p);

  /* ---------- filters ---------- */
  function passes(p, key, values) {
    if (!values?.length) return true;
    if (key === "price")
      return values.some((slug) => {
        const b = PRICE_BANDS.find((x) => x.slug === slug);
        return b && p.price >= b.min && p.price <= (b.max ?? Infinity);
      });
    if (key === "discount") return discountPct(p.price, p.mrp) >= Math.min(...values.map(Number));
    const a = attr(p, key);
    return values.some((v) => a.includes(v));
  }

  const applyFilters = (list, f, skip = null) => list.filter((p) => FACET_KEYS.every((k) => k === skip || passes(p, k, f[k])));

  /** Options with counts for a facet, computed against every OTHER active facet. */
  function facetOptions(list, f, facet) {
    const base = applyFilters(list, f, facet.key);
    const count = (fn) => base.filter(fn).length;
    if (facet.kind === "price") return PRICE_BANDS.map((b) => ({ value: b.slug, label: b.label, count: count((p) => p.price >= b.min && p.price <= (b.max ?? Infinity)) }));
    if (facet.kind === "discount") return DISCOUNTS.map((d) => ({ value: String(d), label: `${d}% and above`, count: count((p) => discountPct(p.price, p.mrp) >= d) }));
    if (facet.kind === "taxonomy" || facet.kind === "colour")
      return valuesOf(facet.key).map((val) => ({ value: val.slug, label: val.label, hex: val.hex, swatch: val.swatch, count: count((p) => attr(p, facet.key).includes(val.slug)) }));
    const values = uniq(list.flatMap((p) => attr(p, facet.key)).filter(Boolean)).sort();
    return values.map((val) => ({ value: val, label: val, count: count((p) => attr(p, facet.key).includes(val)) }));
  }

  function sortProducts(list, sort, q = "") {
    const l = [...list];
    switch (sort) {
      case "new":
        return l.sort((a, b) => b.added.localeCompare(a.added));
      case "popular":
        return l.sort((a, b) => b.sold - a.sold);
      case "price-asc":
        return l.sort((a, b) => a.price - b.price);
      case "price-desc":
        return l.sort((a, b) => b.price - a.price);
      case "discount":
        return l.sort((a, b) => discountPct(b.price, b.mrp) - discountPct(a.price, a.mrp));
      case "rating":
        return l.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
      default:
        if (q) return l.sort((a, b) => scoreProduct(b, q) - scoreProduct(a, q));
        return l.sort((a, b) => rank(b) - rank(a));
    }
  }

  function activeChips(f) {
    const chips = [];
    for (const k of FACET_KEYS)
      for (const val of f[k] || []) chips.push({ key: k, value: val, label: k === "discount" ? `${val}%+ off` : k === "price" ? labelOf(val) : resolveSlug(val)?.label || val });
    return chips;
  }

  const api = {
    data,
    SITE: data.site,
    PRODUCTS,
    GROUPS,
    PRICE_BANDS,
    CATEGORIES,
    REVIEWS: data.reviews,
    HERO: data.hero,
    PROMOS: data.promos || [],
    ANNOUNCEMENTS: data.announcements,
    MARQUEE: data.marquee,
    getProduct,
    productsIn,
    productsInCategory: productsIn,
    categoryCount,
    getCategory,
    familyOf,
    valuesOf,
    groupOf,
    resolveSlug,
    allSlugs,
    labelOf,
    scoreProduct,
    searchCategories,
    searchProducts,
    applyFilters,
    facetOptions,
    sortProducts,
    activeChips,
  };
  memo.set(data, api);
  return api;
}
