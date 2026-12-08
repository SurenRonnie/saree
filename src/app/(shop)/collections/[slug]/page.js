import { Suspense } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { ALIASES } from "@/lib/catalog-core";
import { getCatalog } from "@/lib/store-data";
import CollectionView from "@/components/shop/CollectionView";

export async function generateStaticParams() {
  const { allSlugs } = await getCatalog();
  return [...allSlugs(), ...Object.keys(ALIASES)].map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { getCategory, SITE } = await getCatalog();
  const c = getCategory(slug);
  if (!c) return { title: "Collection" };
  if (c.seoTitle) return { title: c.seoTitle, description: c.seoDesc || c.blurb };
  const title = c.group === "price" ? `Sarees ${c.label}` : c.group === "collection" ? `${c.name} — Sarees` : `${c.name} Sarees — Buy ${c.name} Sarees Online`;
  return { title, description: `${c.blurb} Shop ${c.name.toLowerCase()} sarees online from ${SITE.name}, Surat. Cash on Delivery across India.` };
}

async function Content({ params }) {
  const { slug } = await params;
  if (ALIASES[slug]) permanentRedirect(`/collections/${ALIASES[slug]}`);
  if (!(await getCatalog()).resolveSlug(slug)) notFound();
  return <CollectionView key={slug} slug={slug} />;
}

export default function CategoryPage({ params }) {
  return (
    <Suspense fallback={<div className="min-h-screen pt-[var(--header-h)]" />}>
      <Content params={params} />
    </Suspense>
  );
}
