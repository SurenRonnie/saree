import { siteUrl } from "@/lib/utils";

export default function robots() {
  return {
    // cart/checkout/search stay crawlable so Google can read their "noindex" tag
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] }],
    sitemap: siteUrl("/sitemap.xml"),
  };
}
