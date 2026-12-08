"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import ProductCard from "@/components/product/ProductCard";
import { LineReveal } from "@/components/ui/Reveal";
import { useCatalog } from "@/components/providers/CatalogProvider";
import { FACETS, SORTS, filtersToQuery, parseFilters } from "@/lib/catalog-core";

const PAGE = 24;
// which attribute to offer as "narrow it down" tiles on each kind of page
const REFINE = { type: "occasion", material: "type", occasion: "type", colour: "material", collection: "type", price: "type", all: "type", search: "type" };

/* ------------------------------------------------------------------ */
/*  Banner                                                              */
/* ------------------------------------------------------------------ */

function Breadcrumb({ cat, query }) {
  return (
    <nav className="text-[11px] uppercase tracking-[0.2em] text-ink-60" aria-label="Breadcrumb">
      <Link href="/" className="hover:text-maroon">
        Home
      </Link>
      <span className="mx-2 text-gold">/</span>
      <Link href="/collections" className={cat || query ? "hover:text-maroon" : "text-maroon"}>
        Sarees
      </Link>
      {cat ? (
        <>
          <span className="mx-2 text-gold">/</span>
          <Link href={`/categories#${cat.group}`} className="hover:text-maroon">
            {cat.groupLabel}
          </Link>
          <span className="mx-2 text-gold">/</span>
          <span className="text-maroon">{cat.name}</span>
        </>
      ) : null}
      {query ? (
        <>
          <span className="mx-2 text-gold">/</span>
          <span className="text-maroon">Search</span>
        </>
      ) : null}
    </nav>
  );
}

function Banner({ cat, count }) {
  const { CATEGORIES } = useCatalog();
  const [more, setMore] = useState(false);
  const title = cat ? (cat.group === "price" ? ["Sarees", cat.label] : cat.group === "collection" ? [cat.name] : [cat.name, "sarees"]) : ["Every saree,", "every weave"];
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto grid max-w-[1500px] items-end gap-8 px-5 pb-8 pt-8 sm:px-10 lg:grid-cols-12 lg:pb-10">
        <div className="lg:col-span-8">
          <Breadcrumb cat={cat} />
          {cat?.native ? <p className="mt-6 text-sm text-gold-600">{cat.native}</p> : <p className="eyebrow mt-6">{cat ? `Shop by ${cat.groupLabel.toLowerCase()}` : "The complete house"}</p>}
          <div className="mt-2 flex flex-wrap items-end gap-x-6 gap-y-2">
            <LineReveal as="h1" lines={title} className="font-display text-5xl leading-[0.95] text-maroon sm:text-7xl" />
            <p className="pb-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-60">{count} products</p>
          </div>
          <p className={`mt-4 max-w-2xl text-[15px] text-ink-60 ${more ? "" : "line-clamp-2"}`}>
            {cat
              ? `${cat.blurb} Every Varnam saree ships from our Surat house with a quality check, keepsake packaging and Cash on Delivery across India.`
              : "Kanjivaram, Banarasi, Paithani, georgette, organza, tissue and handloom cottons — sourced from weaving clusters across India and finished in our Surat house. Browse by type, fabric, occasion, colour or price; every saree is available on Cash on Delivery."}
          </p>
          <button type="button" onClick={() => setMore((m) => !m)} className="mt-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-600">
            {more ? "Show less" : "Show more"}
          </button>
        </div>
        <div className="relative hidden h-[230px] lg:col-span-4 lg:block">
          {cat ? (
            cat.group === "colour" ? (
              <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }} className="absolute right-6 top-1/2 h-48 w-48 -translate-y-1/2 rounded-full shadow-[inset_0_-20px_40px_rgba(0,0,0,.25),0_30px_60px_-30px_rgba(0,0,0,.5)]" style={{ background: cat.swatch || `radial-gradient(circle at 30% 28%, #ffffff66, transparent 40%), ${cat.hex}` }} />
            ) : (
              <motion.div
                initial={{ clipPath: "inset(100% 0 0 0 round 999px 999px 24px 24px)" }}
                animate={{ clipPath: "inset(0% 0 0 0 round 999px 999px 24px 24px)" }}
                transition={{ duration: 1.3, ease: [0.76, 0, 0.24, 1] }}
                className="absolute inset-y-0 right-0 w-[180px] overflow-hidden bg-ivory"
              >
                <Image src={cat.image} alt="" fill priority sizes="180px" className={cat.imageKind === "hanger" ? "object-contain object-top p-3" : "object-cover"} style={{ objectPosition: cat.focus }} />
              </motion.div>
            )
          ) : (
            <div className="absolute inset-0 flex items-end justify-end gap-3">
              {CATEGORIES.slice(0, 4).map((c, i) => (
                <motion.div key={c.slug} initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 1, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }} className="relative w-[88px] overflow-hidden rounded-t-full rounded-b-2xl" style={{ height: 160 + i * 22 }}>
                  <Image src={c.image} alt={c.name} fill sizes="88px" className="object-cover" style={{ objectPosition: c.focus }} />
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Filters                                                             */
/* ------------------------------------------------------------------ */

function FacetGroup({ facet, options, selected, onToggle, defaultOpen }) {
  const [open, setOpen] = useState(defaultOpen);
  const [all, setAll] = useState(false);
  const visible = options.filter((o) => o.count > 0 || selected.includes(o.value));
  if (!visible.length) return null;
  const shown = all ? visible : visible.slice(0, facet.kind === "colour" ? 20 : 7);
  return (
    <div className="border-b border-line">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between py-3.5 text-left" aria-expanded={open}>
        <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink">
          {facet.label}
          {selected.length ? <span className="ml-2 rounded-full bg-maroon px-1.5 py-0.5 text-[9px] text-ivory">{selected.length}</span> : null}
        </span>
        <span className={`text-lg leading-none text-gold-600 transition-transform duration-300 ${open ? "rotate-45" : ""}`}>+</span>
      </button>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
            {facet.kind === "colour" ? (
              <div className="grid grid-cols-4 gap-2 pb-4">
                {shown.map((o) => {
                  const on = selected.includes(o.value);
                  return (
                    <button key={o.value} type="button" onClick={() => onToggle(o.value)} className="group flex flex-col items-center gap-1" aria-pressed={on} title={`${o.label} (${o.count})`}>
                      <span className={`h-9 w-9 rounded-full ring-offset-2 ring-offset-paper transition ${on ? "ring-2 ring-maroon" : "ring-1 ring-black/10 group-hover:scale-110"}`} style={{ background: o.swatch || o.hex }} />
                      <span className={`text-[10.5px] leading-tight ${on ? "font-semibold text-maroon" : "text-ink-60"}`}>{o.label}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <ul className="space-y-0.5 pb-4">
                {shown.map((o) => {
                  const on = selected.includes(o.value);
                  return (
                    <li key={o.value}>
                      <button type="button" onClick={() => onToggle(o.value)} className="group flex w-full items-center gap-3 rounded-lg px-1 py-1.5 text-left" aria-pressed={on}>
                        <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition ${on ? "border-maroon bg-maroon text-ivory" : "border-ink/25 group-hover:border-maroon"}`}>
                          {on ? (
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5">
                              <path d="M5 12l5 5 9-10" />
                            </svg>
                          ) : null}
                        </span>
                        <span className={`flex-1 text-[13.5px] ${on ? "text-maroon" : "text-ink/80 group-hover:text-maroon"}`}>{o.label}</span>
                        <span className="text-[11px] tabular-nums text-ink-60/70">{o.count}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {visible.length > shown.length || all ? (
              <button type="button" onClick={() => setAll((a) => !a)} className="-mt-2 mb-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-600">
                {all ? "Show less" : `+ ${visible.length - shown.length} more`}
              </button>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function FilterList({ base, filters, onToggle, hide }) {
  const { facetOptions } = useCatalog();
  return (
    <div>
      {FACETS.filter((f) => f.key !== hide).map((f, i) => (
        <FacetGroup key={f.key} facet={f} options={facetOptions(base, filters, f)} selected={filters[f.key]} onToggle={(v) => onToggle(f.key, v)} defaultOpen={i < 5} />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Results                                                             */
/* ------------------------------------------------------------------ */

function RefineTiles({ base, group, current }) {
  const { getCategory, valuesOf } = useCatalog();
  const opts = valuesOf(group)
    .map((v) => ({ v, n: base.filter((p) => (Array.isArray(p[group]) ? p[group] : [p[group]]).includes(v.slug)).length }))
    .filter((x) => x.n > 0 && x.v.slug !== current);
  if (opts.length < 2) return null;
  return (
    <div className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
      {opts.map(({ v, n }) => {
        const c = getCategory(v.slug);
        return (
          <Link key={v.slug} href={`/collections/${v.slug}`} className="group w-[92px] shrink-0 text-center">
            <span className="relative mx-auto block h-[76px] w-[76px] overflow-hidden rounded-full bg-ivory ring-1 ring-line transition group-hover:ring-2 group-hover:ring-gold">
              {group === "colour" ? (
                <span className="absolute inset-0" style={{ background: v.swatch || v.hex }} />
              ) : (
                <Image src={c.image} alt="" fill sizes="76px" className={`transition-transform duration-700 group-hover:scale-110 ${c.imageKind === "hanger" ? "object-contain p-1.5" : "object-cover"}`} style={{ objectPosition: c.focus }} />
              )}
            </span>
            <span className="mt-1.5 block text-[12px] leading-tight text-ink/85 group-hover:text-maroon">{v.label}</span>
            <span className="text-[10px] text-ink-60">{n}</span>
          </Link>
        );
      })}
    </div>
  );
}

function Empty({ cat, filtered, onClear }) {
  const { categoryCount, GROUPS } = useCatalog();
  const suggestions = cat
    ? (cat.group === "price" ? [] : GROUPS.find((g) => g.key === cat.group)?.sections.flatMap((s) => s.values) || []).filter((v) => categoryCount(v.slug)).slice(0, 8)
    : [];
  return (
    <div className="rounded-[28px] bg-ivory px-6 py-16 text-center">
      {filtered ? (
        <>
          <p className="font-display text-4xl italic text-maroon">No saree matches all of that — yet.</p>
          <p className="mt-3 text-sm text-ink-60">Remove a filter or two to see more.</p>
          <button type="button" onClick={onClear} className="btn-primary mt-7">
            Clear all filters
          </button>
        </>
      ) : (
        <>
          <p className="eyebrow">Coming soon to the house</p>
          <p className="mt-3 font-display text-4xl text-maroon">Our {cat?.name} edit is on the loom</p>
          <p className="mx-auto mt-3 max-w-lg text-sm text-ink-60">New {cat?.name.toLowerCase()} sarees are being added. Message our Surat stylists on WhatsApp and we&apos;ll show you what&apos;s arriving — or explore these meanwhile:</p>
          <div className="mt-7 flex flex-wrap justify-center gap-2">
            {suggestions.map((v) => (
              <Link key={v.slug} href={`/collections/${v.slug}`} className="rounded-full bg-white px-4 py-2 text-[12.5px] text-maroon ring-1 ring-line hover:ring-gold">
                {v.label} <span className="text-ink-60">{categoryCount(v.slug)}</span>
              </Link>
            ))}
            <Link href="/collections" className="rounded-full bg-maroon px-4 py-2 text-[12.5px] text-ivory">
              All sarees →
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

function Results({ slug, cat }) {
  const { PRODUCTS, productsIn, activeChips, applyFilters, searchProducts, sortProducts } = useCatalog();
  const params = useSearchParams();
  const query = params.get("q") || "";
  const [filters, setFilters] = useState(() => parseFilters(params));
  const [sort, setSort] = useState(params.get("sort") || "recommended");
  const [limit, setLimit] = useState(PAGE);
  const [drawer, setDrawer] = useState(false);
  const [cols, setCols] = useState(3);

  const base = useMemo(() => (slug ? productsIn(slug) : query ? searchProducts(query) : PRODUCTS), [slug, query]);
  const list = useMemo(() => sortProducts(applyFilters(base, filters), sort, query), [base, filters, sort, query]);
  const chips = activeChips(filters);

  // keep the URL shareable without a navigation
  useEffect(() => {
    const qs = filtersToQuery(filters, { q: query, sort: sort !== "recommended" ? sort : "" });
    window.history.replaceState(window.history.state, "", window.location.pathname + qs);
  }, [filters, sort, query]);

  useEffect(() => {
    document.documentElement.style.overflow = drawer ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [drawer]);

  const toggle = (key, value) => {
    setLimit(PAGE);
    setFilters((f) => ({ ...f, [key]: f[key].includes(value) ? f[key].filter((x) => x !== value) : [...f[key], value] }));
  };
  const clear = () => setFilters(parseFilters(new URLSearchParams()));
  const hide = cat && cat.group !== "price" && cat.group !== "type" && cat.group !== "material" ? cat.group : null;
  const refineGroup = REFINE[cat ? cat.group : query ? "search" : "all"];

  return (
    <>
      {query ? (
        <div className="mx-auto max-w-[1500px] px-5 pb-6 pt-8 sm:px-10">
          <Breadcrumb query={query} />
          <p className="eyebrow mt-6">Search results</p>
          <h1 className="mt-2 font-display text-4xl text-maroon sm:text-6xl">“{query}”</h1>
          <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-60">{base.length} products</p>
        </div>
      ) : null}

      <div className="mx-auto max-w-[1500px] px-5 sm:px-10">
        <RefineTiles base={base} group={refineGroup} current={slug} />
      </div>

      <div className="mx-auto mt-6 grid max-w-[1500px] gap-10 px-5 pb-16 sm:px-10 lg:grid-cols-[260px_1fr]">
        {/* sidebar */}
        <aside className="hidden lg:block">
          <div className="sticky top-[calc(var(--header-h)+16px)] max-h-[calc(100vh-var(--header-h)-32px)] overflow-y-auto pr-2" data-lenis-prevent>
            <div className="flex items-center justify-between border-b border-line pb-3">
              <p className="font-display text-2xl text-maroon">Filters</p>
              {chips.length ? (
                <button type="button" onClick={clear} className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-600 hover:text-maroon">
                  Clear all
                </button>
              ) : null}
            </div>
            <FilterList base={base} filters={filters} onToggle={toggle} hide={hide} />
          </div>
        </aside>

        <div className="min-w-0">
          {/* toolbar */}
          <div className="sticky-under-header z-30 -mx-5 border-y border-line bg-paper/92 px-5 py-3 backdrop-blur-xl sm:-mx-10 sm:px-10 lg:static lg:mx-0 lg:border-x-0 lg:border-t-0 lg:bg-transparent lg:px-0 lg:pt-0 lg:backdrop-blur-none">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => setDrawer(true)} className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-maroon ring-1 ring-line lg:hidden">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <path d="M4 6h16M7 12h10M10 18h4" />
                  </svg>
                  Filter {chips.length ? `(${chips.length})` : ""}
                </button>
                <p className="text-[12px] text-ink-60">
                  <span className="font-semibold text-ink">{list.length}</span> of {base.length} sarees
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="hidden text-[11px] uppercase tracking-[0.18em] text-ink-60 sm:block" htmlFor="sort">
                  Sort by
                </label>
                <select id="sort" value={sort} onChange={(e) => setSort(e.target.value)} className="cursor-pointer rounded-full bg-white px-3 py-2 text-[12px] font-semibold text-maroon ring-1 ring-line outline-none">
                  {SORTS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <div className="hidden rounded-full bg-white p-1 ring-1 ring-line xl:flex">
                  {[3, 4].map((n) => (
                    <button key={n} type="button" onClick={() => setCols(n)} aria-label={`${n} per row`} className={`flex h-7 w-8 items-center justify-center gap-[2px] rounded-full transition ${cols === n ? "bg-maroon text-ivory" : "text-ink-60"}`}>
                      {Array.from({ length: n }).map((_, i) => (
                        <span key={i} className="h-3 w-[3px] rounded-sm bg-current" />
                      ))}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            {chips.length ? (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {chips.map((c) => (
                  <button key={c.key + c.value} type="button" onClick={() => toggle(c.key, c.value)} className="flex items-center gap-1.5 rounded-full bg-maroon/5 py-1.5 pl-3 pr-2 text-[12px] text-maroon ring-1 ring-maroon/15 transition hover:bg-maroon/10">
                    {c.label}
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-maroon/10 text-[10px]">✕</span>
                  </button>
                ))}
                <button type="button" onClick={clear} className="px-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-600">
                  Clear all
                </button>
              </div>
            ) : null}
          </div>

          {/* grid */}
          <div className="mt-8">
            {list.length === 0 ? (
              <Empty cat={cat} filtered={base.length > 0} onClear={clear} />
            ) : (
              <motion.div layout className={`grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-5 md:grid-cols-3 ${cols === 4 ? "xl:grid-cols-4" : ""}`}>
                <AnimatePresence mode="popLayout">
                  {list.slice(0, limit).map((p, i) => (
                    <ProductCard key={p.slug} p={p} index={i} />
                  ))}
                </AnimatePresence>
              </motion.div>
            )}
            {list.length > limit ? (
              <div className="mt-14 flex flex-col items-center gap-3">
                <p className="text-xs text-ink-60">
                  Showing {limit} of {list.length}
                </p>
                <div className="h-1 w-48 overflow-hidden rounded-full bg-line">
                  <div className="h-full bg-gold" style={{ width: `${(limit / list.length) * 100}%` }} />
                </div>
                <button type="button" onClick={() => setLimit((l) => l + PAGE)} className="btn-ghost mt-2">
                  Load more sarees
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* mobile filter drawer */}
      <AnimatePresence>
        {drawer ? (
          <motion.div initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="fixed inset-0 z-[95] flex flex-col bg-paper lg:hidden" data-lenis-prevent>
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <p className="font-display text-2xl text-maroon">Filters</p>
              <button type="button" onClick={() => setDrawer(false)} className="text-xs uppercase tracking-[0.25em] text-maroon">
                Close ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5">
              <FilterList base={base} filters={filters} onToggle={toggle} hide={hide} />
            </div>
            <div className="flex gap-3 border-t border-line p-4">
              <button type="button" onClick={clear} className="btn-ghost flex-1">
                Clear
              </button>
              <button type="button" onClick={() => setDrawer(false)} className="btn-primary flex-[2]">
                Show {list.length} sarees
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

function ResultsFallback() {
  return (
    <div className="mx-auto grid max-w-[1500px] gap-10 px-5 pb-16 pt-6 sm:px-10 lg:grid-cols-[260px_1fr]">
      <div className="hidden space-y-4 lg:block">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-10 animate-pulse rounded-lg bg-ivory" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-5 md:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="aspect-[3/4] animate-pulse rounded-[24px] bg-ivory" />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  SEO footer: every way into the catalogue                            */
/* ------------------------------------------------------------------ */

function ExploreMore({ cat }) {
  const { categoryCount, GROUPS, PRICE_BANDS, valuesOf } = useCatalog();
  const groups = [...GROUPS.map((g) => ({ key: g.key, label: `Sarees by ${g.label.toLowerCase()}`, values: valuesOf(g.key) })), { key: "price", label: "Sarees by price", values: PRICE_BANDS }];
  return (
    <section className="mx-auto max-w-[1500px] px-5 pb-10 sm:px-10">
      <div className="border-t border-line pt-12">
        <p className="eyebrow">Explore more</p>
        <h2 className="mt-2 font-display text-3xl text-maroon sm:text-4xl">{cat ? `More ways to shop beyond ${cat.name}` : "Every way into the house"}</h2>
        <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => {
            const vals = g.values.filter((v) => categoryCount(v.slug) && v.slug !== cat?.slug);
            if (!vals.length) return null;
            return (
              <div key={g.key}>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink">{g.label}</p>
                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5">
                  {vals.map((v) => (
                    <Link key={v.slug} href={`/collections/${v.slug}`} className="text-[13px] text-ink-60 underline-offset-4 hover:text-maroon hover:underline">
                      {g.key === "price" ? `Sarees ${v.label.toLowerCase()}` : `${v.label} sarees`}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default function CollectionView({ slug = null, search = false }) {
  const { PRODUCTS, getCategory, productsIn } = useCatalog();
  const cat = slug ? getCategory(slug) : null;
  const count = slug ? productsIn(slug).length : PRODUCTS.length;
  return (
    <div className="pt-[var(--header-h)]">
      {search ? null : <Banner cat={cat} count={count} />}
      <Suspense fallback={<ResultsFallback />}>
        <Results slug={cat ? cat.slug : null} cat={cat} />
      </Suspense>
      <ExploreMore cat={cat} />
    </div>
  );
}
