import { Suspense } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { ALIASES, allSlugs, resolveSlug } from "@/lib/taxonomy";
import { getCategory } from "@/lib/products";
import CollectionView from "@/components/shop/CollectionView";

export function generateStaticParams() {
  return [...allSlugs(), ...Object.keys(ALIASES)].map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const c = getCategory(slug);
  if (!c) return { title: "Collection" };
  const title = c.group === "price" ? `Sarees ${c.label}` : c.group === "collection" ? `${c.name} — Sarees` : `${c.name} Sarees — Buy ${c.name} Sarees Online`;
  return { title, description: `${c.blurb} Shop ${c.name.toLowerCase()} sarees online from Varnam, Surat. Cash on Delivery across India.` };
}

async function Content({ params }) {
  const { slug } = await params;
  if (ALIASES[slug]) permanentRedirect(`/collections/${ALIASES[slug]}`);
  if (!resolveSlug(slug)) notFound();
  return <CollectionView key={slug} slug={slug} />;
}

export default function CategoryPage({ params }) {
  return (
    <Suspense fallback={<div className="min-h-screen pt-[var(--header-h)]" />}>
      <Content params={params} />
    </Suspense>
  );
}
