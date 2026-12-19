import { Suspense } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { ALIASES } from "@/lib/catalog-core";
import { getCatalog } from "@/lib/store-data";
import CollectionView from "@/components/shop/CollectionView";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbLd, itemListLd, pageMeta } from "@/lib/seo";

export async function generateStaticParams() {
  const { allSlugs } = await getCatalog();
  return [...allSlugs(), ...Object.keys(ALIASES)].map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { getCategory, categoryCount, SITE } = await getCatalog();
  const c = getCategory(slug);
  if (!c) return { title: "Collection" };
  const path = `/collections/${c.slug}`;
  const index = categoryCount(c.slug) > 0; // an empty category is a thin page: keep it out of Google until it has sarees
  if (c.seoTitle) return pageMeta({ title: c.seoTitle, description: c.seoDesc || c.blurb, path, image: c.image, index });
  const title = c.group === "price" ? `Sarees ${c.label}` : c.group === "collection" ? `${c.name} — Sarees` : `${c.name} Sarees — Buy ${c.name} Sarees Online`;
  return pageMeta({ title, description: `${c.blurb} Shop ${c.name.toLowerCase()} sarees online from ${SITE.name}, Surat. Cash on Delivery across India.`, path, image: c.image, index });
}

async function Content({ params }) {
  const { slug } = await params;
  if (ALIASES[slug]) permanentRedirect(`/collections/${ALIASES[slug]}`);
  const { getCategory, productsIn } = await getCatalog();
  const c = getCategory(slug);
  if (!c) notFound();
  const list = productsIn(slug);
  return (
    <>
      <JsonLd data={[breadcrumbLd([["Home", "/"], ["Sarees", "/collections"], [c.name, `/collections/${c.slug}`]]), ...(list.length ? [itemListLd(`${c.name} sarees`, list)] : [])]} />
      <CollectionView key={slug} slug={slug} />
    </>
  );
}

export default function CategoryPage({ params }) {
  return (
    <Suspense fallback={<div className="min-h-screen pt-[var(--header-h)]" />}>
      <Content params={params} />
    </Suspense>
  );
}
