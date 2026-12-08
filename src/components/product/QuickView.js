"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useStore } from "@/components/providers/StoreProvider";
import { useLenis } from "@/components/providers/SmoothScroll";
import { discountPct, formatINR } from "@/lib/format";
import { useCatalog } from "@/components/providers/CatalogProvider";
export default function QuickView() {
  const { familyOf } = useCatalog();
  const { quickView, setQuickView, addToCart, toggleWish, wishlist } = useStore();
  const lenis = useLenis();
  const [view, setView] = useState("hanger");
  const [active, setActive] = useState(null);
  const imgRef = useRef(null);
  const p = active || quickView;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset local view whenever a new product opens
    setActive(null);
    setView("hanger");
  }, [quickView]);

  useEffect(() => {
    if (!lenis) return;
    if (quickView) lenis.stop();
    else lenis.start();
  }, [quickView, lenis]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setQuickView(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setQuickView]);

  return (
    <AnimatePresence>
      {quickView && p ? (
        <motion.div
          className="fixed inset-0 z-[97] flex items-center justify-center p-3 sm:p-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          data-lenis-prevent
        >
          <div className="absolute inset-0 bg-ink/35 backdrop-blur-md" onClick={() => setQuickView(null)} />
          <motion.div
            initial={{ y: 60, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="relative grid max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-[28px] bg-paper shadow-2xl md:grid-cols-2 md:overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-label={p.name}
          >
            <button
              type="button"
              onClick={() => setQuickView(null)}
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-maroon shadow ring-1 ring-black/5 backdrop-blur hover:bg-maroon hover:text-ivory"
              aria-label="Close"
            >
              ✕
            </button>
            <div className="relative min-h-[420px] bg-ivory md:min-h-[560px]">
              <div className="absolute left-1/2 top-7 h-[3px] w-[70%] -translate-x-1/2 rounded-full bg-gradient-to-r from-gold-600 via-[#f2dea6] to-gold-600" />
              <AnimatePresence mode="wait">
                {view === "hanger" ? (
                  <motion.div
                    key={p.slug + "h"}
                    initial={{ opacity: 0, rotate: -3, y: -10 }}
                    animate={{ opacity: 1, rotate: 0, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-x-8 bottom-6 top-6 origin-top"
                  >
                    <Image ref={imgRef} src={p.hanger} alt={p.name} fill sizes="(max-width:768px) 90vw, 480px" className={p.kind === "photo" ? "rounded-2xl object-cover" : "object-contain object-top drop-shadow-[0_24px_30px_rgba(80,15,36,.22)]"} style={{ objectPosition: p.focus }} />
                  </motion.div>
                ) : (
                  <motion.div key={p.slug + "f"} initial={{ opacity: 0, scale: 1.15 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.9 }} className="absolute inset-0">
                    <Image src={p.fabric.body} alt={`${p.name} fabric close-up`} fill sizes="480px" className="object-cover" />
                  </motion.div>
                )}
              </AnimatePresence>
              <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1 rounded-full bg-white/80 p-1 text-[10px] font-semibold uppercase tracking-[0.18em] backdrop-blur">
                {[
                  ["hanger", "Saree"],
                  ["fabric", "Weave"],
                ].map(([k, l]) => (
                  <button key={k} type="button" onClick={() => setView(k)} className={`rounded-full px-4 py-2 transition ${view === k ? "bg-maroon text-ivory" : "text-ink-60"}`}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col p-7 sm:p-10">
              <p className="eyebrow">{p.fabricType}</p>
              <h3 className="mt-3 font-display text-4xl leading-[1.05] text-maroon">{p.name}</h3>
              <div className="mt-4 flex items-baseline gap-3">
                <span className="text-2xl font-semibold">{formatINR(p.price)}</span>
                <span className="text-sm text-ink-60 line-through">{formatINR(p.mrp)}</span>
                <span className="text-sm font-semibold text-emerald">{discountPct(p.price, p.mrp)}% off</span>
              </div>
              <p className="mt-1 text-xs text-ink-60">Inclusive of all taxes · Cash on Delivery available</p>
              <p className="mt-5 text-sm leading-relaxed text-ink-60">{p.description}</p>
              <div className="mt-6">
                <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-ink-60">
                  Colour — <span className="text-maroon">{p.color}</span>
                </p>
                <div className="mt-3 flex gap-2.5">
                  {familyOf(p).map((f) => (
                    <button
                      key={f.slug}
                      type="button"
                      onClick={() => setActive(f)}
                      aria-label={f.color}
                      title={f.color}
                      className={`h-9 w-9 rounded-full ring-offset-2 ring-offset-paper transition hover:scale-110 ${f.slug === p.slug ? "ring-2 ring-maroon" : "ring-1 ring-black/10"}`}
                      style={{ background: `radial-gradient(circle at 30% 30%, #fff8 0, transparent 45%), ${f.hex}` }}
                    />
                  ))}
                </div>
              </div>
              <dl className="mt-6 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-white p-3 ring-1 ring-line">
                  <dt className="text-ink-60">Zari</dt>
                  <dd className="mt-0.5 font-medium text-ink">{p.zari}</dd>
                </div>
                <div className="rounded-xl bg-white p-3 ring-1 ring-line">
                  <dt className="text-ink-60">Length</dt>
                  <dd className="mt-0.5 font-medium text-ink">{p.length}</dd>
                </div>
              </dl>
              <div className="mt-auto flex gap-3 pt-8">
                <button type="button" className="btn-primary flex-1" onClick={(e) => addToCart(p.slug, 1, { fromEl: e.currentTarget })}>
                  Add to bag
                </button>
                <button
                  type="button"
                  onClick={() => toggleWish(p.slug)}
                  aria-label="Wishlist"
                  className={`flex h-[50px] w-[50px] items-center justify-center rounded-full border transition ${wishlist.includes(p.slug) ? "border-maroon bg-maroon text-ivory" : "border-maroon/30 text-maroon hover:bg-maroon/5"}`}
                >
                  ♥
                </button>
              </div>
              <Link href={`/product/${p.slug}`} onClick={() => setQuickView(null)} className="mt-4 text-center text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-600 link-underline self-center">
                Open in 3D Saree Studio →
              </Link>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
