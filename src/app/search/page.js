import CollectionView from "@/components/shop/CollectionView";

export const metadata = {
  title: "Search Sarees",
  robots: { index: false },
};

export default function SearchPage() {
  return <CollectionView search />;
}
