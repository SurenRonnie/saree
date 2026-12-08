import { adminRoute, csvResponse, toCsv } from "@/lib/admin-api";
import { db } from "@/lib/db";
import { IMPORT_KEYS } from "@/components/admin/import/fields";


/** GET → CSV of every saree, using the import template's headers (round-trips through /admin/import). */
export const GET = adminRoute(async (req) => {
  const status = new URL(req.url).searchParams.get("status");
  const products = await db.product.findMany({
    where: ["DRAFT", "ACTIVE", "ARCHIVED"].includes(status) ? { status } : {},
    orderBy: { createdAt: "asc" },
    include: { images: { orderBy: { position: "asc" }, select: { url: true } } },
  });
  const yn = (b) => (b ? "yes" : "no");
  const rows = products.map((p) => ({
    name: p.name,
    sku: p.sku,
    slug: p.slug,
    status: p.status,
    kind: p.kind,
    badge: p.badge,
    type: p.type,
    material: p.material,
    occasion: p.occasion,
    collection: p.collection,
    colour: p.colour,
    category: p.category,
    family: p.family,
    shade: p.color,
    hex: p.hex,
    fabricType: p.fabricType,
    zari: p.zari,
    weave: p.weave,
    pattern: p.pattern,
    border: p.border,
    weaving: p.weaving,
    embellishment: p.embellishment,
    blouse: yn(p.blouse),
    ships: p.ships,
    length: p.length,
    weight: p.weight,
    care: p.care,
    price: p.price,
    mrp: p.mrp,
    costPrice: p.costPrice,
    stock: p.stock,
    lowStockAt: p.lowStockAt,
    codAvailable: yn(p.codAvailable),
    shortDescription: p.shortDescription,
    description: p.description,
    highlights: p.highlights,
    tags: p.tags,
    seoTitle: p.seoTitle,
    seoDesc: p.seoDesc,
    images: p.images.map((i) => i.url),
    isFeatured: yn(p.isFeatured),
  }));
  const stamp = new Date().toISOString().slice(0, 10);
  return csvResponse(toCsv(rows, IMPORT_KEYS), `sarees-${stamp}.csv`);
});
