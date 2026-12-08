import { z } from "zod";
import { ok } from "@/lib/api";
import { adminRoute, readJson } from "@/lib/admin-api";
import { categoryNames, readImageBuffer } from "@/lib/admin-products";
import { aiSeo, aiTags, aiRewriteDescription, aiHighlights, aiAltText, aiTranslate, TRANSLATE_LANGS } from "@/lib/admin-ai";

export const maxDuration = 90;

const optS = z.string().max(400).optional().nullable();
const arr = z.array(z.string().max(120)).max(30).optional().default([]);

const schema = z.object({
  task: z.enum(["seo", "tags", "description", "highlights", "alt", "translate"]),
  tone: z.enum(["premium", "playful", "minimal", "festive", "heritage"]).optional().default("premium"),
  lang: z.enum(TRANSLATE_LANGS).optional().default(TRANSLATE_LANGS[0]),
  imageUrls: z.array(z.string().max(1000)).max(10).optional().default([]),
  // current (unsaved) form state from the editor
  product: z
    .object({
      name: z.string().max(200).optional().default(""),
      price: z.coerce.number().optional().nullable(),
      type: arr,
      material: arr,
      occasion: arr,
      collection: arr,
      colour: optS,
      color: optS,
      fabricType: optS,
      zari: optS,
      weave: optS,
      pattern: optS,
      border: optS,
      weaving: optS,
      embellishment: optS,
      blouse: z.boolean().optional().nullable(),
      length: optS,
      weight: optS,
      care: optS,
      highlights: arr,
      shortDescription: optS,
      description: z.string().max(20000).optional().nullable(),
    })
    .passthrough(),
});

export const POST = adminRoute(
  async (req) => {
    const { task, tone, lang, imageUrls, product } = await readJson(req, schema);
    const names = await categoryNames();
    switch (task) {
      case "seo":
        return ok(await aiSeo(product, names));
      case "tags":
        return ok(await aiTags(product, names));
      case "description":
        return ok(await aiRewriteDescription(product, tone, names));
      case "highlights":
        return ok(await aiHighlights(product, names));
      case "translate":
        return ok(await aiTranslate(product, lang, names));
      case "alt": {
        const alts = [];
        for (const url of imageUrls.slice(0, 8)) {
          try {
            alts.push(await aiAltText(await readImageBuffer(url), product));
          } catch {
            alts.push(null);
          }
        }
        return ok({ alts });
      }
    }
  },
  { ai: true }
);
