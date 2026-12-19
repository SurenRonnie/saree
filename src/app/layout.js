import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";
import { getSettings } from "@/lib/settings";
import { BRAND, OG_IMAGE } from "@/lib/seo";
import { siteUrl } from "@/lib/utils";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-manrope",
  display: "swap",
});

export async function generateMetadata() {
  const { store, seo } = await getSettings();
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: seo.title, template: `%s · ${store.name}` },
    description: seo.description,
    keywords: seo.keywords,
    applicationName: BRAND,
    openGraph: { siteName: BRAND, title: seo.title, description: seo.description, images: [seo.ogImage || OG_IMAGE], type: "website", locale: "en_IN" },
    twitter: { card: "summary_large_image", title: seo.title, description: seo.description, images: [seo.ogImage || OG_IMAGE] },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
    formatDetection: { telephone: false },
  };
}

export const viewport = {
  themeColor: "#fcf9f3",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en-IN" className={`${cormorant.variable} ${manrope.variable}`}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
