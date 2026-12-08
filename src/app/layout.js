import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";
import { getSettings } from "@/lib/settings";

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

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://saree-ivory.vercel.app";

export async function generateMetadata() {
  const { store, seo } = await getSettings();
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: seo.title, template: `%s · ${store.name}` },
    description: seo.description,
    keywords: seo.keywords,
    openGraph: { siteName: store.name, images: seo.ogImage ? [seo.ogImage] : undefined, type: "website", locale: "en_IN" },
  };
}

export const viewport = {
  themeColor: "#fcf9f3",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${manrope.variable}`}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
