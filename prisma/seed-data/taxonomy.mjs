// Storefront taxonomy, following the client's category brief (Saree_Ecommerce_Categories.docx).
// Material, Saree Type, Occasion, Collection and Colour are SEPARATE attributes: one saree carries
// many values and appears in every matching storefront category from a single product record.
// Every value slug is unique across groups, so /collections/<slug> resolves without a prefix.

const v = (label, extra = {}) => ({
  slug: extra.slug || label.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
  label,
  ...extra,
});

export const GROUPS = [
  {
    key: "type",
    label: "Saree Type",
    plural: "Saree types",
    sections: [
      {
        title: "Iconic silk weaves",
        values: [
          v("Kanjivaram", { native: "कांजीवरम", blurb: "Temple borders and korvai weaves in heavy mulberry silk with real zari, from Kanchipuram." }),
          v("Banarasi", { native: "बनारसी", blurb: "Kadhwa butis, jaal and brocade from the looms of Varanasi." }),
          v("Paithani", { native: "पैठणी", blurb: "Peacock and lotus pallus in tapestry weave from Paithan and Yeola." }),
          v("Patola", { native: "पटोला", blurb: "Double-ikat geometry from Patan — Gujarat's most precious weave." }),
          v("Mysore Silk", { native: "मैसूर सिल्क", blurb: "Featherweight crepe silk with a pure gold zari edge." }),
          v("Gadwal", { blurb: "Cotton body, silk pallu and border, interlocked by hand." }),
          v("Uppada", { blurb: "Jamdani-style zari motifs on airy Uppada silk." }),
          v("Arani Silk", { blurb: "Rich South Indian silks from the looms of Arani." }),
          v("Baluchari", { blurb: "Story-telling pallus woven with epics from Bishnupur." }),
        ],
      },
      {
        title: "Handloom & regional",
        values: [
          v("Chanderi", { native: "चंदेरी", blurb: "Sheer, glassy Chanderi with gold butis from Madhya Pradesh." }),
          v("Maheshwari", { blurb: "Reversible borders on light Maheshwari silk-cotton." }),
          v("Pochampally", { blurb: "Ikat geometry tie-dyed thread by thread in Telangana." }),
          v("Bandhani", { native: "बांधणी", blurb: "Hand-tied dots from Gujarat and Rajasthan." }),
          v("Kalamkari", { blurb: "Hand-painted and block-printed stories in natural dyes." }),
          v("Chettinad", { blurb: "Bold checks and contrast borders from Karaikudi." }),
          v("Madurai Sungudi", { blurb: "Tie-dyed dots on soft Madurai cotton." }),
          v("Kerala Kasavu", { native: "कसावु", blurb: "Ivory cotton with gold kasavu borders — Onam's own saree." }),
          v("Sambalpuri", { blurb: "Bandha ikat from Odisha." }),
          v("Jamdani", { blurb: "Motifs floated by hand into fine muslin." }),
          v("Venkatagiri", { blurb: "Fine-count cotton with zari borders." }),
          v("Kuppadam", { blurb: "Cotton-silk with kuppadam interlocked borders." }),
          v("Handloom", { native: "हथकरघा", blurb: "Every thread placed by hand on a pit or frame loom." }),
        ],
      },
      {
        title: "Work & style",
        values: [
          v("Designer", { blurb: "Contemporary silhouettes from our Surat design studio." }),
          v("Embroidery", { blurb: "Hand and machine embroidery — resham, zardozi, cutdana." }),
          v("Zari Work", { blurb: "Real and tested zari woven or worked into the fabric." }),
          v("Sequin", { blurb: "Sequin and stone work that catches every light." }),
          v("Printed", { blurb: "Block, screen and foil prints for every day." }),
          v("Digital Print", { blurb: "Photographic florals and art prints on silk and georgette." }),
          v("Ready-to-Wear", { blurb: "Pre-pleated, pre-stitched — drape in under a minute." }),
          v("Ruffle", { blurb: "Layered ruffle edges for cocktail evenings." }),
        ],
      },
    ],
  },
  {
    key: "material",
    label: "Fabric",
    plural: "Fabrics",
    sections: [
      {
        title: "Silks",
        values: [
          v("Pure Silk", { native: "शुद्ध रेशम", blurb: "Silk Mark certified pure silk." }),
          v("Mulberry Silk", { blurb: "The finest, most lustrous silk filament." }),
          v("Soft Silk", { blurb: "Lightweight silks that drape like water." }),
          v("Tussar Silk", { blurb: "Wild silk with a natural golden glow and slub." }),
          v("Raw Silk", { blurb: "Textured, matte silk with structure." }),
          v("Muga Silk", { blurb: "Assam's golden silk." }),
          v("Chanderi Silk", { blurb: "Silk-cotton Chanderi with a sheer sheen." }),
          v("Cotton Silk", { blurb: "Cotton comfort with a silk shine." }),
          v("Art Silk", { blurb: "Surat's silk-look fabric — rich colour at an easy price." }),
          v("Modal Silk", { blurb: "Soft modal blended with silk." }),
        ],
      },
      {
        title: "Light & flowing",
        values: [
          v("Georgette", { blurb: "Fluid, crinkled georgette — Surat's speciality." }),
          v("Chiffon", { blurb: "Sheer and weightless." }),
          v("Organza", { blurb: "Crisp, translucent and sculptural." }),
          v("Crepe", { blurb: "Grainy crepe that never creases." }),
          v("Satin", { blurb: "Liquid shine for evenings." }),
          v("Tissue", { blurb: "Metallic tissue that glows gold." }),
          v("Net", { blurb: "Net bases for embroidery and sequins." }),
          v("Velvet", { blurb: "Plush velvet for winter weddings." }),
        ],
      },
      {
        title: "Natural & everyday",
        values: [
          v("Cotton", { native: "सूती", blurb: "Breathable cotton for every day." }),
          v("Linen", { blurb: "Cool, textured linen." }),
          v("Khadi", { blurb: "Hand-spun, hand-woven khadi." }),
          v("Muslin", { blurb: "Fine, soft muslin." }),
          v("Rayon", { blurb: "Soft, easy-care rayon." }),
          v("Viscose", { blurb: "Silky viscose blends." }),
          v("Polyester", { blurb: "Durable, low-maintenance blends." }),
        ],
      },
    ],
  },
  {
    key: "occasion",
    label: "Occasion",
    plural: "Occasions",
    sections: [
      {
        title: "Wedding season",
        values: [
          v("Bridal", { native: "दुल्हन", blurb: "Heavy zari heirlooms for the muhurtham.", tone: ["#9b1b2c", "#5a0e1c"] }),
          v("Wedding", { native: "शादी", blurb: "For the family, the guests and every ritual.", tone: ["#7a1430", "#3d0a1a"] }),
          v("Reception", { blurb: "Evening glamour — tissue, sequin and satin.", tone: ["#4b1d52", "#24102a"] }),
          v("Engagement", { blurb: "Soft pastels and fine zari for the ring ceremony.", tone: ["#c76a7e", "#8a3a52"] }),
        ],
      },
      {
        title: "Celebrations",
        values: [
          v("Festive", { native: "त्योहार", blurb: "Diwali, Navratri, Pongal, Onam — colour and gold.", tone: ["#d7811c", "#9a4a0c"] }),
          v("Party Wear", { slug: "party-wear", blurb: "Sequins, satins and drapes for the night.", tone: ["#272042", "#120f22"] }),
          v("Traditional", { blurb: "Temple days, poojas and family functions.", tone: ["#1d5a3e", "#0d3122"] }),
        ],
      },
      {
        title: "Everyday",
        values: [
          v("Office Wear", { slug: "office-wear", blurb: "Crisp cottons and linens for the workday.", tone: ["#41586e", "#22313f"] }),
          v("Casual Wear", { slug: "casual-wear", blurb: "Easy prints and light weaves.", tone: ["#3e8a8c", "#1f5254"] }),
          v("Daily Wear", { slug: "daily-wear", blurb: "Soft, washable sarees for every day.", tone: ["#b08a5a", "#6e5432"] }),
        ],
      },
    ],
  },
  {
    key: "collection",
    label: "Collection",
    plural: "Collections",
    sections: [
      {
        title: "Curated by the house",
        values: [
          v("New Arrivals", { blurb: "Fresh off the looms this month." }),
          v("Best Sellers", { blurb: "The sarees our customers reorder most." }),
          v("Trending Sarees", { slug: "trending", blurb: "What India is wearing this season." }),
          v("Luxury Collection", { slug: "luxury", blurb: "Heirloom pieces in pure silk and real zari." }),
          v("Exclusive Collection", { slug: "exclusive", blurb: "Woven only for Varnam — you won't find these elsewhere." }),
          v("Designer Collection", { slug: "designer-collection", blurb: "Statement drapes from our Surat studio." }),
          v("Sale Collection", { slug: "sale", blurb: "Limited-period prices on loved weaves." }),
        ],
      },
    ],
  },
  {
    key: "colour",
    label: "Colour",
    plural: "Colours",
    sections: [
      {
        title: "Shop by colour",
        values: [
          v("Red", { hex: "#b3162c" }),
          v("Maroon", { hex: "#5c0f25" }),
          v("Pink", { hex: "#e2588d" }),
          v("Orange", { hex: "#e46a1f" }),
          v("Yellow", { hex: "#f2c230" }),
          v("Gold", { hex: "#c9a14e", swatch: "linear-gradient(135deg,#8a6420,#f3dc95 45%,#b98a33 70%,#f6e6b0)" }),
          v("Green", { hex: "#18734a" }),
          v("Blue", { hex: "#1f4fa3" }),
          v("Purple", { hex: "#6b2a86" }),
          v("Black", { hex: "#16120f" }),
          v("White", { hex: "#f7f3ea" }),
          v("Beige", { hex: "#dcc7a1" }),
          v("Multicolour", { hex: "#c25b8c", swatch: "conic-gradient(#b3162c,#f2c230,#18734a,#1f4fa3,#6b2a86,#b3162c)" }),
        ],
      },
    ],
  },
];

// Price is a filter, but each band also gets a landing page (/collections/under-2999 …)
export const PRICE_BANDS = [
  { slug: "under-2999", label: "Under ₹2,999", short: "Under ₹2,999", min: 0, max: 2999, tone: ["#1f7a4d", "#0f4a2d"] },
  { slug: "3000-to-4999", label: "₹3,000 – ₹4,999", short: "₹3k – ₹5k", min: 3000, max: 4999, tone: ["#2b5aa8", "#16326a"] },
  { slug: "5000-to-9999", label: "₹5,000 – ₹9,999", short: "₹5k – ₹10k", min: 5000, max: 9999, tone: ["#c56a12", "#8a4106"] },
  { slug: "10000-to-19999", label: "₹10,000 – ₹19,999", short: "₹10k – ₹20k", min: 10000, max: 19999, tone: ["#8d1d4a", "#540d2a"] },
  { slug: "luxury-20000-plus", label: "₹20,000 & above", short: "₹20k +", min: 20000, max: Infinity, tone: ["#4a2a10", "#1f1206"] },
];

// Additional storefront filters from the brief
export const EXTRA_FILTERS = [
  { key: "pattern", label: "Pattern" },
  { key: "border", label: "Border" },
  { key: "weaving", label: "Weaving method" },
  { key: "embellishment", label: "Embellishment" },
  { key: "blouse", label: "Blouse piece" },
  { key: "stock", label: "Availability" },
  { key: "discount", label: "Discount" },
];

export const DISCOUNTS = [10, 20, 30, 40];

// old URLs and common spellings
export const ALIASES = {
  kanchipuram: "kanjivaram",
  kanjeevaram: "kanjivaram",
  kanchi: "kanjivaram",
  "soft-silk-sarees": "soft-silk",
  "party": "party-wear",
  "office": "office-wear",
  "daily": "daily-wear",
  "casual": "casual-wear",
  "silk": "pure-silk",
};

export const valuesOf = (key) => GROUPS.find((g) => g.key === key).sections.flatMap((s) => s.values);
export const groupOf = (key) => GROUPS.find((g) => g.key === key);

const INDEX = new Map();
for (const g of GROUPS) for (const s of g.sections) for (const val of s.values) INDEX.set(val.slug, { ...val, group: g.key, groupLabel: g.label, section: s.title });
for (const b of PRICE_BANDS) INDEX.set(b.slug, { ...b, group: "price", groupLabel: "Price" });

/** Resolve any storefront slug (attribute value, price band or alias). */
export const resolveSlug = (slug) => INDEX.get(ALIASES[slug] || slug) || null;
export const allSlugs = () => [...INDEX.keys()];
export const labelOf = (slug) => INDEX.get(slug)?.label || slug;
