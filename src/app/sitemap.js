import { getCatalog } from "@/lib/store-data";

const BASE = (process.env.NEXT_PUBLIC_SITE_URL || "https://saree-ivory.vercel.app").replace(/\/$/, "");

export default async function sitemap() {
  const { PRODUCTS, allSlugs } = await getCatalog();
  const now = new Date(PRODUCTS.reduce((m, p) => (p.added > m ? p.added : m), "2026-01-01"));
  return [
    { url: `${BASE}/`, lastModified: now, priority: 1 },
    { url: `${BASE}/collections`, lastModified: now, priority: 0.9 },
    { url: `${BASE}/categories`, lastModified: now, priority: 0.8 },
    ...allSlugs().map((s) => ({ url: `${BASE}/collections/${s}`, lastModified: now, priority: 0.7 })),
    ...PRODUCTS.map((p) => ({ url: `${BASE}/product/${p.slug}`, lastModified: new Date(p.added), priority: 0.6 })),
  ];
}
