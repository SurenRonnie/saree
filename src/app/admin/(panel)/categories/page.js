import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/admin-api";
import { getSettingsFresh } from "@/lib/settings";
import CategoriesManager from "@/components/admin/categories/CategoriesManager";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const user = await requireAdminPage();
  const [categories, products, settings] = await Promise.all([
    db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    db.product.findMany({ select: { type: true, material: true, occasion: true, collection: true, colour: true, price: true } }),
    getSettingsFresh(),
  ]);
  // product counts per group:slug
  const counts = {};
  const bump = (k) => (counts[k] = (counts[k] || 0) + 1);
  for (const p of products) {
    for (const g of ["type", "material", "occasion", "collection"]) for (const s of p[g]) bump(`${g}:${s}`);
    if (p.colour) bump(`colour:${p.colour}`);
  }
  const bands = settings.catalog.priceBands.map((b) => ({ ...b, count: products.filter((p) => p.price >= b.min && (b.max == null || p.price <= b.max)).length }));
  return (
    <CategoriesManager
      categories={categories.map((c) => ({ ...c, productCount: counts[`${c.group}:${c.slug}`] || 0, createdAt: undefined, updatedAt: undefined }))}
      priceBands={bands}
      canDelete={user.role === "ADMIN"}
    />
  );
}
