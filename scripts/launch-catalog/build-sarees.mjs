// node scripts/launch-catalog/build-sarees.mjs [startSku=53] > rows.json
// Turns sarees.mjs into rows for POST /api/admin/import (same keys as the CSV importer).
import { SAREES } from "./sarees.mjs";

const start = Number(process.argv[2] || 53);
const title = (s) => s.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\bAnd\b/g, "and");
const SILKS = ["pure-silk", "soft-silk", "tussar-silk", "raw-silk", "muga-silk", "mulberry-silk", "tissue", "velvet", "crepe"];
const NATURAL = ["cotton", "linen", "khadi", "muslin"];
const BLENDS = ["cotton-silk", "chanderi-silk"];

function care(m) {
  if (m.some((x) => SILKS.includes(x))) return "Dry clean only";
  if (m.some((x) => BLENDS.includes(x))) return "Dry clean recommended, or gentle hand wash in cold water";
  if (m.some((x) => NATURAL.includes(x))) return "Gentle hand wash in cold water; dry in shade. Dry clean the first time";
  return "Hand wash or gentle machine wash in cold water; warm iron";
}
function weight(s) {
  if (s.m.includes("velvet")) return "850 g";
  if (s.fam === "silk") return s.p > 12000 ? "750 g" : "650 g";
  return s.m.some((x) => ["polyester", "rayon", "viscose", "chiffon", "georgette", "net", "modal-silk", "satin"].includes(x)) ? "400 g" : "480 g";
}
const occasionText = (o) => {
  const words = o.map((x) => ({ "party-wear": "parties", "office-wear": "the office", "casual-wear": "casual outings", "daily-wear": "everyday wear", traditional: "temple visits and family functions", festive: "festivals" }[x] || `${x}s`));
  return words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words.at(-1)}` : words[0];
};
const styling = (s) =>
  s.fam === "silk"
    ? "Pair it with temple or antique gold jewellery and a contrast or matching blouse."
    : s.o.some((x) => ["party-wear", "reception", "engagement"].includes(x))
      ? "Style it with statement earrings and a sleek or embellished blouse."
      : "Keep it simple with oxidised or minimal jewellery and a cotton or matching blouse.";

const rows = SAREES.map((s, i) => {
  const sku = `VRM-SAR-${String(start + i).padStart(3, "0")}`;
  const zariLine = /^no zari$/i.test(s.zari) ? "" : ` ${s.zari}.`;
  const description = [
    `<p>${s.about}</p>`,
    `<h3>Weave &amp; finish</h3><p>${s.weave}.${zariLine} An unstitched blouse piece is included (5.5 m saree + 0.8 m blouse).</p>`,
    `<h3>Styling</h3><p>Wear it for ${occasionText(s.o)}. ${styling(s)}</p>`,
  ].join("");
  const highlights = [
    s.fab,
    s.weave.split("·")[0].trim(),
    `${s.pat === "Solid" ? "Plain body" : `${s.pat} design`} with ${s.border.toLowerCase()}`,
    !/^no zari$/i.test(s.zari) && s.zari,
    "Unstitched blouse piece included · 5.5 m + 0.8 m",
    care(s.m),
  ].filter(Boolean);
  const typeNames = s.t.filter((t) => !["handloom", "zari-work", "designer", "printed"].includes(t)).map(title);
  const tags = [...new Set([...s.t.map((x) => x.replace(/-/g, " ")), ...s.m.map((x) => x.replace(/-/g, " ")), s.c, s.shade.toLowerCase(), ...s.o.map((x) => x.replace(/-/g, " "))])];
  const seoDesc = `Shop the ${s.shade.toLowerCase()} ${s.fab} saree${typeNames.length ? ` (${typeNames.join(", ")})` : ""} with ${s.border.toLowerCase()}. Blouse piece included. Ready to ship.`.slice(0, 160);
  return {
    sku,
    name: s.n,
    status: "DRAFT",
    kind: "photo",
    badge: "New",
    type: s.t.join("|"),
    material: s.m.join("|"),
    occasion: s.o.join("|"),
    collection: "new-arrivals",
    colour: s.c,
    category: s.t[0],
    family: s.fam === "silk" ? (s.t.includes("banarasi") ? "banarasi" : "silk") : "light",
    shade: s.shade,
    hex: s.hex,
    fabricType: s.fab,
    zari: s.zari,
    weave: s.weave,
    pattern: s.pat,
    border: s.border,
    weaving: s.weaving,
    embellishment: s.emb,
    blouse: "yes",
    ships: "Ready to ship",
    length: "5.5 m + 0.8 m blouse",
    weight: weight(s),
    care: care(s.m),
    price: s.p,
    mrp: s.mrp,
    stock: 3,
    lowStockAt: 1,
    codAvailable: "yes",
    shortDescription: `${s.shade} ${s.fab.toLowerCase().includes("saree") ? s.fab : `${s.fab} saree`} — ${s.look.split(",")[0]}.`.slice(0, 240),
    description,
    highlights: highlights.join("|"),
    tags: tags.join("|"),
    seoTitle: `${s.n} | Varnam Saree`.slice(0, 70),
    seoDesc,
    aiImages: "yes",
    _look: s.look,
  };
});

process.stdout.write(JSON.stringify(rows, null, 1));
