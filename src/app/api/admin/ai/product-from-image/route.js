import { z } from "zod";
import { db } from "@/lib/db";
import { ok } from "@/lib/api";
import { adminRoute, readJson } from "@/lib/admin-api";
import { readImageBuffer, assertImage } from "@/lib/admin-products";
import { productFromImage } from "@/lib/admin-ai";

export const maxDuration = 120;

const schema = z.object({
  imageUrl: z.string().min(1).max(1000),
  imageCount: z.coerce.number().int().min(1).max(8).optional().default(1),
  hint: z.string().max(300).optional().default(""),
});

/**
 * Photo → full saree draft.
 * 1. vision model reads the photo → colour, pattern, border, weaving, zari, and type/fabric/occasion picked from the live category slugs
 * 2. text model writes name, copy, SEO, tags, alt texts and a price-band hint
 * Nothing is saved here — the editor shows the result for review.
 */
export const POST = adminRoute(
  async (req) => {
    const { imageUrl, imageCount, hint } = await readJson(req, schema);
    const buffer = await readImageBuffer(imageUrl);
    await assertImage(buffer, 15 * 1024 * 1024);
    const categories = await db.category.findMany({ where: { isActive: true }, select: { slug: true, name: true, group: true } });
    return ok(await productFromImage(buffer, { categories, imageCount, hint }));
  },
  { ai: true }
);
