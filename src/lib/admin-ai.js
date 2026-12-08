import "server-only";
import { chat, chatJson, visionJson, TEXT_MODEL, VISION_MODEL } from "./ai";
import { toVisionDataUrl } from "./storage";
import { slugify } from "./utils";
import { SAREE_ATTRS } from "./saree-attrs";

export { TEXT_MODEL, VISION_MODEL };

/* ════════════════════ Normalisation ════════════════════ */

const SYNONYMS = {
  pattern: {
    plain: "Solid", solid: "Solid", "self design": "Solid",
    butta: "Butta", buta: "Butta", buti: "Butta", butti: "Butta", booti: "Butta", motif: "Butta", "small motifs": "Butta",
    floral: "Floral", flower: "Floral", lotus: "Floral", rose: "Floral",
    jaal: "Jaal", jal: "Jaal", mesh: "Jaal", "all over": "Jaal", allover: "Jaal", brocade: "Jaal",
    geometric: "Geometric", diamond: "Geometric", chevron: "Geometric",
    check: "Checks", checks: "Checks", checked: "Checks", kattam: "Checks",
    stripe: "Stripes", stripes: "Stripes", striped: "Stripes", vertical: "Stripes",
    paisley: "Paisley", mango: "Paisley", kairi: "Paisley",
    temple: "Temple", gopuram: "Temple",
    ikat: "Ikat", ikkat: "Ikat", patola: "Ikat",
    abstract: "Abstract", printed: "Printed", print: "Printed", digital: "Printed", bandhani: "Printed",
  },
  border: {
    zari: "Zari border", gold: "Zari border", "gold border": "Zari border", "silver border": "Zari border",
    contrast: "Contrast border", "self border": "Contrast border", "korvai": "Contrast border", "ganga jamuna": "Contrast border",
    temple: "Temple border", gopuram: "Temple border",
    embroider: "Embroidered border", "cut work": "Embroidered border", cutwork: "Embroidered border",
    scallop: "Scallop border", scalloped: "Scallop border",
    lace: "Lace border", gota: "Lace border",
    thin: "Thin border", narrow: "Thin border", piping: "Thin border",
    "no border": "No border", borderless: "No border", none: "No border",
  },
  weaving: {
    handloom: "Handloom", "hand woven": "Handloom", handwoven: "Handloom", "hand-woven": "Handloom", "pit loom": "Handloom",
    powerloom: "Powerloom", "power loom": "Powerloom", machine: "Powerloom", jacquard: "Powerloom",
    embroidered: "Hand-embroidered", embroidery: "Hand-embroidered", "hand embroidered": "Hand-embroidered",
    "block print": "Hand block printed", "block printed": "Hand block printed", ajrakh: "Hand block printed",
    "hand painted": "Hand painted", "hand-painted": "Hand painted", kalamkari: "Hand painted",
    printed: "Printed", print: "Printed", digital: "Printed",
  },
  embellishment: {
    "pure zari": "Pure zari", "real zari": "Pure zari",
    "tested zari": "Tested zari", zari: "Tested zari", gold: "Tested zari", "gold thread": "Tested zari",
    "silver zari": "Silver zari", silver: "Silver zari",
    embroidery: "Embroidery", embroidered: "Embroidery", aari: "Embroidery", chikankari: "Embroidery",
    sequin: "Sequins", sequins: "Sequins", sequence: "Sequins", sitara: "Sequins",
    stone: "Stone work", stones: "Stone work", kundan: "Stone work", crystal: "Stone work", swarovski: "Stone work",
    mirror: "Mirror work", "mirror work": "Mirror work",
    thread: "Thread work", resham: "Thread work",
    none: "None", plain: "None",
  },
  ships: { ready: "Ready to ship", "in stock": "Ready to ship", "3 days": "Ships in 3 days", "7 days": "Ships in 7 days", week: "Ships in 7 days", order: "Made to order", custom: "Made to order" },
};

/** Map any free-text value onto the nearest allowed SAREE_ATTRS option (or null). */
export function normalizeAttr(key, value) {
  const allowed = SAREE_ATTRS[key];
  if (!allowed || value === null || value === undefined) return null;
  if (Array.isArray(value)) value = value[0];
  const raw = String(value).trim();
  if (!raw || /^(null|unknown|n\/?a|-)$/i.test(raw)) return null;
  const v = raw.toLowerCase();
  const exact = allowed.find((a) => a.toLowerCase() === v);
  if (exact) return exact;
  const syn = SYNONYMS[key] || {};
  // longest synonym key that appears in the value wins (so "silver zari" beats "zari")
  const hit = Object.keys(syn)
    .sort((a, b) => b.length - a.length)
    .find((k) => v.includes(k));
  if (hit) return syn[hit];
  const contains = allowed.find((a) => v.includes(a.toLowerCase()) || a.toLowerCase().includes(v));
  if (contains) return contains;
  const toks = new Set(v.split(/[^a-z0-9]+/).filter((t) => t.length > 2));
  let best = null;
  let bestScore = 0;
  for (const a of allowed) {
    const score = a.toLowerCase().split(/[^a-z0-9]+/).filter((t) => toks.has(t)).length;
    if (score > bestScore) {
      best = a;
      bestScore = score;
    }
  }
  return best;
}

export const COLOUR_SLUGS = ["red", "maroon", "pink", "orange", "yellow", "gold", "green", "blue", "purple", "black", "white", "beige", "multicolour"];
const COLOUR_SYN = {
  red: "red", ruby: "red", crimson: "red", scarlet: "red", sindoor: "red", vermilion: "red", coral: "red",
  maroon: "maroon", wine: "maroon", burgundy: "maroon", oxblood: "maroon", "dark red": "maroon",
  pink: "pink", rani: "pink", magenta: "pink", blush: "pink", rose: "pink", peach: "pink", onion: "pink", fuchsia: "pink",
  orange: "orange", saffron: "orange", rust: "orange", tangerine: "orange", marigold: "orange",
  yellow: "yellow", mustard: "yellow", haldi: "yellow", lemon: "yellow",
  gold: "gold", golden: "gold", tissue: "gold", champagne: "gold", copper: "gold",
  green: "green", emerald: "green", parrot: "green", bottle: "green", olive: "green", mint: "green", teal: "green", pista: "green",
  blue: "blue", navy: "blue", royal: "blue", peacock: "blue", turquoise: "blue", "sky blue": "blue", indigo: "blue",
  purple: "purple", violet: "purple", lavender: "purple", jamuni: "purple", plum: "purple", mauve: "purple",
  black: "black", charcoal: "black",
  white: "white", ivory: "white", "off white": "white", cream: "white", pearl: "white",
  beige: "beige", sand: "beige", fawn: "beige", nude: "beige", tan: "beige", grey: "beige", gray: "beige", silver: "beige",
  multi: "multicolour", multicolour: "multicolour", multicolor: "multicolour", rainbow: "multicolour",
};

/** Map a colour description onto a colour-family Category slug (or null). */
export function normalizeColour(value, allowed = COLOUR_SLUGS) {
  if (!value) return null;
  const v = String(value).toLowerCase().trim();
  if (allowed.includes(v)) return v;
  const hit = Object.keys(COLOUR_SYN)
    .sort((a, b) => b.length - a.length)
    .find((k) => v.includes(k));
  const slug = hit ? COLOUR_SYN[hit] : null;
  return slug && allowed.includes(slug) ? slug : null;
}

const HEX = /^#[0-9a-f]{6}$/i;
export const cleanHex = (h) => {
  const s = String(h || "").trim();
  if (HEX.test(s)) return s.toLowerCase();
  if (/^[0-9a-f]{6}$/i.test(s)) return `#${s.toLowerCase()}`;
  if (/^#[0-9a-f]{3}$/i.test(s)) return `#${[...s.slice(1)].map((c) => c + c).join("")}`.toLowerCase();
  return null;
};

/** Keep only slugs that exist in the live categories of that group. */
export function pickSlugs(values, allowedSlugs, max = 6) {
  const allowed = new Set(allowedSlugs);
  const arr = Array.isArray(values) ? values : String(values || "").split(/[,|]/);
  return [...new Set(arr.map((x) => slugify(String(x || ""))).filter((s) => allowed.has(s)))].slice(0, max);
}

const clip = (s, n) => {
  if (!s) return "";
  s = String(s).replace(/\s+/g, " ").trim();
  if (s.length <= n) return s;
  const cut = s.slice(0, n - 1);
  return cut.slice(0, Math.max(cut.lastIndexOf(" "), n - 15)).replace(/[,;:\-–\s]+$/, "") + "…";
};
const clipHard = (s, n) => {
  s = String(s || "").replace(/\s+/g, " ").trim();
  if (s.length <= n) return s;
  const cut = s.slice(0, n);
  const sp = cut.lastIndexOf(" ");
  return (sp > n * 0.6 ? cut.slice(0, sp) : cut).replace(/[,;:\-–|\s]+$/, "");
};

/**
 * Last-line safety net: strip certification / purity claims the model may still invent.
 * `facts` (plain text of the real catalogue data) whitelists claims that are actually true for the product.
 */
const CLAIM_PATTERNS = [
  { re: /\b(?:with\s+|comes\s+with\s+|carries\s+|bears\s+)?(?:an?\s+|the\s+)?(?:genuine\s+|official\s+)?silk\s*mark(?:\s+(?:certified|certification|tag|label|seal))?\b/gi, key: /silk\s*mark/i },
  { re: /\b(?:with\s+|carries\s+)?(?:an?\s+|the\s+)?(?:gi|geographical\s+indication)(?:[\s-]+(?:tag|tagged|certified|certification|registered))\b/gi, key: /\bgi\b|geographical/i },
  { re: /\b(?:handloom\s+mark|india\s+handloom\s+brand)(?:\s+certified)?\b/gi, key: /handloom\s+mark|handloom\s+brand/i },
  { re: /\b(?:100\s*%\s*)?pure\s+(?:gold\s+)?zari\b/gi, key: /pure\s+zari|pure\s+gold/i },
  { re: /\breal\s+(?:gold|silver)(?:\s+zari)?\b/gi, key: /real\s+(?:gold|silver)|pure\s+zari/i },
  { re: /\b100\s*%\s*(?:pure|genuine|original|authentic|real)(?:\s+silk)?\b/gi, key: /100\s*%/ },
  { re: /\b(?:guaranteed|certified)\s+(?:pure|genuine|original|authentic)\b/gi, key: null },
  { re: /\b(?:genuine|authentic|original)\s+(?=(?:kanjivaram|kanchipuram|banarasi|paithani|patola|silk|saree|weave|handloom)\b)/gi, key: null },
];
export function scrubClaims(text, facts = "") {
  if (!text) return text;
  let s = String(text);
  for (const { re, key } of CLAIM_PATTERNS) {
    if (key && key.test(facts)) continue;
    s = s.replace(re, "");
  }
  return s
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/([,;:])\1+/g, "$1")
    .replace(/(<(?:p|li|strong)>)\s+/gi, "$1")
    .replace(/\s+(<\/(?:p|li|strong)>)/gi, "$1")
    .replace(/<(p|li|strong)>\s*<\/\1>/gi, "")
    .replace(/^[\s,;:–-]+/, "")
    .trim();
}
const scrubList = (arr, facts) => (Array.isArray(arr) ? arr.map((x) => scrubClaims(x, facts)).filter(Boolean) : arr);
function scrubAll(v, facts) {
  if (typeof v === "string") return scrubClaims(v, facts);
  if (Array.isArray(v)) return v.map((x) => scrubAll(x, facts));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, scrubAll(x, facts)]));
  return v;
}

/** Allow only p / ul / li / strong (+ extras such as h3 for translations). Strips every attribute. */
export function sanitizeHtml(html, extra = []) {
  if (!html) return "";
  const allow = new Set(["p", "ul", "li", "strong", ...extra]);
  let s = String(html)
    .replace(/```(?:html)?/gi, "")
    .replace(/<(script|style|iframe|object|embed)[\s\S]*?<\/\1>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<\s*b\s*>/gi, "<strong>")
    .replace(/<\s*\/\s*b\s*>/gi, "</strong>")
    .replace(/<\s*\/?\s*([a-z0-9]+)[^>]*>/gi, (m, tag) => {
      tag = tag.toLowerCase();
      if (!allow.has(tag)) return "";
      return m.trim().startsWith("</") ? `</${tag}>` : `<${tag}>`;
    });
  s = s.trim();
  if (s && !/^<(p|ul|h3)>/i.test(s)) s = `<p>${s}</p>`;
  return s;
}

const cleanTags = (arr, max = 15) =>
  [...new Set((Array.isArray(arr) ? arr : String(arr || "").split(","))
    .map((t) => String(t).toLowerCase().replace(/^#/, "").replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, " ").trim())
    .filter((t) => t.length > 1 && t.length <= 40))].slice(0, max);

const cleanList = (arr, max, len = 140) =>
  (Array.isArray(arr) ? arr : [])
    .map((x) => String(typeof x === "object" && x ? x.text || x.title || Object.values(x)[0] : x).replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .map((x) => x.slice(0, len))
    .slice(0, max);

/* ════════════════════ Prompts ════════════════════ */

const ATTR_HELP = Object.entries(SAREE_ATTRS)
  .filter(([k]) => k !== "ships")
  .map(([k, v]) => `- ${k}: one of ${JSON.stringify(v)} or null`)
  .join("\n");

const COPY_SYSTEM = `You are the senior copywriter for "Varnam", a saree house in Surat, Gujarat that sells online across India with Cash on Delivery.
Voice: warm, graceful and premium, never gaudy; Indian English; written for Indian women buying for weddings, festivals, pujas, receptions, office and gifting. You may mention draping, the pallu, the border, the blouse piece and how the fabric falls. Prices in ₹ only when asked.
Hard rules:
- Use ONLY the facts given. NEVER claim Silk Mark certification, a GI tag, the Handloom Mark, "pure zari", "real gold/silver zari", "100% pure silk" or any certification/purity unless those exact facts are in the input.
- Never invent weaver names, villages, thread counts, weights or number of days on the loom.
- Never call a powerloom or printed saree "handloom" or "handwoven".
- No emojis. No ALL CAPS. No markdown.
- Output ONLY valid JSON, nothing else.`;

/**
 * Step 1 — vision model reads the photo.
 * @param {string} imageDataUrl
 * @param {{ type: string[], material: string[], occasion: string[], colour: string[] }} slugs live category slugs
 */
export async function identifySaree(imageDataUrl, slugs, hint = "") {
  const prompt = `You are an expert Indian textile cataloguer working for a saree store. Study this product photo carefully: body colour, border, pallu, motifs, zari (metallic thread), weave texture, sheen and drape.
${hint ? `Seller hint: ${hint}\n` : ""}Return ONLY minified JSON with exactly these keys:
{"colourFamily":one of ${JSON.stringify(slugs.colour.length ? slugs.colour : COLOUR_SLUGS)},"color":"evocative shade name, 1-3 words, e.g. 'Rani Pink','Bottle Green'","hex":"#rrggbb of the body colour","pattern":..,"border":..,"weaving":..,"embellishment":..,"fabricType":"likely fabric in plain words, e.g. 'Kanjivaram silk','Georgette','Organza','Cotton'","type":[slugs],"material":[slugs],"occasion":[slugs],"kind":"hanger" if the saree is a cut-out on a plain/transparent background or hanging on a hanger, else "photo","zariColour":"gold"|"silver"|null,"style":"2-5 words","visibleText":string[],"confidence":number 0-1}
Allowed values (choose the closest; null if you cannot tell):
${ATTR_HELP}
- type: 0-3 of ${JSON.stringify(slugs.type)}
- material: 1-2 of ${JSON.stringify(slugs.material)}
- occasion: 1-3 of ${JSON.stringify(slugs.occasion)}
Guidance:
- Only pick a regional weave (e.g. kanjivaram, banarasi, paithani, patola) when its signature is clearly visible (korvai contrast border and temple motifs; kadhwa butis and jaal; peacock/lotus tapestry pallu; double-ikat geometry). Otherwise leave it out.
- Heavy gold zari on silk suggests wedding / bridal / festive; light fabrics with prints suggest daily, office or party wear.
- Do not claim the zari is pure or real; just describe the colour.`;
  return visionJson({ task: "product-vision", imageUrl: imageDataUrl, prompt, maxTokens: 900 });
}

/** Normalise the raw vision answer onto our schema fields. */
export function normalizeVision(raw = {}, slugs = {}) {
  const out = {
    colour: normalizeColour(raw.colourFamily || raw.colour || raw.color, slugs.colour?.length ? slugs.colour : COLOUR_SLUGS),
    color: raw.color ? clipHard(String(raw.color).replace(/[^\p{L}\s'-]/gu, ""), 40) : null,
    hex: cleanHex(raw.hex),
    fabricType: raw.fabricType ? clipHard(String(raw.fabricType), 60) : null,
    type: pickSlugs(raw.type, slugs.type || [], 3),
    material: pickSlugs(raw.material, slugs.material || [], 2),
    occasion: pickSlugs(raw.occasion, slugs.occasion || [], 3),
    kind: raw.kind === "hanger" ? "hanger" : "photo",
    zariColour: raw.zariColour === "silver" ? "silver" : raw.zariColour === "gold" ? "gold" : null,
    visibleText: cleanList(raw.visibleText, 12, 60),
    style: raw.style ? String(raw.style).slice(0, 60) : null,
    confidence: Math.max(0, Math.min(1, Number(raw.confidence) || 0.5)),
  };
  for (const k of ["pattern", "border", "weaving", "embellishment"]) out[k] = normalizeAttr(k, raw[k]);
  return out;
}

const labelled = (slugs, names) => slugs.map((s) => names?.[s] || s);

/** Step 2 — text model writes copy & SEO from the identified attributes. */
export async function writeProductCopy({ attrs, names = {}, imageCount = 1, extra = "" }) {
  const facts = JSON.stringify({
    colour: attrs.color || names[attrs.colour] || attrs.colour,
    fabric: attrs.fabricType,
    sareeType: labelled(attrs.type || [], names),
    material: labelled(attrs.material || [], names),
    occasion: labelled(attrs.occasion || [], names),
    pattern: attrs.pattern,
    border: attrs.border,
    weaving: attrs.weaving,
    embellishment: attrs.embellishment,
    zariColour: attrs.zariColour,
    style: attrs.style,
  });
  const user = `Write the full product listing for this saree.
FACTS (from catalogue/vision; null = unknown, do not invent): ${facts}
${extra ? `Extra notes from the store owner: ${extra}\n` : ""}
Return JSON with exactly these keys:
{
 "name": "evocative product name, 3-6 words: a poetic Indian name + shade/weave, e.g. 'Maragatham Kanjivaram Silk' or 'Gulabi Organza Scallop'. No 'Saree' at the end unless needed.",
 "shortDescription": "one sentence, max 155 chars",
 "description": "HTML using ONLY <p>, <ul>, <li>, <strong>. 110-200 words. 2 short paragraphs (the look, how it drapes, where to wear it) + a <ul> of 4-6 detail bullets (fabric, border, pallu, blouse piece, care). Mention Cash on Delivery across India.",
 "highlights": ["4-6 short benefit-led bullet strings, max 70 chars each"],
 "tags": ["8-15 lowercase search keywords Indian shoppers type, e.g. 'red silk saree', 'wedding saree for bride', 'kanjivaram saree online'"],
 "seoTitle": "max 60 chars, primary keyword first",
 "seoDesc": "max 155 chars, includes a call to action like 'Shop with Cash on Delivery'",
 "altTexts": [${Array.from({ length: Math.max(1, Math.min(imageCount, 8)) }, (_, i) => `"alt text for photo ${i + 1}, max 120 chars"`).join(",")}],
 "priceBand": {"min": number, "max": number, "note": "short reason"} typical Indian retail price range in INR for this weave and fabric, or null if unsure
}`;
  return chatJson({ task: "product-copy", system: COPY_SYSTEM, messages: [{ role: "user", content: user }], maxTokens: 1600, temperature: 0.45 });
}

/** Clean & clamp the text-model answer. */
export function normalizeCopy(raw = {}, { attrs = {}, facts = "" } = {}) {
  raw = scrubAll(raw, facts);
  const fallbackName = [attrs.color, attrs.fabricType, "Saree"].filter(Boolean).join(" ");
  const name = clipHard(raw.name || fallbackName || "New Saree", 110);
  let priceBand = null;
  if (raw.priceBand && typeof raw.priceBand === "object") {
    const min = Math.round(Number(raw.priceBand.min));
    const max = Math.round(Number(raw.priceBand.max));
    if (min > 0 && max >= min && max < 5e7) priceBand = { min, max, note: String(raw.priceBand.note || "").slice(0, 140) };
  }
  return {
    name,
    slug: slugify(name),
    shortDescription: clip(raw.shortDescription, 160),
    description: sanitizeHtml(raw.description),
    highlights: cleanList(raw.highlights, 6, 90),
    tags: cleanTags(raw.tags, 15),
    seoTitle: clipHard(raw.seoTitle || name, 60),
    seoDesc: clip(raw.seoDesc || raw.shortDescription, 155),
    altTexts: cleanList(raw.altTexts, 8, 125),
    priceBand,
  };
}

/** Split live categories into slug lists per group + a slug→name map. */
export function categoryLookups(categories = []) {
  const slugs = { type: [], material: [], occasion: [], colour: [], collection: [] };
  const names = {};
  for (const c of categories) {
    if (slugs[c.group]) slugs[c.group].push(c.slug);
    names[c.slug] = c.name;
  }
  return { slugs, names };
}

/**
 * Full photo → product draft pipeline. Nothing is saved; the admin reviews the fields first.
 * @param {Buffer} buffer image bytes
 * @param {{categories?: {slug,name,group}[], imageCount?: number, hint?: string}} opts
 */
export async function productFromImage(buffer, { categories = [], imageCount = 1, hint = "" } = {}) {
  const { slugs, names } = categoryLookups(categories);
  const dataUrl = await toVisionDataUrl(buffer, 768);
  const rawVision = await identifySaree(dataUrl, slugs, hint);
  const attrs = normalizeVision(rawVision, slugs);
  const rawCopy = await writeProductCopy({ attrs, names, imageCount, extra: hint });
  const copy = normalizeCopy(rawCopy, { attrs, facts: hint });

  const { visibleText, style, confidence, zariColour, ...specFields } = attrs;
  const category = specFields.type[0] || specFields.occasion[0] || null;
  return {
    fields: {
      ...specFields,
      category,
      fabric: zariColour === "silver" ? { zari: "silver" } : null,
      ...copy,
      aiGenerated: true,
    },
    meta: { visibleText, style, confidence, models: { vision: VISION_MODEL, text: TEXT_MODEL } },
  };
}

/* ════════════════════ Per-field helpers ════════════════════ */

const plain = (html) =>
  String(html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Plain-text facts about a product (also used to whitelist claims that are actually true). */
export const productFacts = (p, names = {}) =>
  JSON.stringify({
    name: p.name,
    shade: p.color || null,
    colourFamily: names[p.colour] || p.colour || null,
    fabric: p.fabricType || null,
    sareeType: labelled(p.type || [], names),
    material: labelled(p.material || [], names),
    occasion: labelled(p.occasion || [], names),
    pattern: p.pattern || null,
    border: p.border || null,
    weaving: p.weaving || null,
    embellishment: p.embellishment || null,
    zari: p.zari || null,
    weave: p.weave || null,
    blousePiece: p.blouse === false ? "not included" : "included",
    length: p.length || null,
    weight: p.weight || null,
    care: p.care || null,
    price: p.price ? `₹${p.price}` : null,
    shortDescription: p.shortDescription || null,
    description: p.description ? plain(p.description).slice(0, 1200) : null,
  });

export async function aiSeo(p, names) {
  const facts = productFacts(p, names);
  const r = await chatJson({
    task: "seo",
    system: COPY_SYSTEM,
    maxTokens: 400,
    messages: [{ role: "user", content: `Write Google SEO metadata for this saree's product page. FACTS: ${facts}\nReturn JSON {"seoTitle":"<=60 chars, primary keyword first (e.g. 'Red Kanjivaram Silk Saree')","seoDesc":"<=155 chars, benefit + 'Cash on Delivery' style CTA","shortDescription":"<=155 chars one-liner"}` }],
  });
  return { seoTitle: clipHard(scrubClaims(r.seoTitle, facts), 60), seoDesc: clip(scrubClaims(r.seoDesc, facts), 155), shortDescription: clip(scrubClaims(r.shortDescription, facts), 160) };
}

export async function aiTags(p, names) {
  const facts = productFacts(p, names);
  const r = await chatJson({
    task: "tags",
    system: COPY_SYSTEM,
    maxTokens: 300,
    messages: [{ role: "user", content: `Generate 8-15 lowercase search tags Indian shoppers would type to find this saree (mix of colour, fabric, weave, occasion, gifting, e.g. 'maroon silk saree', 'saree for wedding guest', 'banarasi saree online'). FACTS: ${facts}\nReturn JSON {"tags":[...]}` }],
  });
  return { tags: cleanTags(scrubList(r.tags, facts), 15) };
}

export async function aiRewriteDescription(p, tone = "premium", names) {
  const facts = productFacts(p, names);
  const r = await chatJson({
    task: "rewrite-description",
    system: COPY_SYSTEM,
    maxTokens: 1000,
    messages: [{ role: "user", content: `Rewrite the product description in a ${tone} tone. FACTS: ${facts}\nReturn JSON {"description":"HTML using ONLY <p>,<ul>,<li>,<strong>; 110-200 words; 2 short paragraphs + a 4-6 item detail <ul>","highlights":["4-6 benefit bullets <=70 chars"]}` }],
  });
  return { description: sanitizeHtml(scrubClaims(r.description, facts)), highlights: cleanList(scrubList(r.highlights, facts), 6, 90) };
}

export async function aiHighlights(p, names) {
  const facts = productFacts(p, names);
  const r = await chatJson({
    task: "highlights",
    system: COPY_SYSTEM,
    maxTokens: 400,
    messages: [{ role: "user", content: `Write 4-6 short benefit-led highlights (<=70 chars each) for this saree. FACTS: ${facts}\nReturn JSON {"highlights":[...]}` }],
  });
  return { highlights: cleanList(scrubList(r.highlights, facts), 6, 90) };
}

export async function aiAltText(buffer, p) {
  const dataUrl = await toVisionDataUrl(buffer, 640);
  const r = await visionJson({
    task: "alt-text",
    imageUrl: dataUrl,
    maxTokens: 200,
    prompt: `Write one concise, descriptive image alt text (max 120 chars) for this product photo of the saree "${p?.name || "a saree"}"${p?.color ? ` in ${p.color}` : ""}. Describe what is visible (drape or fold, border, pallu, motifs, model if any). No "image of". Return JSON {"alt":"..."}`,
  });
  return clipHard(scrubClaims(r.alt || ""), 125);
}

const LANG_TITLE = { Hindi: "हिंदी में विवरण", Gujarati: "ગુજરાતીમાં વર્ણન", Tamil: "தமிழில் விவரம்" };
export const TRANSLATE_LANGS = Object.keys(LANG_TITLE);

export async function aiTranslate(p, lang = "Hindi", names) {
  if (!LANG_TITLE[lang]) lang = "Hindi";
  const facts = productFacts(p, names);
  const r = await chatJson({
    task: `translate-${lang.toLowerCase()}`,
    system: "You are a professional e-commerce translator for Indian languages. Keep weave names (Kanjivaram, Banarasi…), fabric names and units recognisable. Never add certification or purity claims (Silk Mark, GI, pure zari) that are not in the source. Output ONLY JSON.",
    maxTokens: 1400,
    messages: [{ role: "user", content: `Translate this saree description into natural, conversational ${lang} for Indian shoppers. Keep it to 80-150 words. Use ONLY <p>, <ul>, <li>, <strong>.\nSOURCE: ${facts}\nReturn JSON {"html":"..."}` }],
  });
  return { html: `<h3>${LANG_TITLE[lang]}</h3>${sanitizeHtml(scrubClaims(r.html, facts))}` };
}

/** Enrich an imported CSV row: fills only missing copy fields and missing attributes. */
export async function aiEnrichRow(row, names = {}) {
  const missing = ["shortDescription", "description", "tags", "seoTitle", "seoDesc", "highlights"].filter((k) => !row[k] || (Array.isArray(row[k]) && !row[k].length));
  const facts = productFacts(row, names);
  const specKeys = ["pattern", "border", "weaving", "embellishment"];
  const r = await chatJson({
    task: "import-enrich",
    system: COPY_SYSTEM,
    maxTokens: 1500,
    messages: [{
      role: "user",
      content: `Complete this saree product record. FACTS: ${facts}
Fill ONLY these missing copy fields: ${JSON.stringify(missing)}. Also infer the attribute fields if they can be derived from the name/description (else null).
Allowed attribute values:\n${ATTR_HELP}
Return JSON {"shortDescription":"<=155","description":"HTML <p>,<ul>,<li>,<strong> only, 110-200 words","highlights":[],"tags":[],"seoTitle":"<=60","seoDesc":"<=155",${specKeys.map((k) => `"${k}":null`).join(",")}}`,
    }],
  });
  const c = scrubAll({ shortDescription: r.shortDescription, description: r.description, highlights: r.highlights, tags: r.tags, seoTitle: r.seoTitle, seoDesc: r.seoDesc }, facts);
  const out = {};
  if (missing.includes("shortDescription")) out.shortDescription = clip(c.shortDescription, 160);
  if (missing.includes("description")) out.description = sanitizeHtml(c.description);
  if (missing.includes("highlights")) out.highlights = cleanList(c.highlights, 6, 90);
  if (missing.includes("tags")) out.tags = cleanTags(c.tags);
  if (missing.includes("seoTitle")) out.seoTitle = clipHard(c.seoTitle, 60);
  if (missing.includes("seoDesc")) out.seoDesc = clip(c.seoDesc, 155);
  for (const k of specKeys)
    if (!row[k]) {
      const v = normalizeAttr(k, r[k]);
      if (v) out[k] = v;
    }
  return out;
}

/* ════════════════════ Store-level AI ════════════════════ */

/** Classify reviews: [{id, rating, title, body}] → [{id, sentiment, spam, abusive, reason}] */
export async function aiClassifyReviews(reviews) {
  if (!reviews.length) return [];
  const r = await chatJson({
    task: "review-moderation",
    system: "You moderate product reviews for an Indian saree store. Reviews may be in English, Hindi, Gujarati, Tamil or Hinglish/Tanglish. Output ONLY JSON.",
    maxTokens: 1500,
    messages: [{
      role: "user",
      content: `Classify each review. spam = ads, links, phone numbers, gibberish, unrelated; abusive = slurs, hate, harassment, explicit content.
REVIEWS: ${JSON.stringify(reviews.map((x) => ({ id: x.id, rating: x.rating, title: x.title, body: String(x.body).slice(0, 600) })))}
Return JSON {"results":[{"id":"...","sentiment":"positive|neutral|negative","spam":bool,"abusive":bool,"reason":"<=80 chars"}]}`,
    }],
  });
  const list = Array.isArray(r) ? r : r.results || [];
  return list
    .filter((x) => x && x.id)
    .map((x) => ({
      id: String(x.id),
      sentiment: ["positive", "neutral", "negative"].includes(String(x.sentiment).toLowerCase()) ? String(x.sentiment).toLowerCase() : "neutral",
      spam: Boolean(x.spam),
      abusive: Boolean(x.abusive),
      reason: String(x.reason || "").slice(0, 120),
    }));
}

/** Homepage copy options: hero slide title (2 lines) + subtitle + one announcement line. */
export async function aiCopywriter({ storeName, current, brief = "" }) {
  const r = await chatJson({
    task: "home-copy",
    system: COPY_SYSTEM,
    temperature: 0.8,
    maxTokens: 900,
    messages: [{
      role: "user",
      content: `Write homepage hero copy options for "${storeName}", a Surat saree house. Current: ${JSON.stringify(current)}. ${brief ? `Brief: ${brief}` : "Wedding season or an upcoming Indian festival tone is welcome but optional."}
Return JSON {"options":[{"heroTitle":"2 short lines separated by \\n, max 32 chars total, poetic & premium, e.g. 'The Art of\\nSix Yards.'","heroSubtitle":"max 110 chars","announcement":"max 70 chars, use · as separator"}]} with exactly 4 distinct options.`,
    }],
  });
  return (r.options || (Array.isArray(r) ? r : []))
    .slice(0, 6)
    .map((o) => ({
      heroTitle: scrubClaims(String(o.heroTitle || "").replace(/\\n/g, "\n"))
        .split("\n")
        .slice(0, 2)
        .join("\n")
        .slice(0, 60),
      heroSubtitle: clip(scrubClaims(o.heroSubtitle), 140),
      announcement: clip(scrubClaims(o.announcement), 100),
    }))
    .filter((o) => o.heroTitle);
}

export async function aiInsights(metrics) {
  const r = await chatJson({
    task: "insights",
    system: "You are a sharp e-commerce growth analyst for an Indian Cash-on-Delivery saree store in Surat. Be specific, numeric and actionable; refer to sarees/pincodes by name from the data. Think about wedding and festive seasons. Never invent numbers that are not in the data. Output ONLY JSON.",
    maxTokens: 1200,
    messages: [{ role: "user", content: `Last-30-day store metrics (INR):\n${JSON.stringify(metrics)}\nGive exactly 5 concise, actionable recommendations. Return JSON [{"title":"<=60 chars","detail":"<=240 chars, what to do and why, citing the numbers","impact":"high|medium|low"}]` }],
  });
  const list = Array.isArray(r) ? r : r.recommendations || r.insights || [];
  return list.slice(0, 5).map((x) => ({
    title: String(x.title || "").slice(0, 80),
    detail: String(x.detail || "").slice(0, 320),
    impact: ["high", "medium", "low"].includes(String(x.impact).toLowerCase()) ? String(x.impact).toLowerCase() : "medium",
  }));
}

/** Natural-language Q&A over a precomputed metrics snapshot (the model never touches the DB). */
export async function aiAsk(question, snapshot) {
  const answer = await chat({
    task: "ask-store",
    system:
      "You answer questions from the owner of an Indian saree store using ONLY the JSON snapshot provided. If the data does not contain the answer, say so and suggest which admin page to check. Be concise: a direct answer first, then up to 4 bullet points with numbers. Currency is INR (₹, Indian digit grouping). Plain text, '-' for bullets.",
    maxTokens: 700,
    temperature: 0.2,
    messages: [{ role: "user", content: `SNAPSHOT:\n${JSON.stringify(snapshot)}\n\nQUESTION: ${String(question).slice(0, 500)}` }],
  });
  return answer.trim();
}

/* ════════════════════ Banner copy ════════════════════ */

const BANNER_SYSTEM = `You write homepage banner copy for "Varnam", a premium saree store from Surat (Cash on Delivery across India).
Tone: elegant and inviting, festive when asked — clear value, gentle urgency, never shouty.
Hard rules:
- Never claim Silk Mark, GI tags, "pure zari" or purity certifications unless given.
- Never invent a discount bigger than the one given; if no discount is given, focus on the weave, the occasion or COD instead of a % number.
- No emojis. No markdown. Output ONLY valid JSON.`;

/**
 * Banner copy from an optional product + discount.
 * @param {{product?: object|null, discount?: string, brief?: string, placement?: string, current?: object}} input
 */
export async function aiBannerCopy({ product = null, discount = "", brief = "", placement = "home_hero", current = {} } = {}) {
  const facts = product
    ? {
        name: product.name,
        price: product.price ? `₹${product.price}` : null,
        mrp: product.mrp && product.mrp > product.price ? `₹${product.mrp}` : null,
        offPercent: product.off || null,
        shade: product.color || null,
        fabric: product.fabricType || null,
      }
    : null;
  const r = await chatJson({
    task: "banner-copy",
    system: BANNER_SYSTEM,
    temperature: 0.8,
    maxTokens: 400,
    messages: [{
      role: "user",
      content: `Write ONE banner for placement "${placement}".
${facts ? `FEATURED SAREE: ${JSON.stringify(facts)}` : "No specific product — a store-wide saree banner."}
${discount ? `DISCOUNT / OFFER: ${String(discount).slice(0, 80)}` : ""}
${brief ? `ADMIN BRIEF: ${String(brief).slice(0, 200)}` : ""}
${current?.title ? `Current copy (write something fresher): ${JSON.stringify({ title: current.title, subtitle: current.subtitle, badge: current.badge })}` : ""}
Return JSON {"badge":"short callout, max 22 chars, e.g. 'Pure silk · Real zari' or 'Up to 30% off' or 'New arrivals'","title":"headline, 2 short lines separated by \\n, max 32 chars total","subtitle":"one line, max 110 chars","ctaLabel":"2-3 words, max 20 chars, e.g. 'Shop bridal silk'"}`,
    }],
  });
  const o = Array.isArray(r) ? r[0] || {} : r;
  return {
    badge: clipHard(scrubClaims(o.badge || ""), 40),
    title: scrubClaims(String(o.title || "").replace(/\\n/g, "\n")).split("\n").slice(0, 2).join("\n").slice(0, 80),
    subtitle: clip(scrubClaims(o.subtitle || ""), 160),
    ctaLabel: clipHard(scrubClaims(o.ctaLabel || ""), 30),
  };
}
