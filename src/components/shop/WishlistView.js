"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useStore } from "@/components/providers/StoreProvider";
import ProductCard from "@/components/product/ProductCard";
import { LineReveal } from "@/components/ui/Reveal";
import { useCatalog } from "@/components/providers/CatalogProvider";

export default function WishlistView() {
  const { getProduct } = useCatalog();
  const { wishlist, hydrated, addToCart } = useStore();
  const items = wishlist.map(getProduct).filter(Boolean);

  return (
    <div className="mx-auto max-w-[1500px] px-5 pb-24 pt-[calc(var(--header-h)+48px)] sm:px-10">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow">Saved for later</p>
          <LineReveal as="h1" lines={["Your wishlist"]} className="mt-3 font-display text-5xl text-maroon sm:text-7xl" />
        </div>
        {hydrated && items.length > 1 ? (
          <button type="button" onClick={(e) => items.forEach((p, i) => addToCart(p.slug, 1, { fromEl: i === 0 ? e.currentTarget : undefined, toast: i === 0 }))} className="btn-primary">
            Add all to bag
          </button>
        ) : null}
      </div>
      {!hydrated ? (
        <div className="mt-12 h-64 animate-pulse rounded-[28px] bg-ivory" />
      ) : items.length ? (
        <motion.div layout className="mt-12 grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {items.map((p, i) => (
              <ProductCard key={p.slug} p={p} index={i} />
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <div className="mt-12 rounded-[32px] bg-ivory p-12 text-center sm:p-20">
          <p className="font-display text-4xl italic text-maroon sm:text-5xl">Nothing saved yet.</p>
          <p className="mx-auto mt-4 max-w-md text-ink-60">Tap the heart on any saree to keep it here. Your wishlist stays on this device.</p>
          <Link href="/collections" className="btn-primary mt-8">
            Explore sarees
          </Link>
        </div>
      )}
    </div>
  );
}
