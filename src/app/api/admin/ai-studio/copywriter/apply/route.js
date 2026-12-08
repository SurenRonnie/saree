import { z } from "zod";
import { db } from "@/lib/db";
import { ok } from "@/lib/api";
import { adminRoute, readJson, revalidateCatalog, revalidateLayout } from "@/lib/admin-api";
import { getSettingsFresh, saveSettingGroup, splitLines } from "@/lib/settings";


const schema = z.object({
  heroTitle: z.string().trim().min(2, "Hero title is required").max(80),
  heroSubtitle: z.string().trim().max(200).default(""),
  announcement: z.string().trim().max(140).default(""),
});

/**
 * POST {heroTitle, heroSubtitle, announcement}
 * → writes the first home_hero banner's title/subtitle and puts the announcement at the top of
 *   settings.home.announcements (newline-separated). Returns { banner, home }.
 */
export const POST = adminRoute(
  async (req) => {
    const data = await readJson(req, schema);
    const hero = await db.banner.findFirst({ where: { placement: "home_hero" }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true } });
    const banner = hero
      ? await db.banner.update({ where: { id: hero.id }, data: { title: data.heroTitle, subtitle: data.heroSubtitle || null }, select: { id: true, title: true, subtitle: true } })
      : null;

    const settings = await getSettingsFresh();
    let home = settings.home;
    if (data.announcement) {
      const lines = [data.announcement, ...splitLines(settings.home?.announcements).filter((l) => l !== data.announcement)].slice(0, 8);
      home = { ...settings.home, announcements: lines.join("\n") };
      await saveSettingGroup("home", home);
    }
    revalidateLayout();
    revalidateCatalog(); // hero banners are part of the cached storefront data
    return ok({ banner, home, message: hero ? undefined : "No home hero banner yet — only the announcement was applied" });
  },
  { role: "ADMIN" }
);
