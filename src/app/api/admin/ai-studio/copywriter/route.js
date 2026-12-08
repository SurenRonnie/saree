import { z } from "zod";
import { db } from "@/lib/db";
import { ok } from "@/lib/api";
import { adminRoute, readJson } from "@/lib/admin-api";
import { getSettingsFresh, splitLines } from "@/lib/settings";
import { aiCopywriter } from "@/lib/admin-ai";


const schema = z.object({ brief: z.string().max(400).optional().default("") });

/** POST {brief?} → { options: [{heroTitle, heroSubtitle, announcement}] } */
export const POST = adminRoute(
  async (req) => {
    const { brief } = await readJson(req, schema);
    const [settings, hero] = await Promise.all([
      getSettingsFresh(),
      db.banner.findFirst({ where: { placement: "home_hero" }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { title: true, subtitle: true } }),
    ]);
    const current = { heroTitle: hero?.title || "", heroSubtitle: hero?.subtitle || "", announcements: splitLines(settings.home?.announcements).slice(0, 3) };
    const options = await aiCopywriter({ storeName: settings.store?.name || "Varnam", current, brief: brief.trim() });
    return ok({ options });
  },
  { ai: true }
);
