import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import CartDrawer from "@/components/layout/CartDrawer";
import QuickView from "@/components/product/QuickView";
import Toast from "@/components/layout/Toast";
import IntroCurtain from "@/components/layout/IntroCurtain";
import { SITE } from "@/lib/site";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL("https://varnamsilks.in"),
  title: {
    default: `${SITE.name} — Buy Sarees Online from Surat | Kanjivaram, Banarasi, Bridal & Designer Sarees`,
    template: `%s · ${SITE.name}`,
  },
  description:
    "Shop sarees online from Surat — Kanjivaram, Banarasi, bridal, georgette, organza, cotton and designer sarees by fabric, occasion, colour and price. Explore every weave in our 3D Saree Studio — unfold, drape and see the zari from any angle. Cash on Delivery across India.",
};

export const viewport = {
  themeColor: "#fcf9f3",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${manrope.variable}`}>
      <body className="min-h-screen antialiased">
        <StoreProvider>
          <SmoothScroll>
            <IntroCurtain />
            <Header />
            <main className="relative">{children}</main>
            <Footer />
            <CartDrawer />
            <QuickView />
            <Toast />
          </SmoothScroll>
        </StoreProvider>
      </body>
    </html>
  );
}
