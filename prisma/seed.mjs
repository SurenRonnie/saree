// Seeds the database with the original Varnam catalogue, taxonomy, hero slides and the first admin.
// Safe to re-run: every record is upserted by its natural key (slug / sku / code / email).
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { GROUPS } from "./seed-data/taxonomy.mjs";
import { PRODUCTS, CATEGORIES, REVIEWS } from "./seed-data/products.mjs";

const db = new PrismaClient();

async function admin() {
  const email = (process.env.ADMIN_EMAIL || "admin@varnamsilks.in").toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!password) throw new Error("Set ADMIN_PASSWORD in .env before seeding");
  const existing = await db.user.findUnique({ where: { email } });
  if (existing) return console.log(`admin: ${email} already exists (password unchanged)`);
  await db.user.create({ data: { email, name: "Store Owner", role: "ADMIN", passwordHash: await bcrypt.hash(password, 11) } });
  console.log(`admin: created ${email}`);
}

async function categories() {
  const featured = new Map(CATEGORIES.map((c, i) => [c.slug, { ...c, order: i }]));
  let n = 0;
  for (const g of GROUPS) {
    let order = 0;
    for (const s of g.sections) {
      for (const v of s.values) {
        const f = featured.get(v.slug);
        const data = {
          group: g.key,
          section: s.title,
          name: f?.name || v.label,
          native: f?.native || v.native || null,
          blurb: f?.blurb || v.blurb || null,
          image: f?.image || null,
          focus: f?.focus || null,
          hex: v.hex || null,
          swatch: v.swatch || null,
          tone: v.tone || [],
          featured: Boolean(f),
          sortOrder: f ? f.order : 100 + order,
        };
        order++;
        await db.category.upsert({ where: { slug: v.slug }, update: {}, create: { slug: v.slug, ...data } });
        n++;
      }
    }
  }
  // featured storefront tiles that are not plain taxonomy values (e.g. "bridal" is an occasion, "cotton" a material)
  for (const c of CATEGORIES) {
    const hit = await db.category.findUnique({ where: { slug: c.slug } });
    if (hit && !hit.featured) await db.category.update({ where: { slug: c.slug }, data: { featured: true, name: c.name, native: c.native, blurb: c.blurb, image: c.image, focus: c.focus, sortOrder: CATEGORIES.indexOf(c) } });
  }
  console.log(`categories: ${n}`);
}

const html = (t) => (t ? `<p>${String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>` : null);

async function products() {
  let i = 0;
  for (const p of PRODUCTS) {
    const data = {
      name: p.name,
      kind: p.kind,
      focus: p.focus || "50% 25%",
      category: p.category,
      family: p.family,
      type: p.type,
      material: p.material,
      occasion: p.occasion,
      collection: p.collection,
      colour: p.colour,
      color: p.color,
      hex: p.hex,
      pattern: p.pattern,
      border: p.border,
      weaving: p.weaving,
      embellishment: p.embellishment,
      blouse: p.blouse !== false,
      ships: p.ships,
      fabricType: p.fabricType,
      zari: p.zari,
      weave: p.weave,
      length: p.length,
      weight: p.weight,
      care: p.care,
      shortDescription: p.description?.split(/(?<=\.)\s/)[0]?.slice(0, 160) || null,
      description: html(p.description),
      highlights: [],
      price: p.price,
      mrp: p.mrp,
      stock: 4 + ((i * 7) % 9),
      status: "ACTIVE",
      badge: p.badge,
      isFeatured: p.collection.includes("best-sellers"),
      fabric: p.fabric,
      tags: [],
      soldCount: p.sold,
      createdAt: new Date(`${p.added}T10:00:00+05:30`),
    };
    const saved = await db.product.upsert({ where: { slug: p.slug }, update: {}, create: { slug: p.slug, sku: p.sku, ...data } });
    if (!(await db.productImage.count({ where: { productId: saved.id } }))) {
      const urls = [...new Set([p.hanger, ...(p.images || [])])];
      await db.productImage.createMany({ data: urls.map((url, position) => ({ productId: saved.id, url, alt: `${p.name} — ${p.color} ${p.fabricType || "saree"}`, position })) });
    }
    i++;
  }
  console.log(`products: ${PRODUCTS.length}`);
}

async function reviews() {
  if (await db.review.count()) return console.log("reviews: already seeded");
  for (const r of REVIEWS) {
    const p = await db.product.findFirst({ where: { name: r.product } });
    if (!p) continue;
    await db.review.create({ data: { productId: p.id, name: r.name, city: r.city, rating: 5, body: r.text, status: "APPROVED", verified: true, featured: true, sentiment: "positive" } });
  }
  console.log(`reviews: ${REVIEWS.length}`);
}

async function banners() {
  if (await db.banner.count()) return console.log("banners: already seeded");
  const bySlugCat = async (slug) => (await db.product.findFirst({ where: { category: slug, status: "ACTIVE" }, orderBy: { soldCount: "desc" } }))?.id || null;
  await db.banner.createMany({
    data: [
      { sortOrder: 0, layout: "pedestal", image: "/images/hero/tissue-pedestal.webp", alt: "Ivory and gold Kanchipuram tissue silk saree draped on a stand over a travertine pedestal", title: "The Art of\nSix Yards.", subtitle: "Pure silk, real zari, woven by hand on pit looms. Every saree is made to be handed down.", ctaLabel: "View collection", ctaHref: "/collections", badge: "Pure silk · Real zari" },
      { sortOrder: 1, layout: "framed", image: "/images/photos/cat-banarasi.webp", focus: "50% 22%", alt: "Woman in a purple Banarasi silk saree with gold zari", title: "Woven in\nBanaras.", subtitle: "Kadhwa butis and jaal patterns from the looms of Varanasi, in pure katan silk with real zari.", ctaLabel: "Shop Banarasi", ctaHref: "/collections/banarasi", badge: "Silk Mark certified", productId: await bySlugCat("banarasi") },
      { sortOrder: 2, layout: "framed", image: "/images/photos/silk-red2.webp", focus: "50% 20%", alt: "Bride in a red and pink silk saree with gold zari and temple jewellery", title: "Made for the\nMuhurtham.", subtitle: "Heavy zari heirlooms for the most important morning of her life. Unfold each one in 3D before you choose.", ctaLabel: "Shop bridal silk", ctaHref: "/collections/bridal", badge: "Free shipping · COD", productId: await bySlugCat("bridal") },
    ],
  });
  console.log("banners: 3 hero slides");
}

/** Ratings shown on the storefront always come from real approved reviews. */
async function ratings() {
  const stats = await db.review.groupBy({ by: ["productId"], where: { status: "APPROVED" }, _avg: { rating: true }, _count: { _all: true } });
  await db.product.updateMany({ data: { ratingAvg: 0, ratingCount: 0 } });
  for (const st of stats) {
    await db.product.update({ where: { id: st.productId }, data: { ratingAvg: Math.round((st._avg.rating || 0) * 100) / 100, ratingCount: st._count._all } });
  }
  console.log(`ratings: ${stats.length} products with reviews`);
}

async function coupons() {
  await db.coupon.upsert({ where: { code: "WELCOME10" }, update: {}, create: { code: "WELCOME10", description: "10% off your first saree (up to ₹1,500)", type: "PERCENT", value: 10, minOrder: 2999, maxDiscount: 1500 } });
  console.log("coupons: WELCOME10");
}

try {
  await admin();
  await categories();
  await products();
  await reviews();
  await ratings();
  await banners();
  await coupons();
} finally {
  await db.$disconnect();
}
