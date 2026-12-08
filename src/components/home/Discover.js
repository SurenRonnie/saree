"use client";

// Category discovery for the home page: a shopper should reach any saree in two taps —
// by type, collection, occasion, budget, colour or fabric.

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import ProductCard from "@/components/product/ProductCard";
import Reveal, { LineReveal } from "@/components/ui/Reveal";
import { useCatalog } from "@/components/providers/CatalogProvider";

const RINGS = [
  ["#c9a14e", "#f6e3a8"],
  ["#b3162c", "#f2a35e"],
  ["#18734a", "#c9e27a"],
  ["#1f4fa3", "#9fd0f0"],
  ["#6b2a86", "#f08ac0"],
  ["#d7811c", "#ffd36b"],
];

function SectionHead({ eyebrow, lines, href, cta = "View all", light = false }) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p className={`eyebrow ${light ? "!text-gold-100" : ""}`}>{eyebrow}</p>
        <LineReveal lines={lines} className={`mt-3 font-display text-4xl leading-[1.02] sm:text-6xl ${light ? "text-ivory" : "text-maroon"}`} />
      </div>
      {href ? (
        <Link href={href} className={`link-underline shrink-0 text-[11px] font-semibold uppercase tracking-[0.22em] ${light ? "text-ivory" : "text-maroon"}`}>
          {cta} →
        </Link>
      ) : null}
    </div>
  );
}

function Scroller({ children, className = "" }) {
  const ref = useRef(null);
  const by = (d) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <div className="relative">
      <div ref={ref} className={`no-scrollbar flex snap-x snap-mandatory overflow-x-auto scroll-smooth ${className}`}>
        {children}
      </div>
      {[-1, 1].map((d) => (
        <button
          key={d}
          type="button"
          onClick={() => by(d)}
          aria-label={d < 0 ? "Scroll left" : "Scroll right"}
          className={`absolute top-[38%] z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-maroon shadow-[0_10px_30px_-12px_rgba(80,15,36,.5)] ring-1 ring-line transition hover:bg-maroon hover:text-ivory md:flex ${d < 0 ? "-left-4" : "-right-4"}`}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            {d < 0 ? <path d="M15 5l-7 7 7 7" /> : <path d="M9 5l7 7-7 7" />}
          </svg>
        </button>
      ))}
    </div>
  );
}

/* 1 · Saree types as jewel-ringed circles, right under the hero */
export function ShopByType() {
  const { categoryCount, getCategory, groupOf, valuesOf } = useCatalog();
  const types = valuesOf("type").filter((v) => categoryCount(v.slug));
  return (
    <section className="bg-paper pb-14 pt-14 sm:pt-16">
      <div className="mx-auto max-w-[1500px] px-5 sm:px-10">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Shop by saree type</p>
            <h2 className="mt-2 font-display text-3xl text-maroon sm:text-5xl">Which weave is calling you?</h2>
          </div>
          <Link href="/categories#type" className="link-underline shrink-0 text-[11px] font-semibold uppercase tracking-[0.22em] text-maroon">
            All {groupOf("type").sections.reduce((n, s) => n + s.values.length, 0)} types →
          </Link>
        </div>
        <Scroller className="gap-5 pb-2 sm:gap-7">
          {types.map((v, i) => {
            const c = getCategory(v.slug);
            const [a, b] = RINGS[i % RINGS.length];
            return (
              <motion.div key={v.slug} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, delay: (i % 8) * 0.05, ease: [0.22, 1, 0.36, 1] }} className="snap-start">
                <Link href={`/collections/${v.slug}`} className="group flex w-[104px] flex-col items-center text-center sm:w-[124px]">
                  <span className="relative block h-[104px] w-[104px] rounded-full p-[3px] transition-transform duration-500 group-hover:-translate-y-1.5 sm:h-[124px] sm:w-[124px]" style={{ background: `conic-gradient(from 210deg, ${a}, ${b}, ${a})` }}>
                    <span className="relative block h-full w-full overflow-hidden rounded-full bg-ivory ring-[3px] ring-paper">
                      <Image src={c.image} alt="" fill sizes="124px" className={`transition-transform duration-700 group-hover:scale-110 ${c.imageKind === "hanger" ? "object-contain p-2" : "object-cover"}`} style={{ objectPosition: c.focus }} />
                    </span>
                  </span>
                  <span className="mt-3 font-display text-[17px] leading-tight text-ink group-hover:text-maroon">{v.label}</span>
                  <span className="text-[10.5px] uppercase tracking-[0.14em] text-ink-60">{categoryCount(v.slug)} styles</span>
                </Link>
              </motion.div>
            );
          })}
        </Scroller>
      </div>
    </section>
  );
}

/* 2 · Curated collections as a tabbed product row */
export function CollectionTabs() {
  const { categoryCount, getCategory, productsIn, valuesOf, sortProducts } = useCatalog();
  const tabs = valuesOf("collection").filter((v) => categoryCount(v.slug));
  const [tab, setTab] = useState(tabs[0].slug);
  const sort = tab === "new-arrivals" ? "new" : tab === "best-sellers" ? "popular" : tab === "sale" ? "discount" : "recommended";
  const list = sortProducts(productsIn(tab), sort).slice(0, 10);
  return (
    <section className="bg-ivory py-20 sm:py-24">
      <div className="mx-auto max-w-[1500px] px-5 sm:px-10">
        <SectionHead eyebrow="Curated by the house" lines={["Fresh, loved", "& trending"]} href={`/collections/${tab}`} cta={`Shop all ${getCategory(tab).name.toLowerCase()}`} />
        <div className="no-scrollbar mt-8 flex gap-2 overflow-x-auto pb-1">
          {tabs.map((t) => (
            <button
              key={t.slug}
              type="button"
              onClick={() => setTab(t.slug)}
              className={`relative shrink-0 rounded-full px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] transition ${tab === t.slug ? "text-ivory" : "bg-white text-ink-60 ring-1 ring-line hover:text-maroon"}`}
            >
              {tab === t.slug ? <motion.span layoutId="coll-tab" className="absolute inset-0 rounded-full bg-maroon" transition={{ type: "spring", stiffness: 380, damping: 34 }} /> : null}
              <span className="relative">
                {t.label}
                {t.slug === "sale" ? <span className={`ml-1.5 ${tab === t.slug ? "text-gold" : "text-[#d0263a]"}`}>%</span> : null}
              </span>
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} className="mt-8">
            <Scroller className="-mx-1 gap-5 px-1 pb-2">
              {list.map((p, i) => (
                <div key={p.slug} className="w-[64vw] shrink-0 snap-start sm:w-[300px]">
                  <ProductCard p={p} index={i} />
                </div>
              ))}
            </Scroller>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

/* 3 · Occasions as colour-washed tiles */
export function OccasionGrid() {
  const { categoryCount, getCategory, valuesOf } = useCatalog();
  const occ = valuesOf("occasion");
  return (
    <section className="bg-paper py-20 sm:py-28">
      <div className="mx-auto max-w-[1500px] px-5 sm:px-10">
        <SectionHead eyebrow="Shop by occasion" lines={["A saree for every", "chapter of your story"]} href="/categories#occasion" cta="All occasions" />
        <div className="mt-12 grid auto-rows-[150px] grid-cols-2 gap-3 sm:auto-rows-[180px] md:grid-cols-4 lg:grid-cols-5">
          {occ.map((v, i) => {
            const c = getCategory(v.slug);
            const big = i === 0 || i === 4;
            return (
              <Reveal key={v.slug} delay={(i % 5) * 0.05} className={big ? "row-span-2" : ""}>
                <Link href={`/collections/${v.slug}`} className="group relative block h-full overflow-hidden rounded-[22px]" style={{ background: `linear-gradient(150deg, ${v.tone[0]}, ${v.tone[1]})` }}>
                  <div className={`absolute inset-y-0 right-0 overflow-hidden ${big ? "w-full" : "w-[58%]"}`}>
                    <Image
                      src={c.image}
                      alt=""
                      fill
                      sizes={big ? "(max-width:768px) 50vw, 25vw" : "200px"}
                      className="object-cover transition-transform duration-[1200ms] group-hover:scale-110"
                      style={{ objectPosition: c.focus, maskImage: big ? "linear-gradient(to top, transparent 10%, #000 60%)" : "linear-gradient(to right, transparent, #000 50%)", WebkitMaskImage: big ? "linear-gradient(to top, transparent 10%, #000 60%)" : "linear-gradient(to right, transparent, #000 50%)" }}
                    />
                  </div>
                  <div className="relative flex h-full flex-col justify-end p-4 text-ivory sm:p-5">
                    {v.native ? <p className="text-xs text-gold-100/90">{v.native}</p> : null}
                    <p className={`font-display leading-none ${big ? "text-4xl sm:text-5xl" : "text-2xl sm:text-[28px]"}`}>{v.label}</p>
                    {big ? <p className="mt-2 max-w-[220px] text-xs text-ivory/80">{v.blurb}</p> : null}
                    <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory/75 transition-transform duration-500 group-hover:translate-x-1">{categoryCount(v.slug)} sarees →</p>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* 4 · Budget band — every price point, one glance */
export function PriceBand() {
  const { productsIn, PRICE_BANDS, sortProducts, SITE } = useCatalog();
  return (
    <section className="relative overflow-hidden py-20 sm:py-24" style={{ background: "linear-gradient(120deg,#f6b734 0%,#f39a1e 45%,#e2761a 100%)" }}>
      <div className="pointer-events-none absolute inset-0 opacity-[0.18]" style={{ backgroundImage: "radial-gradient(#5a2a06 1px, transparent 1.2px)", backgroundSize: "18px 18px" }} />
      <div className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full border-[40px] border-white/10" />
      <div className="relative mx-auto max-w-[1500px] px-5 sm:px-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-block rounded-full bg-[#3d1414] px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-gold-100">Shop by budget</span>
            <h2 className="mt-4 font-display text-4xl leading-[1.02] text-[#3d1414] sm:text-6xl">
              Luxury at <em>every</em> price
            </h2>
            <p className="mt-3 max-w-md text-sm text-[#3d1414]/80">From easy art silks under ₹2,999 to pure-zari heirlooms — all with Cash on Delivery and free shipping above ₹{SITE.freeShippingAbove.toLocaleString("en-IN")}.</p>
          </div>
          <Link href="/categories#price" className="shrink-0 rounded-full bg-[#3d1414] px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-ivory transition hover:bg-maroon">
            All prices →
          </Link>
        </div>
        <div className="no-scrollbar mt-10 flex snap-x gap-4 overflow-x-auto pb-2 md:grid md:grid-cols-5 md:overflow-visible">
          {PRICE_BANDS.map((b, i) => {
            const list = sortProducts(productsIn(b.slug), "popular");
            return (
              <Reveal key={b.slug} delay={i * 0.06} className="w-[72vw] shrink-0 snap-start sm:w-[300px] md:w-auto">
                <Link href={`/collections/${b.slug}`} className="group block h-full rounded-[24px] bg-white/95 p-5 shadow-[0_30px_60px_-35px_rgba(90,40,6,.7)] transition hover:-translate-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-ink-60">Sarees</p>
                  <p className="mt-1 font-display text-[30px] leading-none" style={{ color: b.tone[0] }}>
                    {b.short}
                  </p>
                  <div className="relative mt-5 h-[150px]">
                    {list.slice(0, 3).map((p, k) => (
                      <span
                        key={p.slug}
                        className="absolute bottom-0 h-[140px] w-[46%] overflow-hidden rounded-xl bg-ivory shadow-[0_14px_24px_-14px_rgba(0,0,0,.5)] ring-2 ring-white transition-transform duration-700"
                        style={{ left: `${k * 27}%`, zIndex: 3 - Math.abs(k - 1), transform: `rotate(${(k - 1) * 7}deg) translateY(${Math.abs(k - 1) * 8}px)` }}
                      >
                        <Image src={p.hanger} alt="" fill sizes="120px" className={p.kind === "hanger" ? "object-contain p-1" : "object-cover"} style={{ objectPosition: p.focus }} />
                      </span>
                    ))}
                  </div>
                  <div className="mt-5 flex items-center justify-between">
                    <p className="text-xs text-ink-60">{list.length} styles</p>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full text-ivory transition-transform duration-500 group-hover:translate-x-1" style={{ background: b.tone[0] }}>
                      →
                    </span>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* 5 · Colour orbs + fabric index */
export function ColourFabric() {
  const { categoryCount, groupOf, valuesOf } = useCatalog();
  const fabrics = groupOf("material").sections.map((s) => ({ ...s, values: s.values.filter((v) => categoryCount(v.slug)) })).filter((s) => s.values.length);
  return (
    <section className="bg-paper py-20 sm:py-28">
      <div className="mx-auto max-w-[1500px] px-5 sm:px-10">
        <SectionHead eyebrow="Shop by colour" lines={["Start with the", "colour you love"]} href="/categories#colour" cta="All colours" />
        <div className="mt-10 grid grid-cols-4 gap-x-3 gap-y-7 sm:grid-cols-7 lg:grid-cols-13">
          {valuesOf("colour").map((v, i) => {
            const n = categoryCount(v.slug);
            return (
              <motion.div key={v.slug} initial={{ opacity: 0, scale: 0.7 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ duration: 0.7, delay: i * 0.035, ease: [0.22, 1, 0.36, 1] }}>
                <Link href={`/collections/${v.slug}`} className={`group flex flex-col items-center text-center ${n ? "" : "pointer-events-none opacity-40"}`}>
                  <span
                    className="relative h-16 w-16 rounded-full shadow-[inset_0_-10px_18px_rgba(0,0,0,.22),0_16px_30px_-16px_rgba(0,0,0,.55)] ring-1 ring-black/10 transition-transform duration-500 group-hover:-translate-y-2 group-hover:scale-110 sm:h-[76px] sm:w-[76px]"
                    style={{ background: v.swatch || v.hex }}
                  >
                    <span className="absolute left-[18%] top-[14%] h-[30%] w-[38%] rounded-full bg-white/35 blur-[3px]" />
                  </span>
                  <span className="mt-3 text-[13px] text-ink group-hover:text-maroon">{v.label}</span>
                  <span className="text-[10px] text-ink-60">{n ? `${n} styles` : "Soon"}</span>
                </Link>
              </motion.div>
            );
          })}
        </div>

        <div className="mt-20 grid gap-10 rounded-[28px] bg-ivory p-7 sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="eyebrow">Shop by fabric</p>
            <h3 className="mt-3 font-display text-4xl leading-tight text-maroon sm:text-5xl">
              Feel it before <em className="text-gold-600">you choose</em>
            </h3>
            <p className="mt-4 max-w-sm text-sm text-ink-60">Surat is India&apos;s fabric capital. From Silk Mark pure silks to flowing georgettes and breathable cottons — pick the hand-feel you want.</p>
            <Link href="/categories#material" className="btn-ghost mt-6">
              Every fabric
            </Link>
          </div>
          <div className="grid gap-8 sm:grid-cols-3 lg:col-span-8">
            {fabrics.map((s) => (
              <div key={s.title}>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink">{s.title}</p>
                <ul className="mt-4 space-y-1">
                  {s.values.map((v) => (
                    <li key={v.slug}>
                      <Link href={`/collections/${v.slug}`} className="group flex items-baseline justify-between gap-3 border-b border-line/70 py-2">
                        <span className="font-display text-xl text-ink/85 transition group-hover:translate-x-1 group-hover:text-maroon">{v.label}</span>
                        <span className="text-[11px] text-ink-60">{categoryCount(v.slug)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* 6 · Trust strip */
export function TrustStrip() {
  const { SITE } = useCatalog();
  const items = [
    ["Cash on Delivery", "Pay when it reaches you", "M4 7h16v10H4zM4 11h16"],
    ["Silk Mark certified", "Purity tag on every silk", "M12 3l7 4v5c0 4-3 7-7 9-4-2-7-5-7-9V7z"],
    [`Free shipping ₹${SITE.freeShippingAbove.toLocaleString("en-IN")}+`, "Insured, keepsake box", "M3 7h11v9H3zM14 10h4l3 3v3h-7z"],
    [`${SITE.returnDays}-day easy returns`, "Unworn, with tags", "M4 12a8 8 0 1 0 3-6.2M4 4v4h4"],
    ["Shipped from Surat", "Quality checked by hand", "M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"],
  ];
  return (
    <section className="border-y border-line bg-white">
      <div className="no-scrollbar mx-auto flex max-w-[1500px] gap-8 overflow-x-auto px-5 py-7 sm:px-10 lg:justify-between">
        {items.map(([t, d, path]) => (
          <div key={t} className="flex shrink-0 items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ivory text-maroon ring-1 ring-gold/40">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d={path} />
              </svg>
            </span>
            <span>
              <span className="block text-[13px] font-semibold text-ink">{t}</span>
              <span className="text-[11.5px] text-ink-60">{d}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

