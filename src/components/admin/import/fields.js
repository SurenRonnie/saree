/**
 * Shared (client + server) definition of the saree CSV format.
 * The template, the column auto-mapper, the importer and the exporter all use these keys as headers,
 * so an exported file can be re-imported unchanged.
 * Category columns take pipe-separated category slugs or names (e.g. "kanjivaram|banarasi").
 */

export const IMPORT_FIELDS = [
  { key: "name", label: "Name", group: "Basics", required: true, syn: ["title", "product name", "product title", "product", "saree name"] },
  { key: "sku", label: "SKU", group: "Basics", syn: ["product code", "item code", "code", "variant sku"] },
  { key: "slug", label: "URL slug", group: "Basics", syn: ["handle", "url", "permalink"] },
  { key: "status", label: "Status", group: "Basics", syn: ["state", "published", "visibility"] },
  { key: "kind", label: "Photo kind (photo|hanger)", group: "Basics", syn: ["image kind", "photo type"] },
  { key: "badge", label: "Badge", group: "Basics", syn: ["label", "ribbon"] },
  { key: "type", label: "Saree types (|)", group: "Categories", syn: ["saree type", "types", "style", "product type"] },
  { key: "material", label: "Fabrics (|)", group: "Categories", syn: ["fabric", "fabrics", "material"] },
  { key: "occasion", label: "Occasions (|)", group: "Categories", syn: ["occasions", "occasion", "wear"] },
  { key: "collection", label: "Collections (|)", group: "Categories", syn: ["collections", "collection"] },
  { key: "colour", label: "Colour family", group: "Categories", syn: ["colour family", "color family", "colour", "color"] },
  { key: "category", label: "Primary category", group: "Categories", syn: ["category", "main category", "primary category"] },
  { key: "family", label: "Weave family", group: "Categories", syn: ["weave family", "family"] },
  { key: "shade", label: "Shade name", group: "Details", syn: ["shade", "colour name", "color name"] },
  { key: "hex", label: "Shade hex", group: "Details", syn: ["hex", "hex code", "colour hex"] },
  { key: "fabricType", label: "Fabric (as worded)", group: "Details", syn: ["fabric type", "fabric detail"] },
  { key: "zari", label: "Zari", group: "Details", syn: ["zari type", "zari work"] },
  { key: "weave", label: "Weave", group: "Details", syn: ["weave detail", "weave notes"] },
  { key: "pattern", label: "Pattern", group: "Details", syn: ["design", "motif"] },
  { key: "border", label: "Border", group: "Details", syn: ["border type", "border style"] },
  { key: "weaving", label: "Weaving", group: "Details", syn: ["weaving technique", "technique"] },
  { key: "embellishment", label: "Embellishment", group: "Details", syn: ["work", "embroidery"] },
  { key: "blouse", label: "Blouse piece", group: "Details", syn: ["blouse", "blouse piece", "with blouse"] },
  { key: "ships", label: "Ships", group: "Details", syn: ["shipping", "dispatch", "ships in"] },
  { key: "length", label: "Length", group: "Details", syn: ["saree length", "size"] },
  { key: "weight", label: "Weight", group: "Details", syn: ["weight g", "weight grams"] },
  { key: "care", label: "Care", group: "Details", syn: ["wash care", "care instructions"] },
  { key: "price", label: "Price ₹", group: "Pricing & stock", required: true, syn: ["selling price", "sale price", "offer price", "sp", "our price", "variant price"] },
  { key: "mrp", label: "MRP ₹", group: "Pricing & stock", syn: ["list price", "original price", "compare at price", "compare price", "retail price"] },
  { key: "costPrice", label: "Cost price ₹", group: "Pricing & stock", syn: ["cost", "purchase price", "cp", "cost per item"] },
  { key: "stock", label: "Stock", group: "Pricing & stock", syn: ["qty", "quantity", "inventory", "units", "inventory qty"] },
  { key: "lowStockAt", label: "Low stock at", group: "Pricing & stock", syn: ["low stock", "reorder level", "low stock threshold"] },
  { key: "codAvailable", label: "COD available", group: "Pricing & stock", syn: ["cod", "cash on delivery"] },
  { key: "shortDescription", label: "Short description", group: "Copy", syn: ["summary", "tagline", "subtitle", "short desc"] },
  { key: "description", label: "Description", group: "Copy", syn: ["long description", "details", "body", "body html", "desc", "product description"] },
  { key: "highlights", label: "Highlights (|)", group: "Copy", syn: ["bullets", "key features", "bullet points", "usp"] },
  { key: "tags", label: "Tags (|)", group: "Copy", syn: ["keywords", "tag"] },
  { key: "seoTitle", label: "SEO title", group: "Copy", syn: ["meta title", "page title"] },
  { key: "seoDesc", label: "SEO description", group: "Copy", syn: ["seo description", "meta description", "meta desc"] },
  { key: "images", label: "Images (| URLs)", group: "Media & flags", syn: ["image", "image urls", "image url", "image src", "photos", "pictures", "photo", "img"] },
  { key: "aiImages", label: "AI-generated images (yes/no)", group: "Media & flags", syn: ["ai images", "ai image", "ai generated images", "illustration"] },
  { key: "isFeatured", label: "Featured", group: "Media & flags", syn: ["featured", "is featured"] },
];

export const IMPORT_KEYS = IMPORT_FIELDS.map((f) => f.key);

export const normHeader = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

/** Map CSV headers onto target keys: { [header]: key | "" }. Each key used at most once. */
export function autoMap(headers) {
  const lookup = new Map();
  for (const f of IMPORT_FIELDS) lookup.set(normHeader(f.key), f.key);
  for (const f of IMPORT_FIELDS) for (const s of f.syn) if (!lookup.has(normHeader(s))) lookup.set(normHeader(s), f.key);
  const used = new Set();
  const out = {};
  for (const h of headers) {
    const k = lookup.get(normHeader(h));
    if (k && !used.has(k)) {
      out[h] = k;
      used.add(k);
    } else out[h] = "";
  }
  return out;
}

export const TEMPLATE_EXAMPLES = [
  {
    name: "Ruby Red Kanjivaram Silk Saree with Gold Zari Border",
    sku: "",
    slug: "",
    status: "DRAFT",
    kind: "photo",
    badge: "Bestseller",
    type: "kanjivaram",
    material: "silk",
    occasion: "wedding|festive",
    collection: "",
    colour: "red",
    category: "kanjivaram",
    family: "silk",
    shade: "Ruby red",
    hex: "#9b1b30",
    fabricType: "Art silk",
    zari: "Gold-tone zari",
    weave: "Temple border with butta body",
    pattern: "Butta",
    border: "Temple",
    weaving: "Jacquard",
    embellishment: "Zari",
    blouse: "yes",
    ships: "Ready to ship",
    length: "5.5 m + 0.8 m blouse",
    weight: "650 g",
    care: "Dry clean only",
    price: "₹4,999",
    mrp: "7999",
    costPrice: "2900",
    stock: "6",
    lowStockAt: "2",
    codAvailable: "yes",
    shortDescription: "A ruby red silk saree with a gold temple border, made for wedding days.",
    description: "<p>Deep ruby red with a rich gold border.</p><ul><li>Unstitched blouse piece</li></ul>",
    highlights: "Gold temple border|Unstitched blouse piece|Ready to ship",
    tags: "red silk saree|wedding saree|kanjivaram style saree",
    seoTitle: "Ruby Red Kanjivaram Silk Saree with Gold Border",
    seoDesc: "Shop a ruby red Kanjivaram-style silk saree with gold temple border. Cash on Delivery across India.",
    images: "https://example.com/ruby-red-front.jpg|https://example.com/ruby-red-pallu.jpg",
    isFeatured: "no",
  },
  {
    name: "Mint Green Organza Saree with Floral Embroidery",
    sku: "",
    slug: "",
    status: "ACTIVE",
    kind: "hanger",
    badge: "",
    type: "organza",
    material: "organza",
    occasion: "party",
    collection: "",
    colour: "green",
    category: "",
    family: "light",
    shade: "Mint green",
    hex: "",
    fabricType: "",
    zari: "",
    weave: "",
    pattern: "Floral",
    border: "",
    weaving: "",
    embellishment: "Embroidery",
    blouse: "yes",
    ships: "",
    length: "",
    weight: "",
    care: "",
    price: "2499",
    mrp: "3999",
    costPrice: "",
    stock: "10",
    lowStockAt: "",
    codAvailable: "",
    shortDescription: "",
    description: "",
    highlights: "",
    tags: "",
    seoTitle: "",
    seoDesc: "",
    images: "",
    isFeatured: "",
  },
];
