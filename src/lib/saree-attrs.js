// Fixed option lists for saree attributes that are not storefront categories.
// Shared by the admin product editor, CSV import, AI normalisation and storefront filters.
// (Category-type attributes — type, material, occasion, colour, collection — live in the Category table.)

export const SAREE_ATTRS = {
  pattern: ["Solid", "Butta", "Floral", "Jaal", "Geometric", "Checks", "Stripes", "Paisley", "Temple", "Ikat", "Abstract", "Printed"],
  border: ["Zari border", "Contrast border", "Temple border", "Embroidered border", "Scallop border", "Lace border", "Thin border", "No border"],
  weaving: ["Handloom", "Powerloom", "Hand-embroidered", "Printed", "Hand block printed", "Hand painted"],
  embellishment: ["Pure zari", "Tested zari", "Silver zari", "Embroidery", "Sequins", "Stone work", "Mirror work", "Thread work", "None"],
  ships: ["Ready to ship", "Ships in 3 days", "Ships in 7 days", "Made to order"],
};

export const BADGES = ["New", "Bestseller", "Trending", "Sale", "Heirloom", "Handloom", "Limited"];

export const KINDS = [
  { value: "photo", label: "Photograph (model / flat-lay)" },
  { value: "hanger", label: "Studio cut-out on hanger (transparent PNG/WebP)" },
];

export const FAMILIES = [
  { value: "silk", label: "Heavy silk (Kanjivaram, bridal)" },
  { value: "banarasi", label: "Banarasi" },
  { value: "light", label: "Light (georgette, organza, cotton)" },
];

/** 3D Saree Studio base fabrics (real woven swatches, re-dyed with `tint`). */
export const FABRIC_BASES = {
  red: { label: "Ruby silk", body: "/textures/ruby.jpg", border: "/textures/border-paisley.jpg", sheen: 1, roughness: 0.42, tile: 0.34 },
  maroon: { label: "Maroon silk", body: "/textures/maroon.jpg", border: "/textures/border-temple.jpg", ground: "#4a0f1f", sheen: 1, roughness: 0.5, tile: 0.34 },
  green: { label: "Emerald silk", body: "/textures/emerald.jpg", border: "/textures/border-vine.jpg", sheen: 1, roughness: 0.45, tile: 0.5 },
  blue: { label: "Navy silk", body: "/textures/navy.jpg", border: "/textures/border-vine.jpg", ground: "#1b2350", sheen: 1, roughness: 0.48, tile: 0.5 },
  yellow: { label: "Mustard silk", body: "/textures/mustard.jpg", border: "/textures/border-peacock.jpg", sheen: 1, roughness: 0.4, tile: 0.6 },
  ivory: { label: "Ivory tissue", body: "/textures/ivory.jpg", border: "/textures/border-vine.jpg", ground: "#efe4cc", sheen: 1, roughness: 0.5, tile: 0.34 },
  peach: { label: "Peach cotton", body: "/textures/peach.jpg", border: "/textures/border-temple.jpg", ground: "#f0ac8c", sheen: 0.25, roughness: 0.85, tile: 0.7 },
  pink: { label: "Blush organza", body: "/textures/blush.jpg", border: "/textures/border-paisley.jpg", ground: "#f0b9bd", sheen: 0.8, roughness: 0.55, tile: 0.5 },
};

/** Stored fabric ({ base, tint?, zari?, sheen?, roughness?, tile?, sheer? }) → full 3D material recipe. */
export function resolveFabric(f, colourFallback) {
  const raw = f && typeof f === "object" ? f : {};
  const base = FABRIC_BASES[raw.base] ? raw.base : FABRIC_BASES[colourFallback] ? colourFallback : "maroon";
  // eslint-disable-next-line no-unused-vars
  const { label, ...b } = FABRIC_BASES[base];
  const out = { zari: "gold", ground: null, ...b, base };
  for (const k of ["tint", "zari", "sheen", "roughness", "tile", "sheer"]) if (raw[k] !== undefined && raw[k] !== null && raw[k] !== "") out[k] = raw[k];
  return out;
}

/** Best 3D base for a colour-family slug (used when a new product has no fabric chosen). */
export const baseForColour = (colour) =>
  ({ red: "red", maroon: "maroon", pink: "pink", orange: "peach", yellow: "yellow", gold: "ivory", green: "green", blue: "blue", purple: "pink", black: "blue", white: "ivory", beige: "ivory", multicolour: "red" })[colour] || "maroon";

/** Category groups, in storefront order. */
export const GROUP_META = [
  { key: "type", label: "Saree Type", plural: "Saree types", multi: true },
  { key: "material", label: "Fabric", plural: "Fabrics", multi: true },
  { key: "occasion", label: "Occasion", plural: "Occasions", multi: true },
  { key: "colour", label: "Colour", plural: "Colours", multi: false },
  { key: "collection", label: "Collection", plural: "Collections", multi: true },
];

export const DEFAULT_PRICE_BANDS = [
  { slug: "under-2999", label: "Under ₹2,999", short: "Under ₹2,999", min: 0, max: 2999, tone: ["#1f7a4d", "#0f4a2d"] },
  { slug: "3000-to-4999", label: "₹3,000 – ₹4,999", short: "₹3k – ₹5k", min: 3000, max: 4999, tone: ["#2b5aa8", "#16326a"] },
  { slug: "5000-to-9999", label: "₹5,000 – ₹9,999", short: "₹5k – ₹10k", min: 5000, max: 9999, tone: ["#c56a12", "#8a4106"] },
  { slug: "10000-to-19999", label: "₹10,000 – ₹19,999", short: "₹10k – ₹20k", min: 10000, max: 19999, tone: ["#8d1d4a", "#540d2a"] },
  { slug: "luxury-20000-plus", label: "₹20,000 & above", short: "₹20k +", min: 20000, max: null, tone: ["#4a2a10", "#1f1206"] },
];
