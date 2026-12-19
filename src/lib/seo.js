import { siteUrl } from "./utils";

export const BRAND = "Varnam Sarees";
export const OG_IMAGE = "/og-default.jpg";

const abs = (u) => (!u ? undefined : /^https?:\/\//.test(u) ? u : siteUrl(u.startsWith("/") ? u : `/${u}`));

/** Title, description, canonical, Open Graph and Twitter tags for one page. `path` is the canonical path. */
export function pageMeta({ title, description, path, image, index = true }) {
  const images = [{ url: image || OG_IMAGE }];
  const t = typeof title === "string" ? title : title?.absolute;
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: { index, follow: true },
    openGraph: { type: "website", siteName: BRAND, locale: "en_IN", url: path, title: t, description, images },
    twitter: { card: "summary_large_image", title: t, description, images: images.map((i) => i.url) },
  };
}

/** Shopping steps and personal pages: reachable, never listed. */
export const privateMeta = (title) => ({ title, robots: { index: false, follow: true } });

export const breadcrumbLd = (crumbs) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: crumbs.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: siteUrl(path) })),
});

/** Store + website identity. Contact details still on the built-in sample values are left out. */
export function storeLd(store, defaults) {
  const own = (k) => (store[k] && store[k] !== defaults[k] ? store[k] : undefined);
  const id = siteUrl("/#store");
  return [
    {
      "@context": "https://schema.org",
      "@type": "OnlineStore",
      "@id": id,
      name: BRAND,
      alternateName: store.name,
      url: siteUrl("/"),
      logo: siteUrl("/brand/varnam-icon-512.png"),
      image: siteUrl(OG_IMAGE),
      email: own("email"),
      telephone: own("phone"),
      address: own("address") ? { "@type": "PostalAddress", streetAddress: own("address"), addressCountry: "IN" } : undefined,
      areaServed: { "@type": "Country", name: "India" },
      sameAs: [store.instagram, store.facebook, store.youtube].filter(Boolean),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: BRAND,
      alternateName: [store.name, "varnamsaree.com"],
      url: siteUrl("/"),
      inLanguage: "en-IN",
      publisher: { "@id": id },
    },
  ];
}

export function itemListLd(name, products) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: products.length,
    itemListElement: products.slice(0, 30).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: siteUrl(`/product/${p.slug}`), name: p.name })),
  };
}

export function productLd(p, site, labelOf) {
  const url = siteUrl(`/product/${p.slug}`);
  const [etaMin, etaMax] = String(site.etaDays || "3-7").split("-").map((n) => parseInt(n, 10));
  const text = (name, value) => value && { "@type": "PropertyValue", name, value };
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    name: p.name,
    url,
    image: p.images.map(abs),
    description: (p.shortDescription || p.description || p.name).slice(0, 500),
    sku: p.sku,
    brand: { "@type": "Brand", name: BRAND },
    category: "Sarees",
    color: p.color || undefined,
    material: p.fabricType || undefined,
    pattern: p.pattern || undefined,
    additionalProperty: [text("Saree type", p.type.map(labelOf).join(", ")), text("Occasion", p.occasion.map(labelOf).join(", ")), text("Border", p.border), text("Zari", p.zari), text("Length", p.length)].filter(Boolean),
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "INR",
      price: p.price,
      itemCondition: "https://schema.org/NewCondition",
      availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: { "@id": siteUrl("/#store") },
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: { "@type": "MonetaryAmount", value: site.freeShippingAbove && p.price >= site.freeShippingAbove ? 0 : Number(site.shippingFee) || 0, currency: "INR" },
        shippingDestination: { "@type": "DefinedRegion", addressCountry: "IN" },
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
          transitTime: { "@type": "QuantitativeValue", minValue: etaMin || 3, maxValue: etaMax || etaMin || 7, unitCode: "DAY" },
        },
      },
      ...(site.returnDays > 0 && {
        hasMerchantReturnPolicy: {
          "@type": "MerchantReturnPolicy",
          applicableCountry: "IN",
          returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
          merchantReturnDays: Number(site.returnDays),
          returnMethod: "https://schema.org/ReturnByMail",
        },
      }),
    },
    ...(p.shopperRating && { aggregateRating: { "@type": "AggregateRating", ratingValue: p.shopperRating.value, reviewCount: p.shopperRating.count, bestRating: 5, worstRating: 1 } }),
  };
}
