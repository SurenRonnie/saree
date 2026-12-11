#!/usr/bin/env node
// Pre-builds the optimised product/banner images so the first shoppers after a deploy
// (or after new products are added) don't wait for them to be generated.
//
//   node deploy/warm-images.mjs [https://varnamsaree.com] [--concurrency=1]
//
// It reads sitemap.xml, opens every page, and requests the image sizes a phone
// (412 px, 2.6x screen) and a laptop (1440 px, 1x) would pick from each <img srcset>.
// Already-optimised images come back instantly from the cache, so re-running is cheap.
// One request at a time by default, so the live site stays responsive while it runs.

const args = process.argv.slice(2);
const origin = (args.find((a) => !a.startsWith("--")) || "https://varnamsaree.com").replace(/\/$/, "");
const concurrency = Number((args.find((a) => a.startsWith("--concurrency=")) || "=1").split("=")[1]) || 1;
const PROFILES = [
  { vw: 412, dpr: 2.625 }, // typical Android phone
  { vw: 1440, dpr: 1 }, // laptop
];

const get = async (url, accept = "text/html") => {
  const res = await fetch(url, { headers: { accept, "user-agent": "varnam-image-warmup" }, signal: AbortSignal.timeout(120000) });
  return res;
};

// Width (CSS px) an <img sizes="..."> resolves to for a given viewport width.
const slotWidth = (sizes, vw) => {
  for (const part of (sizes || "100vw").split(",").map((s) => s.trim())) {
    const m = part.match(/^\(max-width:\s*(\d+)px\)\s+(.+)$/);
    const val = m ? (vw <= Number(m[1]) ? m[2] : null) : part;
    if (!val) continue;
    if (val.endsWith("vw")) return (parseFloat(val) / 100) * vw;
    if (val.endsWith("px")) return parseFloat(val);
  }
  return vw;
};

const pickVariants = (html) => {
  const out = new Set();
  for (const [tag] of html.replace(/&amp;/g, "&").matchAll(/<img\b[^>]*>/g)) {
    const srcset = tag.match(/srcSet="([^"]+)"/i)?.[1];
    if (!srcset || !srcset.includes("/_next/image")) continue;
    const sizes = tag.match(/sizes="([^"]+)"/)?.[1];
    const cands = srcset.split(",").map((s) => s.trim().split(/\s+/)).map(([u, w]) => [u, parseInt(w, 10)]);
    for (const { vw, dpr } of PROFILES) {
      const need = sizes ? slotWidth(sizes, vw) * dpr : NaN;
      const hit = Number.isNaN(need) ? cands[0] : cands.find(([, w]) => w >= need) || cands.at(-1);
      if (hit) out.add(hit[0]);
    }
  }
  return out;
};

const pool = async (items, fn) => {
  const queue = [...items];
  await Promise.all(Array.from({ length: concurrency }, async () => { while (queue.length) await fn(queue.shift()); }));
};

const t0 = Date.now();
const sitemap = await (await get(`${origin}/sitemap.xml`, "application/xml")).text();
const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
console.log(`${pages.length} pages`);

const variants = new Set();
await pool(pages, async (p) => {
  try {
    const res = await get(origin + p);
    if (res.ok) for (const v of pickVariants(await res.text())) variants.add(v);
  } catch (e) { console.warn("page", p, e.message); }
});
console.log(`${variants.size} image sizes to check`);

let made = 0, cached = 0, failed = 0;
await pool([...variants], async (v) => {
  try {
    const res = await get(origin + v, "image/webp,image/*");
    await res.arrayBuffer();
    if (!res.ok) failed++;
    else if (res.headers.get("x-nextjs-cache") === "HIT") cached++;
    else made++;
  } catch { failed++; }
});
console.log(`done in ${Math.round((Date.now() - t0) / 1000)} s — generated ${made}, already cached ${cached}, failed ${failed}`);
