import "server-only";
import { db } from "./db";
import { getSettings } from "./settings";
import { aiEnabled } from "./ai";
import { GROUP_META } from "./saree-attrs";

/**
 * Lookups the product editor needs: live categories grouped by GROUP_META
 * (type / material / occasion / colour / collection), the store name and AI status.
 * meta.groups = [{ key, label, plural, multi, categories: [{ id, slug, name, group, section, hex }] }]
 */
export async function editorMeta() {
  const [categories, settings, aiOn] = await Promise.all([
    db.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, slug: true, name: true, group: true, section: true, hex: true, isActive: true },
    }),
    getSettings(),
    aiEnabled(),
  ]);
  const groups = GROUP_META.map((g) => ({ ...g, categories: categories.filter((c) => c.group === g.key) }));
  return { meta: { groups, categories }, storeName: settings.store?.name || "Varnam", aiOn };
}
