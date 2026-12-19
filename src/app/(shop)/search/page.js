import { Suspense } from "react";
import CollectionView from "@/components/shop/CollectionView";

export const metadata = {
  title: "Search Sarees",
  robots: { index: false, follow: true },
};

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="min-h-screen pt-[var(--header-h)]" />}>
      <CollectionView search />
    </Suspense>
  );
}
