import { db } from "@/lib/db";
import { ok } from "@/lib/api";
import { adminRoute, readJson, revalidateCatalog } from "@/lib/admin-api";
import { assertFreeSlug, categoryInput } from "@/lib/admin-categories";
import { slugify } from "@/lib/utils";

export const GET = adminRoute(async () => ok({ categories: await db.category.findMany({ orderBy: [{ group: "asc" }, { sortOrder: "asc" }, { name: "asc" }] }) }));

export const POST = adminRoute(async (req) => {
  const b = await readJson(req, categoryInput);
  const slug = b.slug || slugify(b.name);
  await assertFreeSlug(slug);
  const last = await db.category.findFirst({ where: { group: b.group }, orderBy: { sortOrder: "desc" }, select: { sortOrder: true } });
  const category = await db.category.create({ data: { ...b, slug, tone: b.tone || [], sortOrder: b.sortOrder ?? (last?.sortOrder ?? 0) + 1 } });
  revalidateCatalog();
  return ok({ category }, { status: 201 });
});
