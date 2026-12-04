import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getProduct, PRODUCTS } from "@/lib/products";
import ProductView from "@/components/product/ProductView";

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = getProduct(slug);
  if (!p) return {};
  return {
    title: `${p.name} — ${p.color} ${p.fabricType} Saree`,
    description: p.description,
    openGraph: { images: [p.hanger] },
  };
}

async function ProductContent({ params }) {
  const { slug } = await params;
  const p = getProduct(slug);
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
