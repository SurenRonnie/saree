"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRoutePath } from "@/components/providers/RoutePath";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { formatINR } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProvider";
import { useLenis } from "@/components/providers/SmoothScroll";
import { useCatalog } from "@/components/providers/CatalogProvider";

const POPULAR = ["Kanjivaram", "Bridal", "Banarasi", "Georgette", "Red", "Organza", "Under ₹2,999", "Party wear"];

function Announcement() {
  const { ANNOUNCEMENTS } = useCatalog();
  const [i, setI] = useState(0);
  const n = ANNOUNCEMENTS.length;
  useEffect(() => {
    if (n < 2) return;
    const id = setInterval(() => setI((x) => (x + 1) % n), 3800);
    return () => clearInterval(id);
  }, [n]);
  if (!n) return <div className="h-9 bg-maroon" aria-hidden />;
  return (
    <div className="relative z-[60] flex h-9 items-center justify-center overflow-hidden bg-maroon text-ivory">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.p
          key={i}
          initial={{ y: 18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -18, opacity: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="text-[10.5px] font-medium uppercase tracking-[0.28em]"
        >
          <span className="mr-2 text-gold">✦</span>
          {ANNOUNCEMENTS[i % n]}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}

function Logo({ className = "" }) {
  const { SITE } = useCatalog();
  return (
    <Link href="/" className={`group flex flex-col items-center leading-none ${className}`} aria-label={`${SITE.name} home`}>
      <span className="font-display text-[26px] font-medium uppercase tracking-[0.38em] text-maroon sm:text-[30px]">{SITE.name}</span>
      <span className="mt-1 flex items-center gap-2 text-[7.5px] font-semibold uppercase tracking-[0.42em] text-gold-600 sm:text-[8px]">
        <span className="h-px w-4 bg-gold/70 transition-all duration-500 group-hover:w-7" />
        {SITE.tagline}
        <span className="h-px w-4 bg-gold/70 transition-all duration-500 group-hover:w-7" />
      </span>
    </Link>
  );
}

const Icon = ({ children, size = 20, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" {...p}>
    {children}
  </svg>
);
const SearchIcon = (p) => (
  <Icon {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M20 20l-4-4" />
  </Icon>
);

/* ------------------------------------------------------------------ */
/*  Category bar                                                        */
/* ------------------------------------------------------------------ */

const NAV = [
  { key: "new", label: "New Arrivals", href: "/collections/new-arrivals", dot: true },
  { key: "type", label: "Saree Type", href: "/categories#type", mega: "columns" },
  { key: "material", label: "Fabric", href: "/categories#material", mega: "columns" },
  { key: "occasion", label: "Occasion", href: "/categories#occasion", mega: "occasion" },
  { key: "colour", label: "Colour", href: "/categories#colour", mega: "colour" },
  { key: "price", label: "Price", href: "/categories#price", mega: "price", wide: true },
  { key: "collection", label: "Collections", href: "/categories#collection", mega: "collection" },
  { key: "bridal", label: "Bridal", href: "/collections/bridal", tone: "text-maroon", wide: true },
  { key: "budget", label: "Under ₹2,999", href: "/collections/under-2999", tone: "text-[#137a43]" },
  { key: "sale", label: "Sale", href: "/collections/sale", tone: "text-[#d0263a]" },
];

function Count({ n }) {
  return n ? <span className="text-[10px] tabular-nums text-ink-60/70">{n}</span> : <span className="text-[9px] uppercase tracking-[0.14em] text-gold-600/70">soon</span>;
}

function ColumnsPanel({ groupKey, onClose }) {
  const { categoryCount, getCategory, groupOf } = useCatalog();
  const g = groupOf(groupKey);
  const first = g.sections[0].values.find((v) => categoryCount(v.slug)) || g.sections[0].values[0];
  const [hover, setHover] = useState(first.slug);
  const c = getCategory(hover);
  return (
    <div className="grid grid-cols-12 gap-10">
      <div className="col-span-9 grid grid-cols-3 gap-8">
        {g.sections.map((s) => (
          <div key={s.title}>
            <p className="eyebrow mb-3">{s.title}</p>
            <ul className="space-y-0.5">
              {s.values.map((v) => {
                const n = categoryCount(v.slug);
                return (
                  <li key={v.slug}>
                    <Link
                      href={`/collections/${v.slug}`}
                      onMouseEnter={() => setHover(v.slug)}
                      onClick={onClose}
                      className={`group flex items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 text-[14px] transition ${hover === v.slug ? "bg-ivory text-maroon" : n ? "text-ink/85 hover:text-maroon" : "text-ink/45"}`}
                    >
                      <span className="transition-transform duration-300 group-hover:translate-x-1">{v.label}</span>
                      <Count n={n} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className="col-span-3">
        <Link href={`/collections/${c.slug}`} onClick={onClose} className="group relative block h-full min-h-[320px] overflow-hidden rounded-[20px] bg-ivory">
          <AnimatePresence initial={false}>
            <motion.div key={c.slug} initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-0">
              <Image src={c.image} alt="" fill sizes="320px" className={c.imageKind === "hanger" ? "object-contain object-top p-6" : "object-cover"} style={{ objectPosition: c.focus }} />
            </motion.div>
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/5 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 text-ivory">
            {c.native ? <p className="text-xs text-gold-100">{c.native}</p> : null}
            <p className="font-display text-2xl leading-tight">{c.name}</p>
            <p className="mt-1 line-clamp-2 text-xs text-ivory/80">{c.blurb}</p>
            <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-100">Shop {categoryCount(c.slug) || ""} →</p>
          </div>
        </Link>
      </div>
    </div>
  );
}

function OccasionPanel({ onClose }) {
  const { categoryCount, getCategory, valuesOf } = useCatalog();
  return (
    <div className="grid grid-cols-5 gap-3">
      {valuesOf("occasion").map((v) => {
        const c = getCategory(v.slug);
        return (
          <Link key={v.slug} href={`/collections/${v.slug}`} onClick={onClose} className="group relative h-[150px] overflow-hidden rounded-2xl" style={{ background: `linear-gradient(135deg, ${v.tone[0]}, ${v.tone[1]})` }}>
            <div className="absolute inset-y-0 right-0 w-[55%] overflow-hidden">
              <Image src={c.image} alt="" fill sizes="160px" className="object-cover opacity-90 transition-transform duration-700 group-hover:scale-110" style={{ objectPosition: c.focus, maskImage: "linear-gradient(to right, transparent, #000 45%)", WebkitMaskImage: "linear-gradient(to right, transparent, #000 45%)" }} />
            </div>
            <div className="relative flex h-full flex-col justify-end p-4 text-ivory">
              {v.native ? <p className="text-[11px] text-gold-100/90">{v.native}</p> : null}
              <p className="font-display text-xl leading-none">{v.label}</p>
              <p className="mt-1.5 text-[10px] uppercase tracking-[0.2em] text-ivory/70">{categoryCount(v.slug)} sarees →</p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

function ColourPanel({ onClose }) {
  const { categoryCount, valuesOf } = useCatalog();
  return (
    <div className="flex flex-wrap justify-center gap-x-2 gap-y-5 xl:flex-nowrap xl:justify-between">
      {valuesOf("colour").map((v) => (
        <Link key={v.slug} href={`/collections/${v.slug}`} onClick={onClose} className="group flex w-[80px] flex-col items-center gap-2 text-center">
          <span
            className="relative h-14 w-14 rounded-full shadow-[inset_0_-6px_12px_rgba(0,0,0,.18),0_8px_18px_-8px_rgba(0,0,0,.4)] ring-1 ring-black/10 transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-110"
            style={{ background: v.swatch || `radial-gradient(circle at 32% 28%, #ffffff55, transparent 45%), ${v.hex}` }}
          />
          <span className="text-[13px] text-ink/85 group-hover:text-maroon">{v.label}</span>
          <Count n={categoryCount(v.slug)} />
        </Link>
      ))}
    </div>
  );
}

function PricePanel({ onClose }) {
  const { productsIn, PRICE_BANDS } = useCatalog();
  return (
    <div className="grid grid-cols-5 gap-3">
      {PRICE_BANDS.map((b) => {
        const list = productsIn(b.slug);
        return (
          <Link key={b.slug} href={`/collections/${b.slug}`} onClick={onClose} className="group relative overflow-hidden rounded-2xl p-5 text-ivory" style={{ background: `linear-gradient(140deg, ${b.tone[0]}, ${b.tone[1]})` }}>
            <p className="text-[10px] uppercase tracking-[0.24em] text-ivory/70">Sarees</p>
            <p className="mt-1 font-display text-[26px] leading-none">{b.short}</p>
            <p className="mt-2 text-[11px] text-ivory/75">{list.length} styles</p>
            <div className="mt-4 flex -space-x-3">
              {list.slice(0, 4).map((p) => (
                <span key={p.slug} className="relative h-12 w-10 overflow-hidden rounded-lg bg-ivory ring-2 ring-white/70 transition-transform duration-500 group-hover:-translate-y-1">
                  <Image src={p.hanger} alt="" fill sizes="40px" className={p.kind === "hanger" ? "object-contain p-0.5" : "object-cover"} style={{ objectPosition: p.focus }} />
                </span>
              ))}
            </div>
          </Link>
        );
      })}
    </div>
  );
}

function CollectionPanel({ onClose }) {
  const { categoryCount, getCategory, valuesOf } = useCatalog();
  return (
    <div className="grid grid-cols-7 gap-3">
      {valuesOf("collection").map((v) => {
        const c = getCategory(v.slug);
        return (
          <Link key={v.slug} href={`/collections/${v.slug}`} onClick={onClose} className="group">
            <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-ivory">
              <Image src={c.image} alt="" fill sizes="180px" className={`transition-transform duration-700 group-hover:scale-105 ${c.imageKind === "hanger" ? "object-contain object-top p-3" : "object-cover"}`} style={{ objectPosition: c.focus }} />
              {v.slug === "sale" ? <span className="absolute left-2 top-2 rounded-full bg-[#d0263a] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-white">Up to 50% off</span> : null}
            </div>
            <p className="mt-2 font-display text-[17px] leading-tight text-maroon">{v.label}</p>
            <p className="text-[11px] text-ink-60">{categoryCount(v.slug)} sarees</p>
          </Link>
        );
      })}
    </div>
  );
}

function MegaPanel({ item, onClose }) {
  return (
    <AnimatePresence>
      {item ? (
        <motion.div
          key="mega"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-x-0 top-full z-50 border-t border-line bg-paper/98 shadow-[0_40px_80px_-40px_rgba(80,15,36,.35)] backdrop-blur-xl"
        >
          <div className="mx-auto max-w-[1400px] px-10 py-8">
            <div className="mb-5 flex items-end justify-between">
              <p className="font-display text-2xl text-maroon">
                Shop by {item.label.toLowerCase()}
              </p>
              <Link href={item.href} onClick={onClose} className="link-underline text-[10px] font-semibold uppercase tracking-[0.22em] text-maroon">
                See all {item.label.toLowerCase()} →
              </Link>
            </div>
            <AnimatePresence mode="wait">
              <motion.div key={item.key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                {item.mega === "columns" ? <ColumnsPanel groupKey={item.key} onClose={onClose} /> : null}
                {item.mega === "occasion" ? <OccasionPanel onClose={onClose} /> : null}
                {item.mega === "colour" ? <ColourPanel onClose={onClose} /> : null}
                {item.mega === "price" ? <PricePanel onClose={onClose} /> : null}
                {item.mega === "collection" ? <CollectionPanel onClose={onClose} /> : null}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */
/*  Search                                                              */
/* ------------------------------------------------------------------ */

function SearchResults({ q, onPick, compact = false }) {
  const { PRODUCTS, searchCategories, searchProducts } = useCatalog();
  const cats = q.trim() ? searchCategories(q, compact ? 5 : 8) : [];
  const products = q.trim() ? searchProducts(q).slice(0, compact ? 5 : 8) : PRODUCTS.filter((p) => p.collection.includes("trending")).slice(0, compact ? 4 : 8);
  const total = q.trim() ? searchProducts(q).length : 0;
  return (
    <div>
      {!q.trim() ? (
        <>
          <p className="eyebrow mb-3">Popular searches</p>
          <div className="flex flex-wrap gap-2">
            {POPULAR.map((t) => (
              <button key={t} type="button" onClick={() => onPick({ query: t })} className="rounded-full bg-white px-4 py-2 text-[12px] text-ink/80 ring-1 ring-line transition hover:text-maroon hover:ring-gold">
                {t}
              </button>
            ))}
          </div>
        </>
      ) : cats.length ? (
        <>
          <p className="eyebrow mb-3">Categories</p>
          <div className="flex flex-wrap gap-2">
            {cats.map((c) => (
              <button key={c.slug} type="button" onClick={() => onPick({ href: `/collections/${c.slug}` })} className="flex items-center gap-2 rounded-full bg-ivory px-4 py-2 text-[12px] text-maroon ring-1 ring-line transition hover:ring-gold">
                {c.label}
                <span className="text-[10px] uppercase tracking-[0.14em] text-ink-60">{c.group}</span>
              </button>
            ))}
          </div>
        </>
      ) : null}
      <p className="eyebrow mb-3 mt-6">{q.trim() ? `${total} saree${total === 1 ? "" : "s"}` : "Trending now"}</p>
      {products.length ? (
        <div className={`grid gap-3 ${compact ? "grid-cols-1" : "grid-cols-2 sm:grid-cols-4"}`}>
          {products.map((p) => (
            <button key={p.slug} type="button" onClick={() => onPick({ href: `/product/${p.slug}` })} className={`group flex text-left ${compact ? "items-center gap-3 rounded-xl p-1.5 hover:bg-ivory" : "flex-col"}`}>
              <span className={`relative shrink-0 overflow-hidden rounded-xl bg-ivory ${compact ? "h-14 w-11" : "aspect-[3/4] w-full"}`}>
                <Image src={p.hanger} alt="" fill sizes={compact ? "44px" : "220px"} className={p.kind === "hanger" ? "object-contain p-1" : "object-cover"} style={{ objectPosition: p.focus }} />
              </span>
              <span className={compact ? "min-w-0" : "mt-2"}>
                <span className="block truncate font-display text-[16px] leading-tight text-maroon">{p.name}</span>
                <span className="text-xs text-ink-60">
                  {formatINR(p.price)} · {p.color}
                </span>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <p className="text-sm text-ink-60">No sarees match “{q}”. Try a fabric, colour or occasion — like “red georgette” or “wedding silk”.</p>
      )}
      {q.trim() && total ? (
        <button type="button" onClick={() => onPick({ query: q })} className="mt-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-maroon">
          See all {total} results →
        </button>
      ) : null}
    </div>
  );
}

function useSearchGo() {
  const router = useRouter();
  return ({ href, query }) => {
    if (href) router.push(href);
    else if (query) router.push(`/search?q=${encodeURIComponent(query)}`);
  };
}

function InlineSearch() {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const go = useSearchGo();
  const pick = (x) => {
    setOpen(false);
    setQ(x.query && !x.href ? x.query : "");
    box.current?.querySelector("input")?.blur();
    go(x);
  };
  useEffect(() => {
    const onDown = (e) => {
      if (!box.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);
  return (
    <div ref={box} className="relative w-full max-w-[560px]">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) pick({ query: q.trim() });
        }}
        className={`flex items-center rounded-full bg-white ring-1 transition ${open ? "ring-gold shadow-[0_10px_30px_-18px_rgba(80,15,36,.5)]" : "ring-line hover:ring-gold/60"}`}
      >
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
          placeholder="Search Kanjivaram, red bridal, georgette, under ₹2,999…"
          aria-label="Search sarees"
          className="h-11 min-w-0 flex-1 rounded-full bg-transparent pl-5 text-[13.5px] text-ink outline-none placeholder:text-ink/40"
        />
        <button type="submit" aria-label="Search" className="m-1 flex h-9 w-12 items-center justify-center rounded-full bg-maroon text-ivory transition hover:bg-maroon-700">
          <SearchIcon size={17} />
        </button>
      </form>
      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.25 }}
            className="absolute left-0 right-0 top-[calc(100%+10px)] z-[70] max-h-[70vh] overflow-y-auto rounded-[22px] bg-paper p-5 shadow-[0_40px_80px_-30px_rgba(80,15,36,.45)] ring-1 ring-line"
            data-lenis-prevent
          >
            <SearchResults q={q} onPick={pick} compact />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function SearchOverlay({ open, onClose }) {
  const [q, setQ] = useState("");
  const inputRef = useRef(null);
  const go = useSearchGo();
  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 150);
  }, [open]);
  const pick = (x) => {
    onClose();
    go(x);
  };
  return (
    <AnimatePresence>
      {open ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[80] overflow-y-auto bg-paper/97 backdrop-blur-xl" data-lenis-prevent>
          <div className="mx-auto max-w-5xl px-5 pb-16 pt-8 sm:pt-16">
            <div className="flex items-center justify-between">
              <p className="eyebrow">Search the house</p>
              <button onClick={onClose} className="text-xs uppercase tracking-[0.25em] text-maroon" type="button">
                Close ✕
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (q.trim()) pick({ query: q.trim() });
              }}
            >
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Kanjivaram, red, organza…"
                enterKeyHint="search"
                className="mt-5 w-full border-b border-maroon/30 bg-transparent pb-3 font-display text-3xl text-maroon outline-none placeholder:text-ink/25 sm:text-5xl"
              />
            </form>
            <div className="mt-6">
              <SearchResults q={q} onPick={pick} />
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */
/*  Mobile                                                              */
/* ------------------------------------------------------------------ */

const QUICK = [
  ["New", "/collections/new-arrivals"],
  ["Kanjivaram", "/collections/kanjivaram"],
  ["Bridal", "/collections/bridal"],
  ["Banarasi", "/collections/banarasi"],
  ["Under ₹2,999", "/collections/under-2999"],
  ["Georgette", "/collections/georgette"],
  ["Party wear", "/collections/party-wear"],
  ["Sale", "/collections/sale"],
  ["Cotton", "/collections/cotton"],
  ["All categories", "/categories"],
];

function MobileMenu({ open, onClose }) {
  const { CATEGORIES, categoryCount, GROUPS, PRICE_BANDS, valuesOf } = useCatalog();
  const [section, setSection] = useState("type");
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ clipPath: "inset(0 0 100% 0)" }}
          animate={{ clipPath: "inset(0 0 0% 0)" }}
          exit={{ clipPath: "inset(0 0 100% 0)" }}
          transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-[90] overflow-y-auto bg-paper"
          data-lenis-prevent
        >
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-paper px-5 py-4">
            <Logo />
            <button onClick={onClose} type="button" className="text-xs uppercase tracking-[0.25em] text-maroon">
              Close ✕
            </button>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto px-5 pt-5">
            {CATEGORIES.map((c) => (
              <Link key={c.slug} href={`/collections/${c.slug}`} onClick={onClose} className="w-[92px] shrink-0 text-center">
                <span className="relative mx-auto block h-[84px] w-[84px] overflow-hidden rounded-full ring-2 ring-gold/50 ring-offset-2 ring-offset-paper">
                  <Image src={c.image} alt="" fill sizes="84px" className="object-cover" style={{ objectPosition: c.focus }} />
                </span>
                <span className="mt-2 block text-[12px] leading-tight text-maroon">{c.name}</span>
              </Link>
            ))}
          </div>
          <div className="mt-6 px-5">
            {GROUPS.map((g) => (
              <div key={g.key} className="border-b border-line">
                <button type="button" onClick={() => setSection(section === g.key ? null : g.key)} className="flex w-full items-center justify-between py-4 text-left">
                  <span className="font-display text-2xl text-maroon">Shop by {g.label.toLowerCase()}</span>
                  <span className={`text-xl text-gold-600 transition-transform ${section === g.key ? "rotate-45" : ""}`}>+</span>
                </button>
                {section === g.key ? (
                  <div className="pb-5">
                    {g.key === "colour" ? (
                      <div className="grid grid-cols-4 gap-3">
                        {valuesOf("colour").map((v) => (
                          <Link key={v.slug} href={`/collections/${v.slug}`} onClick={onClose} className="flex flex-col items-center gap-1.5 text-[12px] text-ink/80">
                            <span className="h-11 w-11 rounded-full ring-1 ring-black/10" style={{ background: v.swatch || v.hex }} />
                            {v.label}
                          </Link>
                        ))}
                      </div>
                    ) : (
                      g.sections.map((s) => (
                        <div key={s.title} className="mb-3">
                          {g.sections.length > 1 ? <p className="eyebrow mb-2">{s.title}</p> : null}
                          <div className="flex flex-wrap gap-2">
                            {s.values.map((v) => (
                              <Link key={v.slug} href={`/collections/${v.slug}`} onClick={onClose} className={`rounded-full px-3.5 py-2 text-[12.5px] ring-1 ${categoryCount(v.slug) ? "bg-white text-ink/85 ring-line" : "bg-transparent text-ink/40 ring-line/60"}`}>
                                {v.label}
                                {categoryCount(v.slug) ? <span className="ml-1.5 text-[10px] text-ink-60">{categoryCount(v.slug)}</span> : null}
                              </Link>
                            ))}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                ) : null}
              </div>
            ))}
            <div className="border-b border-line py-4">
              <p className="font-display text-2xl text-maroon">Shop by price</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {PRICE_BANDS.map((b) => (
                  <Link key={b.slug} href={`/collections/${b.slug}`} onClick={onClose} className="rounded-xl px-4 py-3 text-ivory" style={{ background: `linear-gradient(140deg, ${b.tone[0]}, ${b.tone[1]})` }}>
                    <span className="block font-display text-lg leading-none">{b.short}</span>
                    <span className="text-[10px] text-ivory/75">{categoryCount(b.slug)} styles</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
          <nav className="space-y-1 px-5 pb-12 pt-4">
            {[
              ["All sarees", "/collections"],
              ["All categories", "/categories"],
              ["Wishlist", "/wishlist"],
              ["Track order", "/track-order"],
              ["Your bag", "/cart"],
            ].map(([l, h]) => (
              <Link key={h} href={h} onClick={onClose} className="block py-2.5 text-[13px] font-semibold uppercase tracking-[0.2em] text-ink/75">
                {l}
              </Link>
            ))}
          </nav>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */

export default function Header() {
  const pathname = useRoutePath();
  const lenis = useLenis();
  const { totals, wishlist, setDrawerOpen, cartBump, cartIconRef, hydrated } = useStore();
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mega, setMega] = useState(null);
  const [search, setSearch] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [bump, setBump] = useState(false);
  const last = useRef(0);
  const intent = useRef(null);

  // expose header visibility so sticky toolbars can tuck up under it
  useEffect(() => {
    document.documentElement.dataset.header = hidden && !mega ? "hidden" : "shown";
  }, [hidden, mega]);

  useEffect(() => {
    if (!lenis) return;
    const onScroll = ({ scroll }) => {
      setScrolled(scroll > 40);
      if (scroll > 260 && scroll > last.current + 4) setHidden(true);
      else if (scroll < last.current - 4) setHidden(false);
      last.current = scroll;
    };
    lenis.on("scroll", onScroll);
    return () => lenis.off("scroll", onScroll);
  }, [lenis]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- close overlays on navigation
    setMega(null);
    setSearch(false);
    setMobile(false);
    setHidden(false);
  }, [pathname]);

  useEffect(() => {
    if (!cartBump) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- trigger the bag bounce
    setBump(true);
    const id = setTimeout(() => setBump(false), 600);
    return () => clearTimeout(id);
  }, [cartBump]);

  useEffect(() => {
    if (!lenis) return;
    if (search || mobile) lenis.stop();
    else lenis.start();
  }, [search, mobile, lenis]);

  const openMega = (item) => {
    clearTimeout(intent.current);
    intent.current = setTimeout(() => setMega(item.mega ? item : null), mega ? 60 : 140);
  };
  const closeMega = () => {
    clearTimeout(intent.current);
    setMega(null);
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)] ${hidden && !mega ? "-translate-y-full" : "translate-y-0"}`}
        onMouseLeave={closeMega}
      >
        <Announcement />
        <div className={`relative transition-[background-color,box-shadow] duration-500 ${scrolled || mega ? "bg-paper/95 shadow-[0_1px_0_0_var(--color-line)] backdrop-blur-xl" : "bg-paper/80 backdrop-blur-md"}`}>
          {/* row: logo · search · actions */}
          <div className="mx-auto grid h-16 max-w-[1500px] grid-cols-[auto_1fr_auto] items-center gap-4 px-4 sm:px-8 lg:h-[70px] lg:grid-cols-[260px_1fr_260px]">
            <button className="flex items-center text-maroon lg:hidden" onClick={() => setMobile(true)} aria-label="Open menu" type="button">
              <Icon>
                <path d="M3 7h18M3 12h12M3 17h18" />
              </Icon>
            </button>
            <Logo className="justify-self-center lg:items-start lg:justify-self-start" />
            <div className="hidden justify-center lg:flex">
              <InlineSearch />
            </div>
            <div className="flex items-center justify-end gap-0.5 sm:gap-2">
              <button type="button" onClick={() => setSearch(true)} className="rounded-full p-2 text-ink/80 transition hover:bg-maroon/5 hover:text-maroon lg:hidden" aria-label="Search">
                <SearchIcon />
              </button>
              <Link href="/track-order" className="hidden flex-col items-center rounded-xl px-2 py-1 text-ink/75 transition hover:text-maroon lg:flex" aria-label="Track order">
                <Icon size={19}>
                  <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" />
                  <circle cx="7" cy="17.5" r="1.6" />
                  <circle cx="17" cy="17.5" r="1.6" />
                </Icon>
                <span className="mt-0.5 text-[9.5px] font-semibold uppercase tracking-[0.14em]">Track</span>
              </Link>
              <Link href="/wishlist" className="relative hidden flex-col items-center rounded-xl px-2 py-1 text-ink/75 transition hover:text-maroon sm:flex" aria-label="Wishlist">
                <Icon size={19}>
                  <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
                </Icon>
                <span className="mt-0.5 hidden text-[9.5px] font-semibold uppercase tracking-[0.14em] lg:block">Wishlist</span>
                {hydrated && wishlist.length ? <span className="absolute right-2 top-0.5 h-2 w-2 rounded-full bg-gold" /> : null}
              </Link>
              <button
                ref={cartIconRef}
                type="button"
                onClick={() => setDrawerOpen(true)}
                className={`relative flex flex-col items-center rounded-xl px-2 py-1 text-ink/75 transition hover:text-maroon ${bump ? "animate-[bagbump_.6s_ease]" : ""}`}
                aria-label="Open bag"
              >
                <Icon size={19}>
                  <path d="M6 8h12l-1 12H7L6 8z" />
                  <path d="M9 8V7a3 3 0 0 1 6 0v1" />
                </Icon>
                <span className="mt-0.5 hidden text-[9.5px] font-semibold uppercase tracking-[0.14em] lg:block">Bag</span>
                <span className="absolute -top-0.5 right-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-maroon px-1 text-[9.5px] font-semibold text-ivory">{hydrated ? totals.count : 0}</span>
              </button>
            </div>
          </div>

          {/* row: categories */}
          <div className="border-t border-line/70">
            <nav aria-label="Categories" className="no-scrollbar mx-auto flex h-11 max-w-[1500px] items-center gap-2 overflow-x-auto px-4 sm:px-8 lg:hidden">
              {QUICK.map(([l, h]) => (
                <Link
                  key={h}
                  href={h}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11.5px] font-semibold ring-1 transition ${
                    pathname === h ? "bg-maroon text-ivory ring-maroon" : l === "Sale" ? "text-[#d0263a] ring-[#d0263a]/30" : l.startsWith("Under") ? "text-[#137a43] ring-[#137a43]/30" : "bg-white/70 text-ink/80 ring-line"
                  }`}
                >
                  {l}
                </Link>
              ))}
            </nav>
            <nav aria-label="Categories" className="mx-auto hidden h-11 max-w-[1500px] items-center justify-center gap-1 px-8 lg:flex">
              {NAV.map((n) => {
                const active = mega?.key === n.key || pathname === n.href;
                return (
                  <Link
                    key={n.key}
                    href={n.href}
                    onMouseEnter={() => openMega(n)}
                    onFocus={() => n.mega && setMega(n)}
                    className={`relative flex h-full items-center gap-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors xl:px-4 ${n.wide ? "hidden xl:flex" : ""} ${
                      n.tone || (active ? "text-maroon" : "text-ink/75 hover:text-maroon")
                    }`}
                  >
                    {n.dot ? <span className="h-1.5 w-1.5 rounded-full bg-gold" /> : null}
                    {n.label}
                    {n.mega ? (
                      <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className={`transition-transform duration-300 ${mega?.key === n.key ? "rotate-180" : ""}`}>
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    ) : null}
                    <span className={`absolute inset-x-3 bottom-0 h-[2px] origin-left rounded-full bg-gold transition-transform duration-500 ${active ? "scale-x-100" : "scale-x-0"}`} />
                  </Link>
                );
              })}
            </nav>
          </div>
          <MegaPanel item={mega} onClose={closeMega} />
        </div>
        <style>{`@keyframes bagbump{0%{transform:scale(1)}30%{transform:scale(1.25) rotate(-8deg)}60%{transform:scale(.92) rotate(5deg)}100%{transform:scale(1)}}`}</style>
      </header>
      <SearchOverlay open={search} onClose={() => setSearch(false)} />
      <MobileMenu open={mobile} onClose={() => setMobile(false)} />
    </>
  );
}
