"use client";

import { useState } from "react";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useStore } from "@/components/providers/StoreProvider";
import { FreeShippingMeter, QtyStepper } from "@/components/layout/CartDrawer";
import ProductCard from "@/components/product/ProductCard";
import { formatINR } from "@/lib/format";
import { LineReveal } from "@/components/ui/Reveal";
import { useCatalog } from "@/components/providers/CatalogProvider";

/** Apply / remove a coupon code for the current bag. */
export function CouponBox() {
  const { coupon, applyCoupon, removeCoupon, totals } = useStore();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const apply = async (e) => {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    setMsg("");
    try {
      await applyCoupon(code.trim().toUpperCase());
      setCode("");
    } catch (err) {
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  };
  if (coupon)
    return (
      <div className="flex items-center justify-between gap-3 rounded-[22px] bg-emerald/5 p-5 ring-1 ring-emerald/30">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald">{coupon.code} applied</p>
          <p className="mt-1 text-xs text-ink-60">{totals.discount ? `You save ${formatINR(totals.discount)}` : coupon.description || "Not valid for this bag total"}</p>
        </div>
        <button type="button" onClick={removeCoupon} className="text-[11px] font-semibold uppercase tracking-[0.18em] text-maroon hover:underline">
          Remove
        </button>
      </div>
    );
  return (
    <div className="rounded-[22px] bg-white p-5 ring-1 ring-line">
      <div className="flex gap-2">
        <input className="field flex-1 !py-2.5 uppercase" placeholder="Coupon code" value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => e.key === "Enter" && apply(e)} aria-label="Coupon code" />
        <button type="button" onClick={apply} disabled={busy} className="btn-ghost !px-5">
          {busy ? "…" : "Apply"}
        </button>
      </div>
      {msg ? <p className="mt-2 text-xs text-maroon">{msg}</p> : null}
    </div>
  );
}

export function OrderSummary({ totals, children, compact }) {
  const rows = [
    ["Bag total (MRP)", formatINR(totals.mrp)],
    ["Handloom savings", `− ${formatINR(totals.mrp - totals.subtotal)}`, "text-emerald"],
    ...(totals.discount ? [[`Coupon ${totals.coupon}`, `− ${formatINR(totals.discount)}`, "text-emerald"]] : []),
    ["Insured shipping", totals.shipping ? formatINR(totals.shipping) : "Free", totals.shipping ? "" : "text-emerald"],
    ["Cash on Delivery fee", totals.cod ? formatINR(totals.cod) : "Free", totals.cod ? "" : "text-emerald"],
  ];
  return (
    <div className={`rounded-[28px] bg-white ring-1 ring-line ${compact ? "p-6" : "p-8"}`}>
      <p className="eyebrow">Order summary</p>
      <dl className="mt-5 space-y-3 text-sm">
        {rows.map(([k, v, c]) => (
          <div key={k} className="flex justify-between">
            <dt className="text-ink-60">{k}</dt>
            <dd className={`tabular-nums ${c || ""}`}>{v}</dd>
          </div>
        ))}
      </dl>
      <div className="zari-rule my-5" />
      <div className="flex items-baseline justify-between">
        <span className="font-display text-2xl text-maroon">To pay on delivery</span>
        <motion.span key={totals.total} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="font-display text-3xl tabular-nums text-maroon">
          {formatINR(totals.total)}
        </motion.span>
      </div>
      <p className="mt-1 text-right text-[11px] text-ink-60">Inclusive of all taxes</p>
      {children}
    </div>
  );
}

const trustFor = (SITE) => [
  ["Cash on Delivery", "Pay only when the saree is in your hands"],
  [`${SITE.returnDays}-day easy returns`, "Free pickup from your doorstep"],
  ["Silk Mark certified", "Every silk saree, tested & tagged"],
];

export default function CartView() {
  const { PRODUCTS, SITE } = useCatalog();
  const TRUST = trustFor(SITE);
  const { lines, totals, updateQty, removeFromCart, toggleWish, hydrated } = useStore();
  const inBag = new Set(lines.map((l) => l.slug));
  const suggestions = PRODUCTS.filter((p) => !inBag.has(p.slug)).slice(0, 4);

  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-24 pt-[calc(var(--header-h)+48px)] sm:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Your bag</p>
          <LineReveal as="h1" lines={["Chosen with care"]} className="mt-3 font-display text-5xl text-maroon sm:text-7xl" />
        </div>
        {hydrated && lines.length ? <p className="text-sm text-ink-60">{totals.count} {totals.count === 1 ? "saree" : "sarees"}</p> : null}
      </div>

      {!hydrated ? (
        <div className="mt-12 h-64 animate-pulse rounded-[28px] bg-ivory" />
      ) : lines.length === 0 ? (
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="mt-12 grid items-center gap-10 rounded-[32px] bg-ivory p-10 md:grid-cols-2 md:p-16">
          <div>
            <p className="font-display text-4xl italic text-maroon sm:text-5xl">Your bag is waiting for its first six yards.</p>
            <p className="mt-4 max-w-md text-ink-60">Walk the silk rail, feel the weave in our 3D studio, and pay only when it reaches you.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/collections" className="btn-primary">
                Explore sarees
              </Link>
              <Link href="/wishlist" className="btn-ghost">
                View wishlist
              </Link>
            </div>
          </div>
          <div className="relative mx-auto h-[320px] w-[220px]">
            <div className="absolute inset-x-0 top-0 h-[3px] rounded-full bg-gradient-to-r from-gold-600 via-[#f2dea6] to-gold-600" />
            <motion.div initial={{ rotate: 8 }} animate={{ rotate: [8, -4, 2, 0] }} transition={{ duration: 2.4, ease: "easeOut" }} className="absolute inset-0 origin-top">
              <Image src={PRODUCTS[0].hanger} alt="" fill sizes="220px" className="object-contain object-top" />
            </motion.div>
          </div>
        </motion.div>
      ) : (
        <div className="mt-12 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="mb-6 rounded-2xl bg-ivory p-5">
              <FreeShippingMeter subtotal={totals.subtotal} />
            </div>
            <ul className="divide-y divide-line border-y border-line">
              <AnimatePresence initial={false}>
                {lines.map((l) => (
                  <motion.li
                    key={l.slug}
                    layout
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0, x: -40 }}
                    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="flex gap-5 py-6 sm:gap-8">
                      <Link href={`/product/${l.slug}`} className="group relative h-40 w-28 shrink-0 overflow-hidden rounded-2xl bg-ivory sm:h-48 sm:w-36">
                        <div className="absolute inset-x-3 top-2 h-[2px] rounded-full bg-gold/70" />
                        <Image src={l.product.hanger} alt={l.product.name} fill sizes="144px" className="object-contain object-top p-2 transition duration-700 group-hover:rotate-2" />
                      </Link>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <Link href={`/product/${l.slug}`} className="font-display text-2xl leading-tight text-maroon hover:text-gold-600 sm:text-3xl">
                              {l.product.name}
                            </Link>
                            <p className="mt-1 text-xs text-ink-60">
                              <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full align-middle ring-1 ring-black/10" style={{ background: l.product.hex }} />
                              {l.product.color} · {l.product.fabricType} · {l.product.length}
                            </p>
                            <p className="mt-1 text-xs text-ink-60">Blouse piece: {l.blouse === "unstitched" ? "Unstitched, included" : l.blouse}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold tabular-nums">{formatINR(l.lineTotal)}</p>
                            <p className="text-xs text-ink-60 line-through tabular-nums">{formatINR(l.lineMrp)}</p>
                          </div>
                        </div>
                        <div className="mt-auto flex flex-wrap items-center gap-4 pt-4">
                          <QtyStepper value={l.qty} onChange={(q) => updateQty(l.slug, q)} small />
                          <button
                            type="button"
                            onClick={() => {
                              toggleWish(l.slug);
                              removeFromCart(l.slug);
                            }}
                            className="link-underline text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-60 hover:text-maroon"
                          >
                            Move to wishlist
                          </button>
                          <button type="button" onClick={() => removeFromCart(l.slug)} className="link-underline text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-60 hover:text-maroon">
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {TRUST.map(([t, d]) => (
                <div key={t} className="rounded-2xl bg-ivory p-5">
                  <p className="font-display text-xl text-maroon">{t}</p>
                  <p className="mt-1 text-xs text-ink-60">{d}</p>
                </div>
              ))}
            </div>
          </div>
          <aside className="lg:col-span-4">
            <div className="lg:sticky lg:top-[calc(var(--header-h)+20px)]">
              <CouponBox />
              <OrderSummary totals={totals}>
                <Link href="/checkout" className="btn-primary mt-6 w-full justify-center">
                  Checkout · Cash on Delivery
                </Link>
                <Link href="/collections" className="mt-4 block text-center text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-600 hover:text-maroon">
                  Continue shopping
                </Link>
                <div className="mt-6 flex items-center gap-3 rounded-2xl bg-ivory p-4 text-xs text-ink-60">
                  <span className="text-lg text-gold">✦</span>
                  UPI and card payments are coming soon. For now, every order is Cash on Delivery.
                </div>
              </OrderSummary>
            </div>
          </aside>
        </div>
      )}

      {hydrated && suggestions.length ? (
        <section className="mt-24">
          <div className="mb-10 border-t border-line pt-14">
            <p className="eyebrow">Complete the trousseau</p>
            <h2 className="mt-3 font-display text-4xl text-maroon sm:text-5xl">You may also love</h2>
          </div>
          <div className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-4">
            {suggestions.map((p, i) => (
              <ProductCard key={p.slug} p={p} index={i} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
