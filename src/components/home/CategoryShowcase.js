"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { LineReveal } from "@/components/ui/Reveal";
import { useCatalog } from "@/components/providers/CatalogProvider";

export default function CategoryShowcase() {
  const { CATEGORIES, categoryCount } = useCatalog();
  const [active, setActive] = useState(0);
  const [hovering, setHovering] = useState(false);
  const listRef = useRef(null);
  const cat = CATEGORIES[active];

  // auto-cycle while the visitor is not hovering — keeps the section alive
  useEffect(() => {
    if (hovering) return;
    const id = setInterval(() => setActive((a) => (a + 1) % CATEGORIES.length), 3600);
    return () => clearInterval(id);
  }, [hovering]);


  return (
    <section className="relative bg-paper py-28 sm:py-36">
      <div className="mx-auto max-w-[1500px] px-5 sm:px-10">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow">Discover the collection</p>
            <LineReveal lines={["Every weave,", "worn the way it should be"]} className="mt-4 font-display text-5xl leading-[1.02] text-maroon sm:text-7xl" />
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-ink-60">
            Hover a weave to see it draped. Six families of sarees, each from the region and the hands that perfected it.
          </p>
        </div>

        <div className="mt-16 grid gap-10 lg:grid-cols-12">
          {/* list */}
          <div
            ref={listRef}
            className="relative lg:col-span-6"
            onMouseEnter={() => setHovering(true)}
            onMouseLeave={() => setHovering(false)}
          >
            <ul className="border-t border-line">
              {CATEGORIES.map((c, i) => (
                <li key={c.slug} className="border-b border-line">
                  <Link
                    href={`/collections/${c.slug}`}
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    className="group relative flex items-center gap-5 py-6 sm:py-7"
                   
                  >
                    <span className={`w-8 text-xs tabular-nums transition-colors duration-500 ${active === i ? "text-gold-600" : "text-ink-60/50"}`}>
                      0{i + 1}
                    </span>
                    <span className="relative flex-1 overflow-hidden">
                      <span
                        className={`block font-display text-4xl leading-none transition-all duration-700 ease-[cubic-bezier(.22,1,.36,1)] sm:text-[3.4rem] ${
                          active === i ? "translate-x-4 italic text-maroon" : "text-ink/75"
                        }`}
                      >
                        {c.name}
                      </span>
                    </span>
                    <span className={`hidden text-sm text-ink-60 transition-opacity duration-500 sm:block ${active === i ? "opacity-100" : "opacity-40"}`}>
                      {c.native}
                    </span>
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-full border text-maroon transition-all duration-500 ${
                        active === i ? "rotate-0 border-maroon bg-maroon text-ivory" : "-rotate-45 border-line"
                      }`}
                    >
                      →
                    </span>
                    <span
                      className={`absolute bottom-0 left-0 h-px bg-gradient-to-r from-gold-600 via-gold to-transparent transition-all duration-700 ${active === i ? "w-full" : "w-0"}`}
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* big image */}
          <div className="lg:col-span-6">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[28px] bg-ivory lg:sticky lg:top-28">
              <AnimatePresence initial={false}>
                <motion.div
                  key={cat.slug}
                  className="absolute inset-0"
                  initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
                  animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
                  exit={{ clipPath: "inset(0% 0% 0% 0%)", opacity: 0.999 }}
                  transition={{ duration: 1.1, ease: [0.76, 0, 0.24, 1] }}
                >
                  <motion.div className="absolute inset-0" initial={{ scale: 1.25 }} animate={{ scale: 1 }} transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}>
                    <Image src={cat.image} alt={`Woman wearing a ${cat.name} saree`} fill sizes="(max-width:1024px) 90vw, 680px" className="object-cover" style={{ objectPosition: cat.focus }} />
                  </motion.div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent" />
                </motion.div>
              </AnimatePresence>
              <div className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-6 p-7 text-ivory sm:p-9">
                <AnimatePresence mode="wait">
                  <motion.div key={cat.slug} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.5 }}>
                    <p className="text-[10px] uppercase tracking-[0.35em] text-gold-100">{categoryCount(cat.slug)} sarees · <span className="text-xs normal-case tracking-normal">{cat.native}</span></p>
                    <p className="mt-2 font-display text-4xl sm:text-5xl">{cat.name}</p>
                    <p className="mt-2 max-w-sm text-sm text-ivory/85">{cat.blurb}</p>
                  </motion.div>
                </AnimatePresence>
                <Link href={`/collections/${cat.slug}`} className="shrink-0 rounded-full bg-white/90 px-5 py-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-maroon backdrop-blur transition hover:bg-gold hover:text-ink">
                  Shop
                </Link>
              </div>
              {/* progress ticks */}
              <div className="absolute left-7 right-7 top-6 z-10 flex gap-1.5">
                {CATEGORIES.map((c, i) => (
                  <span key={c.slug} className="h-[2px] flex-1 overflow-hidden rounded-full bg-white/30">
                    <span className={`block h-full bg-white transition-all ${i === active ? (hovering ? "w-full duration-300" : "w-full duration-[3600ms] ease-linear") : i < active ? "w-full" : "w-0 duration-0"}`} />
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
