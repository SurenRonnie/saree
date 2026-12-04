import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CATEGORIES, getCategory } from "@/lib/products";
import CollectionView from "@/components/shop/CollectionView";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const c = getCategory(slug);
  return c ? { title: `${c.name} Sarees`, description: c.blurb } : { title: "Collection" };
}

async function Content({ params }) {
  const { slug } = await params;
  if (!getCategory(slug)) notFound();
  return <CollectionView key={slug} slug={slug} />;
}

export default function CategoryPage({ params }) {
  return (
    <Suspense fallback={<div className="min-h-screen pt-[var(--header-h)]" />}>
      <Content params={params} />
    </Suspense>
  );
}
