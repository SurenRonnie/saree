import "server-only";
import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "./db";
import { DEFAULT_PRICE_BANDS } from "./saree-attrs";

/** Defaults for every store setting. Admin > Settings overrides these (stored in the Setting table). */
export const DEFAULT_SETTINGS = {
  store: {
    name: "Varnam",
    tagline: "House of Handwoven Silk",
    established: "Est. 1962 · Surat",
    email: "care@varnamsilks.in",
    phone: "+91 98400 00000",
    whatsapp: "919840000000",
    address: "Varnam House, Ring Road Textile Market, Surat, Gujarat 395002",
    gstin: "",
    returnDays: 7,
    instagram: "",
    facebook: "",
    youtube: "",
  },
  shipping: {
    freeShippingAbove: 2999,
    flatFee: 149,
    etaDays: "3-7",
    serviceablePincodes: "", // comma separated prefixes; empty = all India
  },
  payment: {
    codEnabled: true,
    codFee: 0,
    codMaxOrder: 200000,
  },
  seo: {
    title: "Varnam — Buy Sarees Online from Surat | Kanjivaram, Banarasi, Bridal & Designer Sarees",
    description:
      "Shop sarees online from Surat — Kanjivaram, Banarasi, bridal, georgette, organza, cotton and designer sarees by fabric, occasion, colour and price. Explore every weave in our 3D Saree Studio. Cash on Delivery across India.",
    keywords: "sarees online, kanjivaram saree, banarasi saree, bridal saree, georgette saree, silk saree, surat sarees, cash on delivery sarees",
    ogImage: "/images/hero/tissue-pedestal.webp",
  },
  home: {
    announcements:
      "Cash on Delivery available across India\nFree insured shipping above ₹2,999\nSilk Mark certified · Shipped from Surat\nEasy 7-day returns on unworn sarees",
    marquee: "Kanjivaram\nBanarasi\nPaithani\nKasavu\nOrganza\nKorvai\nTissue\nPatola",
  },
  ai: {
    autoSeo: true,
    autoAltText: true,
    autoReviewModeration: false,
    codRiskScoring: true,
    concierge: true,
  },
  /** Price bands: filter options and /collections/<slug> landing pages. Edited in Admin → Categories → Price bands. */
  catalog: {
    priceBands: DEFAULT_PRICE_BANDS,
  },
};

/** Groups edited through the generic Settings screen (catalog has its own editor). */
export const SETTINGS_GROUPS = ["store", "shipping", "payment", "seo", "home", "ai"];

function merge(base, over) {
  const out = { ...base };
  for (const k of Object.keys(over || {})) {
    out[k] = over[k] && typeof over[k] === "object" && !Array.isArray(over[k]) ? merge(base[k] || {}, over[k]) : over[k];
  }
  return out;
}

/** Raw stored setting rows. Cached until an admin save invalidates the "settings" tag. */
async function loadSettingRows() {
  "use cache";
  cacheTag("settings");
  cacheLife("max");
  // Only the known public groups — secret:* rows (API keys) must never reach getSettings(),
  // whose result is passed to client components such as the storefront header.
  const rows = await db.setting.findMany({ where: { key: { in: Object.keys(DEFAULT_SETTINGS) } } });
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

/** All settings merged over defaults. */
export const getSettings = cache(async () => {
  try {
    return merge(DEFAULT_SETTINGS, await loadSettingRows());
  } catch (e) {
    console.error("[settings]", e?.message);
    return DEFAULT_SETTINGS;
  }
});

/** Uncached read for admin screens and server-side checks that must see the latest values. */
export async function getSettingsFresh() {
  const rows = await db.setting.findMany({ where: { key: { in: Object.keys(DEFAULT_SETTINGS) } } });
  return merge(DEFAULT_SETTINGS, Object.fromEntries(rows.map((r) => [r.key, r.value])));
}

export async function saveSettingGroup(key, value) {
  if (!(key in DEFAULT_SETTINGS)) throw new Error(`Unknown settings group: ${key}`);
  await db.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
}

export const splitLines = (s) =>
  String(s || "")
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);
