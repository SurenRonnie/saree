import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/store-data";
import ProductView from "@/components/product/ProductView";

export async function generateStaticParams() {
  const { PRODUCTS } = await getCatalog();
  // at least one param keeps the route prerenderable even when the catalogue is empty
  return PRODUCTS.length ? PRODUCTS.map((p) => ({ slug: p.slug })) : [{ slug: "__none" }];
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = (await getCatalog()).getProduct(slug);
  if (!p) return {};
  return {
    title: p.seoTitle || `${p.name} — ${[p.color, p.fabricType].filter(Boolean).join(" ")} Saree`,
    description: p.seoDesc || p.shortDescription || p.description.slice(0, 160),
    openGraph: { images: [p.hanger] },
  };
}

async function ProductContent({ params }) {
  const { slug } = await params;
  const p = (await getCatalog()).getProduct(slug);
  if (!p) notFound();
  return <ProductView key={p.slug} initial={p} />;
}

function ProductSkeleton() {
  return (
    <div className="mx-auto grid max-w-[1400px] gap-10 px-5 pt-[calc(var(--header-h)+48px)] sm:px-10 lg:grid-cols-12">
      <div className="aspect-square animate-pulse rounded-[28px] bg-ivory lg:col-span-7" />
      <div className="space-y-4 lg:col-span-5">
        <div className="h-3 w-40 rounded bg-ivory" />
        <div className="h-14 w-3/4 rounded bg-ivory" />
        <div className="h-8 w-1/3 rounded bg-ivory" />
      </div>
    </div>
  );
}

export default function ProductPage({ params }) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}
