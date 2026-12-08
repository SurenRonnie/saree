"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { formatINR } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProvider";
import { useCatalog } from "@/components/providers/CatalogProvider";

export default function ShadeSelector() {
  const { PRODUCTS: ALL, getCategory } = useCatalog();
  const PRODUCTS = ALL.filter((p) => p.kind === "hanger");
  const [i, setI] = useState(0);
  const p = PRODUCTS[i];
  const { addToCart } = useStore();

  return (
    <section className="relative overflow-hidden py-28 sm:py-36">
      <motion.div className="absolute inset-0" animate={{ backgroundColor: p.hex }} transition={{ duration: 1.2 }} style={{ opacity: 0.09 }} />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,var(--color-paper)_75%)]" />
      <div className="relative mx-auto grid max-w-[1400px] items-center gap-12 px-5 sm:px-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="eyebrow">Choose your shade</p>
          <h2 className="mt-4 font-display text-5xl leading-[1.02] text-maroon sm:text-6xl">
            Eight colours, <em className="text-gold-600">one</em> that is yours
          </h2>
          <AnimatePresence mode="wait">
            <motion.div key={p.slug} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.5 }} className="mt-10">
              <p className="text-[10px] uppercase tracking-[0.3em] text-ink-60">{getCategory(p.category).name}</p>
              <p className="mt-2 font-display text-4xl text-maroon">{p.color}</p>
              <p className="mt-1 text-sm text-ink-60">
                {p.name} · {formatINR(p.price)}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href={`/product/${p.slug}`} className="btn-primary">
                  View in 3D studio
                </Link>
                <button type="button" className="btn-ghost" onClick={(e) => addToCart(p.slug, 1, { fromEl: e.currentTarget })}>
                  Add to bag
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="relative flex h-[620px] items-start justify-center lg:col-span-5">
          <div className="absolute left-1/2 top-4 h-[7px] w-[78%] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#f7e5b3] via-[#c9a253] to-[#8d6a2a] shadow-[0_10px_14px_-6px_rgba(80,15,36,.45)]" />
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={p.slug}
              className="absolute top-0 h-[600px] w-[245px] origin-[50%_12px]"
              initial={{ y: -70, opacity: 0, rotate: -9 }}
              animate={{ y: 0, opacity: 1, rotate: [-9, 6, -3.5, 1.8, -0.8, 0] }}
              exit={{ y: -60, opacity: 0, rotate: 4, transition: { duration: 0.45 } }}
              transition={{ duration: 2.2, ease: "easeOut", opacity: { duration: 0.5 }, y: { duration: 0.8, ease: [0.22, 1, 0.36, 1] } }}
            >
              <Image src={p.hanger} alt={p.name} fill sizes="245px" className="object-contain object-top drop-shadow-[0_30px_28px_rgba(80,15,36,.28)]" />
            </motion.div>
          </AnimatePresence>
          <div className="absolute bottom-0 h-4 w-48 rounded-[50%] bg-maroon/15 blur-lg" />
        </div>

        <div className="lg:col-span-3">
          <div className="grid grid-cols-4 gap-3 lg:grid-cols-2">
            {PRODUCTS.map((x, k) => (
              <button
                key={x.slug}
                type="button"
                onClick={() => setI(k)}
                onMouseEnter={() => setI(k)}
                className={`group relative aspect-square overflow-hidden rounded-2xl transition-all duration-500 ${k === i ? "ring-2 ring-maroon ring-offset-4 ring-offset-paper" : "ring-1 ring-line hover:-translate-y-1"}`}
                aria-label={x.color}
              >
                <Image src={x.fabric.body} alt="" fill sizes="120px" className="object-cover transition-transform duration-700 group-hover:scale-125" />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-2 pb-1.5 pt-4 text-left text-[9px] font-semibold uppercase tracking-[0.12em] text-white">
                  {x.color}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
