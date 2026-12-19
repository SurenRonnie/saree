import { getCatalog } from "@/lib/store-data";
import { siteUrl } from "@/lib/utils";

const abs = (u) => (/^https?:\/\//.test(u) ? u : siteUrl(u));

export default async function sitemap() {
  const { PRODUCTS, allSlugs, categoryCount, productsIn } = await getCatalog();
  const newest = (list) => new Date(list.reduce((m, p) => (p.added > m ? p.added : m), "2026-01-01"));
  const now = newest(PRODUCTS);
  return [
    { url: siteUrl("/"), lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: siteUrl("/collections"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: siteUrl("/categories"), lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: siteUrl("/contact"), changeFrequency: "yearly", priority: 0.3 },
    // categories without sarees are noindex (see collections/[slug]) so they stay out of the sitemap
    ...allSlugs()
      .filter((s) => categoryCount(s) > 0)
      .map((s) => ({ url: siteUrl(`/collections/${s}`), lastModified: newest(productsIn(s)), changeFrequency: "weekly", priority: 0.7 })),
    ...PRODUCTS.map((p) => ({ url: siteUrl(`/product/${p.slug}`), lastModified: new Date(p.added), changeFrequency: "weekly", priority: 0.6, images: p.images.slice(0, 5).map(abs) })),
  ];
}
