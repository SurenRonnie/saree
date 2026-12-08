"use client";

import Link from "next/link";
import SareeRail from "@/components/product/SareeRail";
import { useCatalog } from "@/components/providers/CatalogProvider";
export default function RailSection() {
  const { PRODUCTS } = useCatalog();
  return (
    <section className="bg-ivory">
      <SareeRail
        products={PRODUCTS.filter((p) => p.kind === "hanger")}
        mode="pinned"
        className="md:flex md:flex-col md:justify-center"
        header={
          <div className="mx-auto flex w-full max-w-[1500px] flex-col justify-between gap-4 px-5 pt-24 sm:flex-row sm:items-end sm:px-10 md:pt-[calc(var(--header-h)+10px)]">
            <div>
              <p className="eyebrow">The Silk Rail</p>
              <h2 className="mt-3 font-display text-5xl leading-[1.02] text-maroon sm:text-7xl">
                Six yards, <em className="text-gold-600">hung right.</em>
              </h2>
            </div>
            <div className="max-w-sm">
              <p className="text-sm text-ink-60">Scroll or drag along the rail. Hover to lift a saree off the rail, tap to see it up close.</p>
              <Link href="/collections" className="link-underline mt-3 inline-block text-[11px] font-semibold uppercase tracking-[0.22em] text-maroon">
                Browse all as a rail →
              </Link>
            </div>
          </div>
        }
      />
    </section>
  );
}
