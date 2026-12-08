"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { useRoutePath } from "@/components/providers/RoutePath";
import { AnimatePresence, motion } from "motion/react";
import { useStore } from "@/components/providers/StoreProvider";
import { useLenis } from "@/components/providers/SmoothScroll";
import { formatINR } from "@/lib/format";
import { useCatalog } from "@/components/providers/CatalogProvider";
export function QtyStepper({ value, onChange, small }) {
  return (
    <div className={`inline-flex items-center rounded-full border border-line bg-white ${small ? "h-8" : "h-11"}`}>
      <button type="button" aria-label="Decrease" onClick={() => onChange(value - 1)} className="h-full px-3 text-maroon transition hover:text-gold-600">
        −
      </button>
      <span className="w-6 text-center text-sm tabular-nums">{value}</span>
      <button type="button" aria-label="Increase" onClick={() => onChange(value + 1)} className="h-full px-3 text-maroon transition hover:text-gold-600">
        +
      </button>
    </div>
  );
}

export function FreeShippingMeter({ subtotal }) {
  const { SITE } = useCatalog();
  const left = Math.max(0, SITE.freeShippingAbove - subtotal);
  const pct = Math.min(100, (subtotal / SITE.freeShippingAbove) * 100);
  return (
    <div>
      <p className="text-xs text-ink-60">
        {left > 0 ? (
          <>
            Add <span className="font-semibold text-maroon">{formatINR(left)}</span> more for free insured shipping
          </>
        ) : (
          <span className="font-semibold text-emerald">✦ Free insured shipping unlocked</span>
        )}
      </p>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-gold-100">
        <motion.div className="h-full rounded-full bg-gradient-to-r from-gold-600 to-gold" initial={false} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} />
      </div>
    </div>
  );
}

export default function CartDrawer() {
  const { drawerOpen, setDrawerOpen, lines, totals, updateQty, removeFromCart } = useStore();
  const lenis = useLenis();
  const pathname = useRoutePath();

  useEffect(() => {
    if (pathname) setDrawerOpen(false);
  }, [pathname, setDrawerOpen]);

  useEffect(() => {
    if (!lenis) return;
    if (drawerOpen) lenis.stop();
    else lenis.start();
  }, [drawerOpen, lenis]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setDrawerOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setDrawerOpen]);

  return (
    <AnimatePresence>
      {drawerOpen ? (
        <>
          <motion.div
            className="fixed inset-0 z-[95] bg-ink/30 backdrop-blur-[3px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDrawerOpen(false)}
          />
          <motion.aside
            className="fixed inset-y-0 right-0 z-[96] flex w-full max-w-[460px] flex-col bg-paper shadow-2xl"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.75, ease: [0.76, 0, 0.24, 1] }}
            data-lenis-prevent
            aria-label="Shopping bag"
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-5">
              <div>
                <p className="font-display text-3xl text-maroon">Your bag</p>
                <p className="text-xs text-ink-60">{totals.count} {totals.count === 1 ? "saree" : "sarees"}</p>
              </div>
              <button type="button" onClick={() => setDrawerOpen(false)} className="rounded-full p-2 text-xs uppercase tracking-[0.25em] text-maroon hover:bg-maroon/5">
                Close ✕
              </button>
            </div>
            <div className="px-6 pt-4">
              <FreeShippingMeter subtotal={totals.subtotal} />
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {lines.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <p className="font-display text-3xl italic text-maroon">Your bag is waiting</p>
                  <p className="mt-2 max-w-xs text-sm text-ink-60">Every heirloom begins with a single drape. Let us help you find yours.</p>
                  <Link href="/collections" className="btn-primary mt-6">
                    Explore sarees
                  </Link>
                </div>
              ) : (
                <ul className="space-y-4">
                  <AnimatePresence initial={false}>
                    {lines.map((l) => (
                      <motion.li
                        key={l.slug}
                        layout
                        initial={{ opacity: 0, x: 30 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 60, height: 0, marginTop: 0 }}
                        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                        className="flex gap-4 rounded-2xl bg-white p-3 ring-1 ring-line"
                      >
                        <Link href={`/product/${l.slug}`} className="relative h-32 w-24 shrink-0 overflow-hidden rounded-xl bg-ivory">
                          <Image src={l.product.hanger} alt={l.product.name} fill sizes="96px" className="object-contain p-1.5" />
                        </Link>
                        <div className="flex flex-1 flex-col">
                          <Link href={`/product/${l.slug}`} className="font-display text-lg leading-tight text-maroon">
                            {l.product.name}
                          </Link>
                          <p className="text-xs text-ink-60">
                            {l.product.color} · {l.product.fabricType}
                          </p>
                          <div className="mt-auto flex items-end justify-between">
                            <QtyStepper small value={l.qty} onChange={(q) => updateQty(l.slug, q)} />
                            <div className="text-right">
                              <p className="text-sm font-semibold">{formatINR(l.lineTotal)}</p>
                              <button type="button" onClick={() => removeFromCart(l.slug)} className="text-[10px] uppercase tracking-[0.2em] text-ink-60 hover:text-maroon">
                                Remove
                              </button>
                            </div>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>
            {lines.length ? (
              <div className="border-t border-line bg-white/60 px-6 py-5">
                <div className="flex justify-between text-sm">
                  <span className="text-ink-60">Subtotal</span>
                  <span className="font-semibold">{formatINR(totals.subtotal)}</span>
                </div>
                {totals.savings > 0 ? (
                  <div className="mt-1 flex justify-between text-sm text-emerald">
                    <span>You save</span>
                    <span>{formatINR(totals.savings)}</span>
                  </div>
                ) : null}
                <p className="mt-2 flex items-center gap-2 text-xs text-ink-60">
                  <span className="rounded-full bg-gold-100 px-2 py-0.5 font-semibold text-gold-600">COD</span>
                  Pay in cash when your saree arrives
                </p>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <Link href="/cart" className="btn-ghost">
                    View bag
                  </Link>
                  <Link href="/checkout" className="btn-primary">
                    Checkout
                  </Link>
                </div>
              </div>
            ) : null}
          </motion.aside>
        </>
      ) : null}
    </AnimatePresence>
  );
}
