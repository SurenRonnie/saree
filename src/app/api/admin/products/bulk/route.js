import { z } from "zod";
import { db } from "@/lib/db";
import { ok, HttpError, rateLimit } from "@/lib/api";
import { adminRoute, readJson, revalidateCatalog } from "@/lib/admin-api";
import { aiEnabled } from "@/lib/ai";
import { aiSeo } from "@/lib/admin-ai";
import { categoryNames } from "@/lib/admin-products";

const schema = z.object({
  ids: z.array(z.string()).min(1).max(500),
  action: z.enum(["publish", "draft", "archive", "delete", "feature", "unfeature", "cod", "nocod", "addcat", "removecat", "price", "seo"]),
  value: z.coerce.number().optional(), // percentage for price, e.g. -10 or 15
  category: z.string().trim().max(80).optional(), // collection-group category slug for addcat / removecat
  round: z.enum(["none", "9", "99", "10"]).optional().default("none"),
});

const STATUS = { publish: "ACTIVE", draft: "DRAFT", archive: "ARCHIVED" };
const FLAGS = { feature: { isFeatured: true }, unfeature: { isFeatured: false }, cod: { codAvailable: true }, nocod: { codAvailable: false } };

function roundPrice(n, mode) {
  n = Math.max(1, Math.round(n));
  if (mode === "9") return Math.max(9, Math.round(n / 10) * 10 - 1);
  if (mode === "99") return Math.max(99, Math.round(n / 100) * 100 - 1);
  if (mode === "10") return Math.max(10, Math.round(n / 10) * 10);
  return n;
}

export const POST = adminRoute(async (req, { user }) => {
  const { ids, action, value, category, round } = await readJson(req, schema);
  const rows = await db.product.findMany({ where: { id: { in: ids } }, select: { id: true } });
  const where = { id: { in: rows.map((r) => r.id) } };

  if (STATUS[action]) {
    if (action === "publish") {
      // refuse to publish sarees with no photo / zero price
      const bad = await db.product.findMany({ where: { ...where, OR: [{ images: { none: {} } }, { price: { lt: 1 } }] }, select: { id: true, name: true } });
      const badIds = new Set(bad.map((b) => b.id));
      const r = await db.product.updateMany({ where: { id: { in: rows.map((x) => x.id).filter((id) => !badIds.has(id)) } }, data: { status: "ACTIVE" } });
      revalidateCatalog();
      return ok({ count: r.count, skipped: bad.map((b) => b.name), message: bad.length ? `${bad.length} skipped (no photo or price)` : undefined });
    }
    const r = await db.product.updateMany({ where, data: { status: STATUS[action] } });
    revalidateCatalog();
    return ok({ count: r.count });
  }

  if (FLAGS[action]) {
    const r = await db.product.updateMany({ where, data: FLAGS[action] });
    revalidateCatalog();
    return ok({ count: r.count });
  }

  if (action === "addcat" || action === "removecat") {
    const cat = category ? await db.category.findUnique({ where: { slug: category }, select: { slug: true, group: true } }) : null;
    if (!cat || cat.group !== "collection") throw new HttpError(422, "Pick a collection to add or remove");
    const items = await db.product.findMany({ where, select: { id: true, collection: true } });
    const changed = items
      .map((p) => {
        const has = p.collection.includes(cat.slug);
        if (action === "addcat" && !has) return { id: p.id, collection: [...p.collection, cat.slug] };
        if (action === "removecat" && has) return { id: p.id, collection: p.collection.filter((s) => s !== cat.slug) };
        return null;
      })
      .filter(Boolean);
    if (changed.length) await db.$transaction(changed.map((c) => db.product.update({ where: { id: c.id }, data: { collection: c.collection } })));
    revalidateCatalog();
    return ok({ count: changed.length });
  }

  if (action === "delete") {
    if (user.role !== "ADMIN") throw new HttpError(403, "Only an ADMIN can delete products");
    const withOrders = await db.product.findMany({ where: { ...where, orderItems: { some: {} } }, select: { id: true } });
    const keep = new Set(withOrders.map((p) => p.id));
    const delIds = rows.map((r) => r.id).filter((id) => !keep.has(id));
    if (keep.size) await db.product.updateMany({ where: { id: { in: [...keep] } }, data: { status: "ARCHIVED" } });
    const r = await db.product.deleteMany({ where: { id: { in: delIds } } });
    revalidateCatalog();
    return ok({ count: r.count, archived: keep.size, message: keep.size ? `${keep.size} with orders were archived instead` : undefined });
  }

  if (action === "price") {
    if (!Number.isFinite(value) || value === 0 || value < -90 || value > 300) throw new HttpError(422, "Percentage must be between -90 and 300");
    const items = await db.product.findMany({ where, select: { id: true, price: true, mrp: true } });
    await db.$transaction(
      items.map((p) => {
        const price = roundPrice(p.price * (1 + value / 100), round);
        return db.product.update({ where: { id: p.id }, data: { price, mrp: Math.max(p.mrp, price) } });
      })
    );
    revalidateCatalog();
    return ok({ count: items.length });
  }

  if (action === "seo") {
    if (!(await aiEnabled())) throw new HttpError(503, "AI is not configured — add the NVIDIA API key in Settings → AI");
    if (ids.length > 10) throw new HttpError(422, "Send at most 10 products per AI SEO request");
    rateLimit(`ai:${user.id}`, 30, 60_000);
    const [products, names] = await Promise.all([db.product.findMany({ where }), categoryNames()]);
    const results = [];
    for (const p of products) {
      try {
        const seo = await aiSeo(p, names);
        await db.product.update({
          where: { id: p.id },
          data: { seoTitle: seo.seoTitle || p.seoTitle, seoDesc: seo.seoDesc || p.seoDesc, shortDescription: p.shortDescription || seo.shortDescription || null },
        });
        results.push({ id: p.id, ok: true, ...seo });
      } catch (e) {
        results.push({ id: p.id, ok: false, error: e.message });
      }
    }
    revalidateCatalog();
    return ok({ count: results.filter((r) => r.ok).length, results });
  }

  throw new HttpError(400, "Unknown action");
});
