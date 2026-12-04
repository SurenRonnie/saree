import { PRODUCTS } from "@/lib/products";
import { allSlugs } from "@/lib/taxonomy";

const BASE = "https://saree-ivory.vercel.app";

export default function sitemap() {
  const now = new Date("2026-12-04");
  return [
    { url: `${BASE}/`, lastModified: now, priority: 1 },
    { url: `${BASE}/collections`, lastModified: now, priority: 0.9 },
    { url: `${BASE}/categories`, lastModified: now, priority: 0.8 },
    ...allSlugs().map((s) => ({ url: `${BASE}/collections/${s}`, lastModified: now, priority: 0.7 })),
    ...PRODUCTS.map((p) => ({ url: `${BASE}/product/${p.slug}`, lastModified: new Date(p.added), priority: 0.6 })),
  ];
}
