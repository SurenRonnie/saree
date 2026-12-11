// node scripts/launch-catalog/build-sarees-mat.mjs > rows.json
// Rows for POST /api/admin/import from the client's Material / Fabric catalogue (sarees-mat.mjs).
// Each row carries `_imageFiles: ["MAT-001.jpg"]` for upload-catalog.mjs --images=<dir>.
// SET=2 builds the batches 13–31 list (sarees-mat2.mjs) instead.
import { MAT_SAREES } from "./sarees-mat.mjs";
import { MAT2_SAREES } from "./sarees-mat2.mjs";

const LIST = process.env.SET === "2" ? MAT2_SAREES : MAT_SAREES;

const FABRIC = {
  "pure-silk": "Pure Silk", cotton: "Cotton", "cotton-silk": "Cotton Silk", "art-silk": "Art Silk", "soft-silk": "Soft Silk",
  chiffon: "Chiffon", georgette: "Georgette", organza: "Organza", linen: "Linen", satin: "Satin", crepe: "Crepe", tissue: "Tissue",
  velvet: "Velvet", net: "Net", rayon: "Rayon", "modal-silk": "Modal Silk", "tussar-silk": "Tussar Silk", "raw-silk": "Raw Silk",
  "mulberry-silk": "Mulberry Silk", "muga-silk": "Muga Silk", "chanderi-silk": "Chanderi Silk", khadi: "Khadi", muslin: "Muslin",
  polyester: "Polyester", viscose: "Viscose",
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
  velvet: "Dry clean only; store folded in a muslin cloth, away from damp",
  net: "Dry clean only",
  rayon: "Gentle hand wash in cold water; dry in shade",
  "modal-silk": "Dry clean recommended; or gentle hand wash in cold water",
  "tussar-silk": "Dry clean only",
  "raw-silk": "Dry clean only",
  "mulberry-silk": "Dry clean only",
  "muga-silk": "Dry clean only",
  "chanderi-silk": "Dry clean only",
  khadi: "Gentle hand wash in cold water; dry in shade. Dry clean the first time",
  muslin: "Gentle hand wash in cold water or dry clean",
  polyester: "Machine wash gentle or hand wash in cold water",
  viscose: "Gentle hand wash in cold water; dry in shade",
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
  velvet: "Velvet has a soft, plush pile with a deep, rich glow — a winter and evening favourite.",
  net: "Net is sheer and feather-light, letting the embroidery stand out beautifully.",
  rayon: "Rayon is soft, breathable and drapes easily — comfortable for long days.",
  "modal-silk": "Modal silk is soft and fluid with a gentle sheen, light enough to wear all day.",
  "tussar-silk": "Tussar silk has a natural golden sheen and a textured, slubbed handfeel.",
  "raw-silk": "Raw silk has a slightly textured surface and a crisp body that holds its pleats well.",
  "mulberry-silk": "Pure mulberry silk is smooth and lustrous with a rich, substantial drape.",
  "muga-silk": "Muga silk from Assam is known for its natural golden lustre, which grows richer with age.",
  "chanderi-silk": "Chanderi silk is sheer and light with a delicate sheen — graceful and airy to wear.",
  khadi: "Handspun khadi is breathable and textured, cool in summer and warm in winter.",
  muslin: "Muslin is fine, soft and breathable with a light, airy drape.",
  polyester: "Polyester is light, wrinkle-resistant and easy to care for — ready to wear every day.",
  viscose: "Viscose is soft and fluid with a gentle sheen and an easy drape.",
};
const TYPE_FEEL = {
  kanjivaram: "Kanjivaram silk from Tamil Nadu is woven from heavy mulberry silk with broad zari borders — rich, lustrous and made to last generations.",
  banarasi: "Banarasi silk from Varanasi is known for its intricate woven zari brocade and its rich, regal drape.",
  "mysore-silk": "Mysore silk is soft, smooth and light with a natural sheen, finished with a pure zari border.",
  pochampally: "Pochampally ikat is handwoven in Telangana; the yarns are tie-dyed before weaving to create its signature geometric patterns.",
  patola: "Patola is a handwoven ikat silk from Gujarat, where the warp and weft are dyed before weaving so the pattern appears on both sides.",
  paithani: "Paithani silk from Maharashtra is handwoven with gold zari borders and a pallu of colourful woven peacocks and florals.",
};
const OCC = { bridal: "bridal functions", "party-wear": "parties", "office-wear": "the office", "casual-wear": "casual outings", "daily-wear": "everyday wear", traditional: "temple visits and family functions", festive: "festivals", wedding: "weddings", reception: "receptions", engagement: "engagements" };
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

const rows = LIST.map((s) => {
  const mat = s.m[0];
  const fabric = s.fabric ? s.fabric.charAt(0).toUpperCase() + s.fabric.slice(1) : FABRIC[mat];
  const feel = (s.cat && TYPE_FEEL[s.cat]) || FEEL[mat];
  const noZari = /^no zari$/i.test(s.zari);
  const description = [
    `<p>${s.look} ${feel}</p>`,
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
    category: s.cat || mat,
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
    seoDesc: cut(`Shop the ${/\bsaree\b/i.test(s.n.replace(/ Saree$/, "")) ? s.n.toLowerCase() : `${s.n.replace(/ Saree$/, "").toLowerCase()} saree`} — ${s.look.charAt(0).toLowerCase()}${s.look.slice(1)}`, 160),
    aiImages: "yes",
    _imageFiles: [`${s.id}.jpg`],
  };
});

process.stdout.write(JSON.stringify(rows, null, 1));
