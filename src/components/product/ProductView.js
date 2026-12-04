"use client";

import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useStore } from "@/components/providers/StoreProvider";
import { discountPct, formatINR } from "@/lib/format";
import { familyOf, getCategory, PRODUCTS } from "@/lib/products";
import { labelOf } from "@/lib/taxonomy";
import ProductCard from "./ProductCard";
import { SITE } from "@/lib/site";
import Loupe from "./Loupe";
import PincodeCheck from "./PincodeCheck";
import { QtyStepper } from "@/components/layout/CartDrawer";
import SareeRail from "./SareeRail";
import Reveal from "@/components/ui/Reveal";

const SareeStudio = dynamic(() => import("@/components/three/SareeStudio"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[82vh] min-h-[600px] items-center justify-center rounded-[28px] bg-[#f3ece0]">
      <p className="font-display text-2xl italic text-maroon">Preparing the studio…</p>
    </div>
  ),
});

function Stars({ value }) {
  return (
    <span className="relative inline-block text-[13px] leading-none tracking-[2px] text-gold/30">
      ★★★★★
      <span className="absolute inset-0 overflow-hidden text-gold" style={{ width: `${(value / 5) * 100}%` }}>
        ★★★★★
      </span>
    </span>
  );
}

function Accordion({ title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-line">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between py-4 text-left">
        <span className="font-display text-xl text-maroon">{title}</span>
        <span className={`text-gold-600 transition-transform duration-500 ${open ? "rotate-45" : ""}`}>+</span>
      </button>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
            <div className="pb-5 text-sm leading-relaxed text-ink-60">{children}</div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

const VIEWS = [
  { id: "hanger", label: "Saree" },
  { id: "weave", label: "Weave" },
  { id: "border", label: "Border" },
];

export default function ProductView({ initial }) {
  const router = useRouter();
  const [p, setP] = useState(initial);
  const [view, setView] = useState("hanger");
  const [qty, setQty] = useState(1);
  const { addToCart, toggleWish, wishlist } = useStore();
  const family = familyOf(initial);
  const cat = getCategory(p.type[0]) || getCategory(p.category);
  const addBtn = useRef(null);
  const studioRef = useRef(null);
  const [showBar, setShowBar] = useState(false);

  const select = (f) => {
    setP(f);
    window.history.replaceState(null, "", `/product/${f.slug}`);
  };

  useEffect(() => {
    const el = addBtn.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const related = PRODUCTS.filter((x) => x.slug !== p.slug && x.kind === "hanger");
  const similar = PRODUCTS.filter((x) => x.slug !== p.slug)
    .map((x) => ({ x, s: x.type.filter((t) => p.type.includes(t)).length * 3 + x.occasion.filter((o) => p.occasion.includes(o)).length + (x.colour === p.colour ? 2 : 0) + x.material.filter((m) => p.material.includes(m)).length * 2 }))
    .sort((a, b) => b.s - a.s)
    .slice(0, 8)
    .map(({ x }) => x);
  const link = (slug) => (
    <Link key={slug} href={`/collections/${slug}`} className="text-maroon underline decoration-gold/50 underline-offset-4 hover:decoration-maroon">
      {labelOf(slug)}
    </Link>
  );
  const joinLinks = (slugs) => slugs.map((s, i) => [i ? <span key={s + "c"}>, </span> : null, link(s)]);
  const specs = [
    ["Saree type", joinLinks(p.type)],
    ["Fabric", <>{p.fabricType} ({joinLinks(p.material)})</>],
    ["Occasion", joinLinks(p.occasion)],
    ["Colour", <>{p.color} · {link(p.colour)}</>],
    ["Collection", joinLinks(p.collection)],
    ["Pattern", p.pattern],
    ["Border", p.border],
    ["Weaving method", p.weaving],
    ["Embellishment", p.embellishment],
    ["Zari", p.zari],
    ["Weave", p.weave],
    ["Length", p.length],
    ["Blouse piece", p.blouse ? "Included (unstitched)" : "Not included"],
    ["Weight", p.weight],
    ["Availability", p.ships],
    ["SKU", p.sku],
  ];
  const wished = wishlist.includes(p.slug);

  return (
    <div className="pt-[calc(var(--header-h)+12px)]">
      {/* breadcrumb */}
      <nav className="mx-auto max-w-[1400px] px-5 text-[11px] uppercase tracking-[0.2em] text-ink-60 sm:px-10">
        <Link href="/" className="hover:text-maroon">
          Home
        </Link>
        <span className="mx-2 text-gold">/</span>
        <Link href="/collections" className="hover:text-maroon">
          Sarees
        </Link>
        <span className="mx-2 text-gold">/</span>
        <Link href={`/collections/${cat.slug}`} className="hover:text-maroon">
          {cat.name}
        </Link>
        <span className="mx-2 text-gold">/</span>
        <span className="text-maroon">{p.name}</span>
      </nav>

      <section className="mx-auto mt-6 grid max-w-[1400px] gap-10 px-5 sm:px-10 lg:grid-cols-12">
        {/* Gallery */}
        <div className="lg:col-span-7">
          <div className="lg:sticky lg:top-[calc(var(--header-h)+10px)]">
            <div className="relative overflow-hidden rounded-[28px] bg-ivory">
              <div className="grain relative aspect-[4/5] sm:aspect-[5/5]">
                <AnimatePresence mode="wait">
                  {view === "hanger" ? (
                    <motion.div
                      key={p.slug + view}
                      className="absolute inset-0"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.5 }}
                    >
                      {p.kind === "photo" ? (
                        <Loupe src={p.hanger} zoom={2} className="h-full w-full">
                          <Image src={p.hanger} alt={p.name} fill priority sizes="(max-width:1024px) 90vw, 700px" className="object-cover" style={{ objectPosition: p.focus }} />
                        </Loupe>
                      ) : (
                      <>
                      {/* brass rail */}
                      <div className="absolute left-[8%] right-[8%] top-[6%] h-[5px] rounded-full bg-gradient-to-b from-[#f3dea4] via-gold to-gold-600 shadow-[0_6px_10px_-4px_rgba(80,15,36,.45)]" />
                      <motion.div
                        className="absolute inset-x-[14%] bottom-[3%] top-[4.6%] origin-top"
                        initial={{ rotate: -4, y: -20 }}
                        animate={{ rotate: [-4, 2.2, -1.2, 0.6, 0], y: 0 }}
                        transition={{ duration: 2.2, ease: "easeOut" }}
                      >
                        <Loupe src={p.hanger} contain className="h-full w-full">
                          <Image src={p.hanger} alt={p.name} fill priority sizes="(max-width:1024px) 90vw, 700px" className="object-contain object-top drop-shadow-[0_30px_30px_rgba(80,15,36,.25)]" />
                        </Loupe>
                      </motion.div>
                      </>
                      )}
                    </motion.div>
                  ) : view === "weave" ? (
                    <motion.div key={p.slug + view} className="absolute inset-0" initial={{ opacity: 0, scale: 1.2 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
                      <Loupe src={p.fabric.body} zoom={2.2} className="h-full w-full">
                        <Image src={p.fabric.body} alt={`${p.name} — woven body close-up`} fill sizes="700px" className="object-cover" />
                      </Loupe>
                    </motion.div>
                  ) : (
                    <motion.div key={p.slug + view} className="absolute inset-0 flex items-center bg-[#efe6d4]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
                      <Loupe src={p.fabric.border} zoom={2} className="relative h-[34%] w-full">
                        <Image src={p.fabric.border} alt={`${p.name} — zari border`} fill sizes="700px" className="object-cover" />
                      </Loupe>
                    </motion.div>
                  )}
                </AnimatePresence>
                {p.badge ? (
                  <span className="absolute left-5 top-5 z-10 rounded-full bg-white/85 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-maroon backdrop-blur">
                    {p.badge}
                  </span>
                ) : null}
                <p className="absolute bottom-5 left-5 z-10 hidden text-[10px] uppercase tracking-[0.25em] text-ink-60 sm:block">Hover to inspect with the loupe</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {VIEWS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setView(v.id)}
                  className={`rounded-full px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] transition ${
                    view === v.id ? "bg-maroon text-ivory" : "bg-white text-ink-60 ring-1 ring-line hover:text-maroon"
                  }`}
                >
                  {v.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => studioRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                className="ml-auto flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink transition hover:bg-gold-600 hover:text-white"
              >
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-maroon opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-maroon" />
                </span>
                Open 3D Saree Studio
              </button>
            </div>
          </div>
        </div>

        {/* Info */}
        <div className="lg:col-span-5">
          <AnimatePresence mode="wait">
            <motion.div key={p.slug} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
              <p className="eyebrow">
                {cat.name} · {p.fabricType}
              </p>
              <h1 className="mt-3 font-display text-5xl leading-[1.02] text-maroon sm:text-6xl">{p.name}</h1>
              <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-xs text-ink-60">
                <Stars value={p.rating} /> {p.rating.toFixed(1)} · {p.reviews} reviews
              </a>
              <div className="mt-6 flex flex-wrap items-baseline gap-3">
                <span className="text-3xl font-semibold text-ink">{formatINR(p.price)}</span>
                <span className="text-base text-ink-60 line-through">MRP {formatINR(p.mrp)}</span>
                <span className="rounded-full bg-emerald/10 px-2.5 py-1 text-xs font-semibold text-emerald">{discountPct(p.price, p.mrp)}% off</span>
              </div>
              <p className="mt-1 text-xs text-ink-60">Inclusive of all taxes · You save {formatINR(p.mrp - p.price)}</p>
              <p className="mt-6 text-[15px] leading-relaxed text-ink-60">{p.description}</p>
              <div className="mt-5 flex flex-wrap gap-1.5">
                {[...p.type.slice(0, 2), ...p.material.slice(0, 1), ...p.occasion.slice(0, 2), p.colour].map((s) => (
                  <Link key={s} href={`/collections/${s}`} className="rounded-full bg-white px-3 py-1.5 text-[11.5px] text-ink/80 ring-1 ring-line transition hover:text-maroon hover:ring-gold">
                    {labelOf(s)} →
                  </Link>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="mt-7">
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-ink-60">
              Colour — <span className="text-maroon">{p.color}</span>
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              {family.map((f) => (
                <button
                  key={f.slug}
                  type="button"
                  onClick={() => select(f)}
                  className={`group relative h-[72px] w-14 overflow-hidden rounded-xl bg-ivory ring-offset-2 ring-offset-paper transition ${f.slug === p.slug ? "ring-2 ring-maroon" : "ring-1 ring-line hover:ring-gold"}`}
                  aria-label={f.color}
                  title={f.color}
                >
                  <Image src={f.fabric.body} alt="" fill sizes="56px" className="object-cover transition-transform duration-700 group-hover:scale-125" />
                </button>
              ))}
            </div>
          </div>

          <div className="mt-7 flex items-center gap-3">
            <QtyStepper value={qty} onChange={(q) => setQty(Math.max(1, Math.min(5, q)))} />
            <button ref={addBtn} type="button" className="btn-primary flex-1 !py-4" onClick={(e) => addToCart(p.slug, qty, { fromEl: e.currentTarget })}>
              Add to bag
            </button>
            <button
              type="button"
              onClick={() => toggleWish(p.slug)}
              aria-label="Save to wishlist"
              className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full border transition ${wished ? "border-maroon bg-maroon text-ivory" : "border-maroon/30 text-maroon hover:bg-maroon/5"}`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill={wished ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5">
                <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
              </svg>
            </button>
          </div>
          <button
            type="button"
            className="btn-ghost mt-3 w-full !py-4"
            onClick={() => {
              addToCart(p.slug, qty, { toast: false });
              router.push("/checkout");
            }}
          >
            Buy now · Cash on Delivery
          </button>

          <div className="mt-6">
            <PincodeCheck />
          </div>

          <ul className="mt-6 grid grid-cols-2 gap-3 text-xs">
            {[
              ["Cash on Delivery", "Pay when it reaches you"],
              ["Silk Mark certified", "Purity tag on every saree"],
              ["Quality checked", "Shipped from our Surat house"],
              [`${SITE.returnDays}-day returns`, "Unworn, with tags"],
            ].map(([a, b]) => (
              <li key={a} className="flex gap-3 rounded-2xl bg-white p-3.5 ring-1 ring-line">
                <span className="mt-0.5 text-gold">✦</span>
                <span>
                  <span className="block font-semibold text-ink">{a}</span>
                  <span className="text-ink-60">{b}</span>
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-8">
            <Accordion title="Product details" defaultOpen>
              <dl className="divide-y divide-line overflow-hidden rounded-2xl bg-white ring-1 ring-line">
                {specs.map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[130px_1fr] gap-4 px-4 py-2.5">
                    <dt className="text-[10px] uppercase tracking-[0.18em] text-ink-60/80">{k}</dt>
                    <dd className="text-[13.5px] text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            </Accordion>
            <Accordion title="Care">
              {p.care}. For silks, dry clean the first wash. Store wrapped in a soft muslin cloth, refold along new lines every few months so the zari never cracks. Keep away from perfume and direct sunlight.
            </Accordion>
            <Accordion title="Shipping, COD & returns">
              Dispatched within 24 hours in our signature keepsake box. Delivery in 3–7 working days across India. Cash on Delivery available on all orders. Easy {SITE.returnDays}-day returns on unworn sarees with the Silk Mark tag intact.
            </Accordion>
          </div>
        </div>
      </section>

      {/* 3D Studio */}
      <section ref={studioRef} className="mt-24 scroll-mt-28" id="studio">
        <Reveal className="mx-auto mb-8 max-w-3xl px-3 text-center">
          <p className="eyebrow">The Saree Studio</p>
          <h2 className="mt-3 font-display text-4xl leading-tight text-maroon sm:text-6xl">
            See it the way you would <em className="text-gold-600">in our shop</em>
          </h2>
          <p className="mt-4 text-ink-60">
            Folded on the counter, flung open, draped on a stand or floating in the air — move around it, step in close to the zari, change the light and the colour. Every texture is photographed from the real weave.
          </p>
        </Reveal>
        <SareeStudio product={p} family={family} onSelect={select} bleed />
      </section>

      {/* Reviews snippet */}
      <section id="reviews" className="mx-auto mt-24 max-w-[1400px] px-5 sm:px-10">
        <div className="grid gap-10 rounded-[28px] bg-ivory p-8 sm:p-12 lg:grid-cols-3">
          <div>
            <p className="eyebrow">Loved by {p.reviews} women</p>
            <p className="mt-3 font-display text-7xl text-maroon">{p.rating.toFixed(1)}</p>
            <Stars value={p.rating} />
            <div className="mt-5 space-y-1.5">
              {[5, 4, 3, 2, 1].map((s, i) => {
                const pct = [82, 13, 3, 1, 1][i];
                return (
                  <div key={s} className="flex items-center gap-3 text-xs text-ink-60">
                    <span className="w-3">{s}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white">
                      <div className="h-full rounded-full bg-gold" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-8 text-right">{pct}%</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
            {[
              { n: "Lakshmi R.", c: "Chennai", t: "Exactly as the 3D studio showed — the zari border glows in person. The weight tells you it is pure silk." },
              { n: "Ananya S.", c: "Bengaluru", t: "Paid on delivery, came in a beautiful box with the Silk Mark tag. Already planning my next one." },
            ].map((r) => (
              <figure key={r.n} className="rounded-2xl bg-white p-6 ring-1 ring-line">
                <Stars value={5} />
                <blockquote className="mt-3 font-display text-xl leading-snug text-ink">“{r.t}”</blockquote>
                <figcaption className="mt-4 text-xs text-ink-60">
                  {r.n} · {r.c} · <span className="text-emerald">Verified buyer</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto mt-24 max-w-[1400px] px-5 sm:px-10">
        <div className="mb-10 flex items-end justify-between">
          <div>
            <p className="eyebrow">Similar sarees</p>
            <h3 className="mt-2 font-display text-4xl text-maroon sm:text-5xl">More like this</h3>
          </div>
          <Link href={`/collections/${cat.slug}`} className="link-underline text-[11px] font-semibold uppercase tracking-[0.22em] text-maroon">
            All {cat.name} →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 xl:grid-cols-4">
          {similar.map((x, i) => (
            <ProductCard key={x.slug} p={x} index={i} />
          ))}
        </div>
      </section>

      <section className="mt-24">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-10">
          <p className="eyebrow">Hanging beside it</p>
          <h3 className="mt-2 font-display text-4xl text-maroon sm:text-5xl">You may also love</h3>
        </div>
        <SareeRail products={related} draggable />
      </section>

      {/* sticky buy bar */}
      <AnimatePresence>
        {showBar ? (
          <motion.div
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/92 backdrop-blur-xl"
          >
            <div className="mx-auto flex max-w-[1400px] items-center gap-4 px-5 py-3 sm:px-10">
              <div className="relative hidden h-14 w-11 shrink-0 sm:block">
                <Image src={p.hanger} alt="" fill sizes="44px" className="object-contain" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-xl text-maroon">{p.name}</p>
                <p className="text-xs text-ink-60">
                  {formatINR(p.price)} · {p.color} · COD available
                </p>
              </div>
              <button type="button" className="btn-primary" onClick={(e) => addToCart(p.slug, qty, { fromEl: e.currentTarget })}>
                Add to bag
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
