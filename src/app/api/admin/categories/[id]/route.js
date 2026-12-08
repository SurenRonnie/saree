import { db } from "@/lib/db";
import { ok } from "@/lib/api";
import { adminRoute, readJson, revalidateCatalog, HttpError } from "@/lib/admin-api";
import { assertFreeSlug, categoryInput, moveReferences, usageCount } from "@/lib/admin-categories";
import { slugify } from "@/lib/utils";

export const PATCH = adminRoute(async (req, { params }) => {
  const current = await db.category.findUnique({ where: { id: params.id } });
  if (!current) throw new HttpError(404, "Category not found");
  const b = await readJson(req, categoryInput.partial());
  if (b.group && b.group !== current.group) throw new HttpError(422, "A category cannot move to another group — create a new one instead");
  const slug = b.slug === undefined ? current.slug : b.slug || slugify(b.name || current.name);
  if (slug !== current.slug) await assertFreeSlug(slug, current.id);
  const category = await db.category.update({ where: { id: current.id }, data: { ...b, slug, ...(b.tone ? { tone: b.tone } : {}) } });
  if (slug !== current.slug) await moveReferences(current.group, current.slug, slug);
  revalidateCatalog();
  return ok({ category, renamed: slug !== current.slug });
});

/** Deletes the category and removes it from every product that used it. */
export const DELETE = adminRoute(
  async (req, { params }) => {
    const current = await db.category.findUnique({ where: { id: params.id } });
    if (!current) throw new HttpError(404, "Category not found");
    const used = await usageCount(current.group, current.slug);
    await moveReferences(current.group, current.slug, null);
    await db.category.delete({ where: { id: current.id } });
    revalidateCatalog();
    return ok({ ok: true, detached: used });
  },
  { role: "ADMIN" }
);
