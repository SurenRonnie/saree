import { CatalogProvider } from "@/components/providers/CatalogProvider";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import CartDrawer from "@/components/layout/CartDrawer";
import QuickView from "@/components/product/QuickView";
import Toast from "@/components/layout/Toast";
import IntroCurtain from "@/components/layout/IntroCurtain";
import Concierge from "@/components/ai/Concierge";
import { getStoreData } from "@/lib/store-data";
import { DEFAULT_SETTINGS } from "@/lib/settings";
import { storeLd } from "@/lib/seo";
import JsonLd from "@/components/seo/JsonLd";
import { Suspense } from "react";
import { PathnameSync } from "@/components/providers/RoutePath";

export default async function ShopLayout({ children }) {
  const data = await getStoreData();
  return (
    <CatalogProvider data={data}>
      <JsonLd data={storeLd(data.site, DEFAULT_SETTINGS.store)} />
      <StoreProvider>
        <SmoothScroll>
          <Suspense fallback={null}>
            <PathnameSync />
          </Suspense>
          <IntroCurtain />
          <Header />
          <main className="relative">{children}</main>
          <Footer />
          <CartDrawer />
          <QuickView />
          <Toast />
          {data.concierge ? <Concierge storeName={data.site.name} whatsapp={data.site.whatsapp} /> : null}
        </SmoothScroll>
      </StoreProvider>
    </CatalogProvider>
  );
}
