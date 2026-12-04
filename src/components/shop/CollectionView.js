"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CATEGORIES, PRODUCTS, getCategory } from "@/lib/products";
import ProductCard from "@/components/product/ProductCard";
import SareeRail from "@/components/product/SareeRail";
import { LineReveal } from "@/components/ui/Reveal";

const PRICE = [
  { id: "all", label: "Any price", test: () => true },
  { id: "u10", label: "Under ₹10,000", test: (p) => p.price < 10000 },
  { id: "10-20", label: "₹10,000 – ₹20,000", test: (p) => p.price >= 10000 && p.price <= 20000 },
  { id: "20+", label: "Above ₹20,000", test: (p) => p.price > 20000 },
];
const SORTS = [
  { id: "featured", label: "Featured" },
  { id: "new", label: "Newest" },
  { id: "low", label: "Price: low to high" },
  { id: "high", label: "Price: high to low" },
  { id: "rated", label: "Top rated" },
];
const FABRICS = ["Silk", "Cotton", "Organza"];
const fabricOf = (p) => (/cotton/i.test(p.fabricType) ? "Cotton" : /organza/i.test(p.fabricType) ? "Organza" : "Silk");
const OCC = ["Wedding", "Festive", "Reception", "Everyday", "Cocktail"];

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`whitespace-nowrap rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] transition ${
        active ? "bg-maroon text-ivory" : "bg-white text-ink-60 ring-1 ring-line hover:text-maroon hover:ring-gold"
      }`}
    >
      {children}
    </button>
  );
}

export default function CollectionView({ slug = null }) {
  const cat = slug ? getCategory(slug) : null;
  const [view, setView] = useState("grid");
  const [fabric, setFabric] = useState(null);
  const [colour, setColour] = useState(null);
  const [occasion, setOccasion] = useState(null);
  const [price, setPrice] = useState("all");
  const [sort, setSort] = useState("featured");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const base = useMemo(() => (slug ? PRODUCTS.filter((p) => p.category === slug) : PRODUCTS), [slug]);
  const list = useMemo(() => {
    let l = base.filter(
      (p) =>
        (!fabric || fabricOf(p) === fabric) &&
        (!colour || p.slug === colour) &&
        (!occasion || p.occasion.includes(occasion)) &&
        PRICE.find((x) => x.id === price).test(p)
    );
    if (sort === "low") l = [...l].sort((a, b) => a.price - b.price);
    if (sort === "high") l = [...l].sort((a, b) => b.price - a.price);
    if (sort === "rated") l = [...l].sort((a, b) => b.rating - a.rating);
    if (sort === "new") l = [...l].sort((a, b) => (b.badge === "New") - (a.badge === "New"));
    return l;
  }, [base, fabric, colour, occasion, price, sort]);
  const others = slug ? PRODUCTS.filter((p) => p.category !== slug) : [];
  const activeCount = [fabric, colour, occasion, price !== "all" ? price : null].filter(Boolean).length;
  const clear = () => {
    setFabric(null);
    setColour(null);
    setOccasion(null);
    setPrice("all");
  };

  return (
    <div className="pt-[var(--header-h)]">
      {/* Banner */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-[1500px] items-end gap-10 px-5 pb-14 pt-14 sm:px-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <nav className="text-[11px] uppercase tracking-[0.2em] text-ink-60">
              <Link href="/" className="hover:text-maroon">
                Home
              </Link>
              <span className="mx-2 text-gold">/</span>
              <Link href="/collections" className="hover:text-maroon">
                Sarees
              </Link>
              {cat ? (
                <>
                  <span className="mx-2 text-gold">/</span>
                  <span className="text-maroon">{cat.name}</span>
                </>
              ) : null}
            </nav>
            {cat ? <p lang="ta" className="mt-8 text-sm text-gold-600">{cat.tamil}</p> : <p className="eyebrow mt-8">The complete house</p>}
            <LineReveal
              as="h1"
              lines={cat ? [cat.name, "sarees"] : ["Every saree,", "every weave"]}
              className="mt-3 font-display text-6xl leading-[0.95] text-maroon sm:text-8xl"
            />
            <p className="mt-6 max-w-lg text-ink-60">{cat ? cat.blurb : "Handwoven silks and cottons from Kanchipuram, Varanasi, Paithan and beyond — every piece Silk Mark certified, every one available on Cash on Delivery."}</p>
          </div>
          <div className="relative hidden h-[360px] lg:col-span-5 lg:block">
            {cat ? (
              <motion.div
                initial={{ clipPath: "inset(100% 0 0 0 round 999px 999px 24px 24px)" }}
                animate={{ clipPath: "inset(0% 0 0 0 round 999px 999px 24px 24px)" }}
                transition={{ duration: 1.4, ease: [0.76, 0, 0.24, 1] }}
                className="absolute inset-y-0 right-0 w-[300px] overflow-hidden"
              >
                <Image src={cat.image} alt={`Woman wearing a ${cat.name} saree`} fill priority sizes="300px" className="object-cover" style={{ objectPosition: cat.focus }} />
              </motion.div>
            ) : (
              <div className="absolute inset-0 flex items-end justify-end gap-3">
                {CATEGORIES.slice(0, 4).map((c, i) => (
                  <motion.div
                    key={c.slug}
                    initial={{ y: 80, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ duration: 1.1, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }}
                    className="relative w-[120px] overflow-hidden rounded-t-full rounded-b-2xl"
                    style={{ height: 240 + i * 30 }}
                  >
                    <Image src={c.image} alt={c.name} fill sizes="120px" className="object-cover" style={{ objectPosition: c.focus }} />
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Category chips */}
      <div className="no-scrollbar mx-auto flex max-w-[1500px] gap-2 overflow-x-auto px-5 sm:px-10">
        <Link href="/collections" className={`shrink-0 rounded-full px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] transition ${!slug ? "bg-maroon text-ivory" : "bg-white text-ink-60 ring-1 ring-line hover:text-maroon"}`}>
          All sarees
        </Link>
        {CATEGORIES.map((c) => (
          <Link
            key={c.slug}
            href={`/collections/${c.slug}`}
            className={`group flex shrink-0 items-center gap-2 rounded-full py-1.5 pl-1.5 pr-5 text-[11px] font-semibold uppercase tracking-[0.16em] transition ${
              slug === c.slug ? "bg-maroon text-ivory" : "bg-white text-ink-60 ring-1 ring-line hover:text-maroon"
            }`}
          >
            <span className="relative h-7 w-7 overflow-hidden rounded-full">
              <Image src={c.image} alt="" fill sizes="28px" className="object-cover" style={{ objectPosition: c.focus }} />
            </span>
            {c.name}
          </Link>
        ))}
      </div>

      {/* Toolbar */}
      <div className="sticky-under-header z-30 mt-6 border-y border-line bg-paper/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-2 px-4 py-3 sm:gap-4 sm:px-10">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setFiltersOpen((o) => !o)} className="flex items-center gap-2 rounded-full bg-white px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-maroon ring-1 ring-line sm:px-4 sm:text-[11px]">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M4 6h16M7 12h10M10 18h4" />
              </svg>
              Filter {activeCount ? `(${activeCount})` : ""}
            </button>
            <p className="hidden text-xs text-ink-60 md:block">{list.length} {list.length === 1 ? "saree" : "sarees"}</p>
          </div>
          <div className="flex items-center gap-3">
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="max-w-[132px] cursor-pointer rounded-full bg-white px-3 py-2 !text-[10px] sm:max-w-none sm:px-4 sm:!text-[11px] font-semibold uppercase tracking-[0.14em] text-maroon ring-1 ring-line outline-none" aria-label="Sort">
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <div className="flex rounded-full bg-white p-1 ring-1 ring-line">
              {[
                ["grid", "Grid"],
                ["rail", "Rail"],
              ].map(([id, l]) => (
                <button key={id} type="button" onClick={() => setView(id)} className={`rounded-full px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] transition sm:px-4 ${view === id ? "bg-maroon text-ivory" : "text-ink-60"}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>
        <AnimatePresence initial={false}>
          {filtersOpen ? (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden border-t border-line">
              <div className="mx-auto grid max-w-[1500px] gap-6 px-5 py-6 sm:px-10 md:grid-cols-4">
                <div>
                  <p className="eyebrow mb-3">Fabric</p>
                  <div className="flex flex-wrap gap-2">
                    {FABRICS.map((f) => (
                      <Chip key={f} active={fabric === f} onClick={() => setFabric(fabric === f ? null : f)}>
                        {f}
                      </Chip>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="eyebrow mb-3">Colour</p>
                  <div className="flex flex-wrap gap-2">
                    {base.map((p) => (
                      <button
                        key={p.slug}
                        type="button"
                        title={p.color}
                        aria-label={p.color}
                        onClick={() => setColour(colour === p.slug ? null : p.slug)}
                        className={`h-8 w-8 rounded-full ring-offset-2 ring-offset-paper transition hover:scale-110 ${colour === p.slug ? "ring-2 ring-maroon" : "ring-1 ring-black/10"}`}
                        style={{ background: p.hex }}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <p className="eyebrow mb-3">Occasion</p>
                  <div className="flex flex-wrap gap-2">
                    {OCC.map((o) => (
                      <Chip key={o} active={occasion === o} onClick={() => setOccasion(occasion === o ? null : o)}>
                        {o}
                      </Chip>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="eyebrow mb-3">Price</p>
                  <div className="flex flex-wrap gap-2">
                    {PRICE.map((x) => (
                      <Chip key={x.id} active={price === x.id} onClick={() => setPrice(x.id)}>
                        {x.label}
                      </Chip>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* Results */}
      <section className="mx-auto max-w-[1500px] px-5 py-12 sm:px-10">
        {list.length === 0 ? (
          <div className="py-24 text-center">
            <p className="font-display text-4xl italic text-maroon">No saree matches all of that — yet.</p>
            <button type="button" onClick={clear} className="btn-ghost mt-6">
              Clear filters
            </button>
          </div>
        ) : view === "grid" ? (
          <motion.div layout className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {list.map((p, i) => (
                <ProductCard key={p.slug} p={p} index={i} />
              ))}
            </AnimatePresence>
          </motion.div>
        ) : null}
      </section>
      {view === "rail" && list.length ? (
        <div className="-mt-10 bg-ivory py-6">
          <SareeRail key={list.map((p) => p.slug).join()} products={list} draggable />
        </div>
      ) : null}

      {others.length ? (
        <section className="mx-auto max-w-[1500px] px-5 pb-10 pt-10 sm:px-10">
          <div className="mb-10 flex items-end justify-between border-t border-line pt-14">
            <div>
              <p className="eyebrow">From the rest of the house</p>
              <h2 className="mt-3 font-display text-4xl text-maroon sm:text-5xl">You might also love</h2>
            </div>
            <Link href="/collections" className="link-underline hidden text-[11px] font-semibold uppercase tracking-[0.22em] text-maroon sm:block">
              View all →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3 xl:grid-cols-4">
            {others.slice(0, 4).map((p, i) => (
              <ProductCard key={p.slug} p={p} index={i} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
