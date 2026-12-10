// node scripts/launch-catalog/build-sarees-mat.mjs > rows.json
// Rows for POST /api/admin/import from the client's Material / Fabric catalogue (sarees-mat.mjs).
// Each row carries `_imageFiles: ["MAT-001.jpg"]` for upload-catalog.mjs --images=<dir>.
import { MAT_SAREES } from "./sarees-mat.mjs";

const FABRIC = {
  "pure-silk": "Pure Silk", cotton: "Cotton", "cotton-silk": "Cotton Silk", "art-silk": "Art Silk", "soft-silk": "Soft Silk",
  chiffon: "Chiffon", georgette: "Georgette", organza: "Organza", linen: "Linen", satin: "Satin", crepe: "Crepe", tissue: "Tissue",
};
const CARE = {
  "pure-silk": "Dry clean only",
  "soft-silk": "Dry clean only",
  "art-silk": "Dry clean recommended; or gentle hand wash in cold water",
  "cotton-silk": "Dry clean recommended; or gentle hand wash in cold water",
  cotton: "Gentle hand wash in cold water; dry in shade. Dry clean the first time",
  linen: "Gentle hand wash in cold water; dry in shade; iron while slightly damp",
  chiffon: "Dry clean only",
  georgette: "Dry clean only",
  organza: "Dry clean only",
  satin: "Dry clean only",
  crepe: "Dry clean only",
  tissue: "Dry clean only",
};
const FEEL = {
  "pure-silk": "Pure silk has a natural lustre and a substantial, rich drape that holds its pleats beautifully.",
  "soft-silk": "Soft silk is lighter and more fluid than traditional silk, so it is comfortable to wear for long functions.",
  "art-silk": "Art silk gives the shine of silk in a lighter, easy-care fabric.",
  "cotton-silk": "Cotton silk blends the comfort of cotton with a gentle silk sheen.",
  cotton: "Pure cotton is soft, breathable and comfortable through the day.",
  linen: "Linen is breathable and gets softer with every wash, with a natural slub texture.",
  chiffon: "Chiffon is sheer, feather-light and flows softly as you move.",
  georgette: "Georgette is light and fluid with a soft, slightly grainy texture that drapes easily.",
  organza: "Organza is sheer and crisp, holding its shape for a structured, airy drape.",
  satin: "Satin has a smooth, glossy face and a fluid fall.",
  crepe: "Crepe has a soft, slightly crinkled texture that drapes fluidly and resists creasing.",
  tissue: "Tissue is woven with metallic zari threads, giving the whole saree a light, shimmering finish.",
};
const OCC = { "party-wear": "parties", "office-wear": "the office", "casual-wear": "casual outings", "daily-wear": "everyday wear", traditional: "temple visits and family functions", festive: "festivals", wedding: "weddings", reception: "receptions", engagement: "engagements" };
const occasionText = (o) => {
  const w = o.map((x) => OCC[x] || x);
  return w.length > 1 ? `${w.slice(0, -1).join(", ")} and ${w.at(-1)}` : w[0];
};
const styling = (s) =>
  s.fam === "silk"
    ? "Pair it with temple or antique gold jewellery and a matching or contrast silk blouse."
    : s.o.some((x) => ["party-wear", "reception", "engagement"].includes(x))
      ? "Style it with statement earrings and a sleek or embellished blouse."
      : "Keep it simple with oxidised or minimal jewellery and a matching blouse.";
const cut = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…`);

const rows = MAT_SAREES.map((s) => {
  const mat = s.m[0];
  const fabric = FABRIC[mat];
  const noZari = /^no zari$/i.test(s.zari);
  const description = [
    `<p>${s.look} ${FEEL[mat]}</p>`,
    `<h3>Details</h3><p>${fabric} saree in ${s.shade.toLowerCase()}. ${noZari ? "" : `${s.zari}. `}${s.border === "No border" ? "No border — a clean, minimal finish." : `${s.border}.`} An unstitched blouse piece is included (5.5 m saree + 0.8 m blouse).</p>`,
    `<h3>Styling</h3><p>Wear it for ${occasionText(s.o)}. ${styling(s)}</p>`,
    `<h3>Care</h3><p>${CARE[mat]}.</p>`,
  ].join("");
  const highlights = [
    `${fabric} · ${s.shade}`,
    s.pat === "Solid" ? `Plain body with ${s.border.toLowerCase()}` : `${s.pat} design with ${s.border.toLowerCase()}`,
    !noZari && s.zari,
    "Unstitched blouse piece included · 5.5 m + 0.8 m",
    CARE[mat],
  ].filter(Boolean);
  const tags = [...new Set([fabric.toLowerCase(), `${fabric.toLowerCase()} saree`, s.shade.toLowerCase(), s.c, ...s.t.map((x) => x.replace(/-/g, " ")), ...s.o.map((x) => x.replace(/-/g, " "))])];
  return {
    sku: `VRM-${s.id}`,
    name: s.n,
    status: "ACTIVE",
    kind: "photo",
    badge: "New",
    type: s.t.join("|") || undefined,
    material: s.m.join("|"),
    occasion: s.o.join("|"),
    collection: "new-arrivals",
    colour: s.c,
    category: mat,
    family: s.fam,
    shade: s.shade,
    hex: s.hex,
    fabricType: fabric,
    zari: s.zari,
    weave: `${fabric}${noZari ? "" : ` · ${s.zari.toLowerCase()}`}`,
    pattern: s.pat,
    border: s.border,
    weaving: s.weaving,
    embellishment: s.emb,
    blouse: "yes",
    length: "5.5 m + 0.8 m blouse",
    care: CARE[mat],
    price: s.p,
    mrp: s.mrp,
    stock: 5,
    lowStockAt: 1,
    codAvailable: "yes",
    shortDescription: cut(s.look, 200),
    description,
    highlights: highlights.join("|"),
    tags: tags.join("|"),
    seoTitle: cut(s.n, 65),
    seoDesc: cut(`Shop the ${s.n.replace(/ Saree$/, "").toLowerCase()} saree — ${s.look.charAt(0).toLowerCase()}${s.look.slice(1)}`, 160),
    aiImages: "yes",
    _imageFiles: [`${s.id}.jpg`],
  };
});

process.stdout.write(JSON.stringify(rows, null, 1));
