import { Suspense } from "react";
import CollectionView from "@/components/shop/CollectionView";

export const metadata = {
  title: "All Sarees — Shop Sarees Online",
  description: "Shop every saree at Varnam, Surat: Kanjivaram, Banarasi, bridal, georgette, organza, tissue and handloom cotton. Filter by type, fabric, occasion, colour and price. Cash on Delivery across India.",
};

export default function CollectionsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen pt-[var(--header-h)]" />}>
      <CollectionView />
    </Suspense>
  );
}
