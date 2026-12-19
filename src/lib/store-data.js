import "server-only";
import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "./db";
import { getSettings, splitLines } from "./settings";
import { GROUP_META, resolveFabric } from "./saree-attrs";
import { createCatalog } from "./catalog-core";
import { aiEnabled } from "./ai";

const stripHtml = (h) =>
  String(h || "")
    .replace(/<\/(p|li|h3)>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

/** DB row → the product shape every storefront component uses. */
function toStorefront(p) {
  const images = p.images.map((i) => i.url);
  return {
    id: p.id,
    slug: p.slug,
    sku: p.sku,
    name: p.name,
    kind: p.kind === "hanger" ? "hanger" : "photo",
    hanger: images[0] || "/images/photos/cat-kanchipuram.webp",
    images: images.length ? images : ["/images/photos/cat-kanchipuram.webp"],
    alts: p.images.map((i) => i.alt || p.name),
    /** cover image is an AI-rendered illustration, not a photo of the actual piece */
    aiImage: Boolean(p.images[0]?.aiImage),
    focus: p.focus || "50% 25%",
    category: p.category || p.type[0] || null,
    family: p.family || "silk",
    type: p.type,
    material: p.material,
    occasion: p.occasion,
    collection: p.collection,
    colour: p.colour,
    color: p.color || "",
    hex: p.hex || "#7a1636",
    pattern: p.pattern,
    border: p.border,
    weaving: p.weaving,
    embellishment: p.embellishment,
    blouse: p.blouse,
    ships: p.ships,
    price: p.price,
    mrp: Math.max(p.mrp, p.price),
    badge: p.badge,
    rating: Math.round((p.ratingAvg || 0) * 10) / 10,
    reviews: p.ratingCount,
    sold: p.soldCount,
    added: p.createdAt.toISOString().slice(0, 10),
    fabricType: p.fabricType,
    zari: p.zari,
    weave: p.weave,
    length: p.length,
    weight: p.weight,
    care: p.care,
    stock: p.stock,
    codAvailable: p.codAvailable,
    shortDescription: p.shortDescription,
    description: stripHtml(p.description) || p.shortDescription || "",
    descriptionHtml: p.description || null,
    highlights: p.highlights,
    seoTitle: p.seoTitle,
    seoDesc: p.seoDesc,
    fabric: resolveFabric(p.fabric, p.colour),
  };
}

/**
 * Everything the public storefront needs, as one serialisable object.
 * Cached until an admin change expires the "store" (or "settings") tag.
 */
async function loadStoreData() {
  "use cache";
  cacheTag("store");
  cacheLife("hours"); // hourly refresh also starts/ends scheduled banners on time
  const now = new Date();
  const [products, categories, banners, reviews, settings, aiOn, shopperRatings] = await Promise.all([
    db.product.findMany({
      where: { status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
      include: { images: { orderBy: { position: "asc" }, select: { url: true, alt: true, aiImage: true } } },
    }),
    db.category.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    db.banner.findMany({
      where: {
        isActive: true,
        AND: [{ OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gte: now } }] }],
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    }),
    db.review.findMany({
      where: { status: "APPROVED", featured: true },
      orderBy: { createdAt: "desc" },
      take: 12,
      include: { product: { select: { name: true, slug: true } } },
    }),
    getSettings(),
    aiEnabled().catch(() => false),
    // Ratings for Google: shopper reviews only. The sample reviews from the seed are "verified" without a customer.
    db.review.groupBy({ by: ["productId"], where: { status: "APPROVED", NOT: { verified: true, customerId: null } }, _avg: { rating: true }, _count: { _all: true } }),
  ]);
  const shopperRating = new Map(shopperRatings.map((r) => [r.productId, { value: Math.round(r._avg.rating * 10) / 10, count: r._count._all }]));

  const groups = GROUP_META.map((g) => {
    const rows = categories.filter((c) => c.group === g.key);
    const sections = [];
    for (const c of rows) {
      let s = sections.find((x) => x.title === c.section);
      if (!s) sections.push((s = { title: c.section, values: [] }));
      s.values.push({
        slug: c.slug,
        label: c.name,
        native: c.native,
        blurb: c.blurb,
        image: c.image,
        focus: c.focus,
        hex: c.hex,
        swatch: c.swatch,
        tone: c.tone?.length ? c.tone : undefined,
        seoTitle: c.seoTitle,
        seoDesc: c.seoDesc,
      });
    }
    return { ...g, sections };
  });

  const featured = categories
    .filter((c) => c.featured)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((c) => ({ slug: c.slug, name: c.name, native: c.native, blurb: c.blurb, image: c.image, focus: c.focus || "50% 30%" }));

  const priceBands = (settings.catalog?.priceBands || []).map((b) => ({ ...b, max: b.max == null ? Infinity : b.max }));

  return {
    products: products.map((p) => ({ ...toStorefront(p), shopperRating: shopperRating.get(p.id) || null })),
    groups,
    featured,
    priceBands,
    hero: banners
      .filter((b) => b.placement === "home_hero")
      .map((b) => ({
        id: b.id,
        layout: b.layout === "framed" ? "framed" : "pedestal",
        image: b.image || "/images/hero/tissue-pedestal.webp",
        alt: b.alt || b.title.replace(/\n/g, " "),
        title: b.title.split("\n").slice(0, 2),
        copy: b.subtitle || "",
        eyebrow: b.eyebrow || "",
        cta: b.ctaLabel && b.ctaHref ? { label: b.ctaLabel, href: b.ctaHref } : null,
        badge: b.badge || "",
        focus: b.focus || "50% 22%",
        productId: b.productId,
      })),
    promos: banners
      .filter((b) => b.placement !== "home_hero")
      .map((b) => ({ id: b.id, placement: b.placement, title: b.title, subtitle: b.subtitle, eyebrow: b.eyebrow, alt: b.alt, image: b.image, focus: b.focus, ctaLabel: b.ctaLabel, ctaHref: b.ctaHref, badge: b.badge, theme: b.theme, productId: b.productId })),
    reviews: reviews.map((r) => ({ name: r.name, city: r.city || "", text: r.body, rating: r.rating, product: r.product?.name || "", slug: r.product?.slug || null })),
    site: {
      ...settings.store,
      freeShippingAbove: settings.shipping.freeShippingAbove,
      shippingFee: settings.shipping.flatFee,
      etaDays: settings.shipping.etaDays,
      codEnabled: settings.payment.codEnabled,
      codFee: settings.payment.codFee,
      codMaxOrder: settings.payment.codMaxOrder,
      year: now.getFullYear(),
    },
    announcements: splitLines(settings.home.announcements),
    marquee: splitLines(settings.home.marquee),
    concierge: Boolean(settings.ai.concierge && aiOn), // the chat only appears once an NVIDIA key is configured
    seo: settings.seo,
  };
}

const EMPTY = {
  products: [],
  groups: GROUP_META.map((g) => ({ ...g, sections: [] })),
  featured: [],
  priceBands: [],
  hero: [],
  promos: [],
  reviews: [],
  site: { name: "Varnam", tagline: "", established: "", email: "", phone: "", whatsapp: "", address: "", freeShippingAbove: 0, shippingFee: 0, codFee: 0, returnDays: 7, year: 2026 },
  announcements: [],
  marquee: [],
  concierge: false,
  seo: {},
};

/** Storefront data for server components (deduped per request). */
export const getStoreData = cache(async () => {
  try {
    return await loadStoreData();
  } catch (e) {
    console.error("[store-data]", e?.message);
    if (process.env.NEXT_PHASE === "phase-production-build") throw e; // never bake an empty store into the build
    return EMPTY;
  }
});

/** Catalog helpers bound to the current data (server components, route handlers, metadata). */
export const getCatalog = cache(async () => createCatalog(await getStoreData()));
