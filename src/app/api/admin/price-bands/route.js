import { z } from "zod";
import { db } from "@/lib/db";
import { ok } from "@/lib/api";
import { adminRoute, readJson, revalidateLayout, HttpError } from "@/lib/admin-api";
import { getSettingsFresh, saveSettingGroup } from "@/lib/settings";
import { slugify } from "@/lib/utils";

const band = z.object({
  slug: z.string().trim().max(60).optional(),
  label: z.string().trim().min(2).max(40),
  short: z.string().trim().max(20).optional(),
  min: z.coerce.number().int().min(0),
  max: z.union([z.coerce.number().int().min(1), z.null()]),
  tone: z.array(z.string().regex(/^#[0-9a-f]{6}$/i)).length(2),
});
const schema = z.object({ priceBands: z.array(band).min(1).max(10) });

export const GET = adminRoute(async () => ok({ priceBands: (await getSettingsFresh()).catalog.priceBands }));

/** PUT { priceBands } — replaces the storefront price bands (filters + /collections/<slug> pages). */
export const PUT = adminRoute(
  async (req) => {
    const { priceBands } = await readJson(req, schema);
    const bands = priceBands
      .map((b) => ({ ...b, slug: slugify(b.slug || b.label.replace(/₹/g, "").replace(/&/g, "and")), short: b.short || b.label }))
      .sort((a, b) => a.min - b.min);
    const slugs = new Set();
    for (const b of bands) {
      if (b.max !== null && b.max < b.min) throw new HttpError(422, `${b.label}: max must be at least min`);
      if (slugs.has(b.slug)) throw new HttpError(422, `Duplicate URL slug ${b.slug}`);
      slugs.add(b.slug);
    }
    const clash = await db.category.findFirst({ where: { slug: { in: [...slugs] } }, select: { slug: true } });
    if (clash) throw new HttpError(409, `/collections/${clash.slug} is already a category`);
    const current = (await getSettingsFresh()).catalog;
    await saveSettingGroup("catalog", { ...current, priceBands: bands });
    revalidateLayout();
    return ok({ priceBands: bands });
  },
  { role: "ADMIN" }
);
