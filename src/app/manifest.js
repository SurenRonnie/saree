import { getSettings } from "@/lib/settings";
import { BRAND } from "@/lib/seo";

export default async function manifest() {
  const { store, seo } = await getSettings();
  return {
    name: BRAND,
    short_name: store.name,
    description: seo.description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#fcf9f3",
    theme_color: "#500f24",
    lang: "en-IN",
    icons: [
      { src: "/brand/varnam-icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand/varnam-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/brand/varnam-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
