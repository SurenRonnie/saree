"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ANNOUNCEMENTS, SITE } from "@/lib/site";
import { CATEGORIES, categoryCount, PRODUCTS } from "@/lib/products";
import { formatINR } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProvider";
import { useLenis } from "@/components/providers/SmoothScroll";

function Announcement() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % ANNOUNCEMENTS.length), 3800);
    return () => clearInterval(id);
  }, []);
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
          {ANNOUNCEMENTS[i]}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}

function Logo({ className = "" }) {
  return (
    <Link href="/" className={`group flex flex-col items-center leading-none ${className}`} aria-label={`${SITE.name} home`}>
      <span className="font-display text-[30px] font-medium uppercase tracking-[0.38em] text-maroon sm:text-[34px]">
        {SITE.name}
      </span>
      <span className="mt-1 flex items-center gap-2 text-[8.5px] font-semibold uppercase tracking-[0.42em] text-gold-600">
        <span className="h-px w-5 bg-gold/70 transition-all duration-500 group-hover:w-8" />
        {SITE.tagline}
        <span className="h-px w-5 bg-gold/70 transition-all duration-500 group-hover:w-8" />
      </span>
    </Link>
  );
}

function MegaMenu({ open, onClose }) {
  const [active, setActive] = useState(0);
  const cat = CATEGORIES[active];
  const featured = PRODUCTS.find((p) => p.category === cat.slug) || PRODUCTS[0];
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-x-0 top-full z-50 border-t border-line bg-paper/98 shadow-[0_40px_80px_-40px_rgba(80,15,36,.35)] backdrop-blur-xl"
          onMouseLeave={onClose}
        >
          <div className="mx-auto grid max-w-[1400px] grid-cols-12 gap-10 px-10 py-10">
            <div className="col-span-4">
              <p className="eyebrow mb-5">Shop by weave</p>
              <ul className="space-y-1">
                {CATEGORIES.map((c, i) => (
                  <li key={c.slug}>
                    <Link
                      href={`/collections/${c.slug}`}
                      onMouseEnter={() => setActive(i)}
                      onClick={onClose}
                      className="group flex items-baseline gap-4 py-1.5"
                    >
                      <span className={`text-[10px] tabular-nums transition-colors ${active === i ? "text-gold-600" : "text-ink-60/50"}`}>
                        0{i + 1}
                      </span>
                      <span
                        className={`font-display text-[28px] leading-none transition-all duration-500 ${
                          active === i ? "translate-x-2 text-maroon italic" : "text-ink/80"
                        }`}
                      >
                        {c.name}
                      </span>
                      <span className="text-[10px] text-ink-60">({categoryCount(c.slug)})</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/collections" onClick={onClose} className="btn-ghost mt-8">
                View all sarees
              </Link>
            </div>
            <div className="col-span-5">
              <div className="relative h-[380px] overflow-hidden rounded-[22px] bg-ivory">
                <AnimatePresence initial={false}>
                  <motion.div
                    key={cat.slug}
                    initial={{ clipPath: "inset(100% 0% 0% 0%)", scale: 1.12 }}
                    animate={{ clipPath: "inset(0% 0% 0% 0%)", scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
                    className="absolute inset-0"
                  >
                    <Image src={cat.image} alt={`Woman wearing a ${cat.name} saree`} fill sizes="560px" className="object-cover" style={{ objectPosition: cat.focus }} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-transparent" />
                    <div className="absolute bottom-0 left-0 p-6 text-ivory">
                      <p className="font-display text-lg italic opacity-90">{cat.tamil}</p>
                      <p className="max-w-xs text-sm opacity-90">{cat.blurb}</p>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
            <div className="col-span-3 flex flex-col">
              <p className="eyebrow mb-4">From the rail</p>
              <Link href={`/product/${featured.slug}`} onClick={onClose} className="group relative flex flex-1 items-end justify-center rounded-[22px] bg-ivory p-4">
                <div className="absolute left-1/2 top-4 h-[3px] w-[80%] -translate-x-1/2 rounded-full bg-gradient-to-r from-gold-600 via-[#f0d99c] to-gold-600" />
                <div className="relative h-[290px] w-full origin-top transition-transform duration-700 group-hover:rotate-[2deg]">
                  <Image src={featured.hanger} alt={featured.name} fill sizes="260px" className="object-contain object-top drop-shadow-[0_18px_20px_rgba(80,15,36,.25)]" />
                </div>
              </Link>
              <p className="mt-3 font-display text-xl text-maroon">{featured.name}</p>
              <p className="text-sm text-ink-60">{formatINR(featured.price)}</p>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

function SearchOverlay({ open, onClose }) {
  const [q, setQ] = useState("");
  const inputRef = useRef(null);
  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 150);
  }, [open]);
  const results = q.trim()
    ? PRODUCTS.filter((p) => `${p.name} ${p.color} ${p.category} ${p.fabricType}`.toLowerCase().includes(q.toLowerCase()))
    : PRODUCTS.slice(0, 4);
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] bg-paper/96 backdrop-blur-xl"
          data-lenis-prevent
        >
          <div className="mx-auto max-w-5xl px-6 pt-20">
            <div className="flex items-center justify-between">
              <p className="eyebrow">Search the house</p>
              <button onClick={onClose} className="text-xs uppercase tracking-[0.25em] text-maroon" type="button">
                Close ✕
              </button>
            </div>
            <input
              ref={inputRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Kanchipuram, maroon, organza…"
              className="mt-6 w-full border-b border-maroon/30 bg-transparent pb-4 font-display text-4xl text-maroon outline-none placeholder:text-ink/25 sm:text-6xl"
            />
            <p className="mt-6 text-xs uppercase tracking-[0.25em] text-ink-60">{q ? `${results.length} results` : "Popular right now"}</p>
            <div className="mt-6 grid grid-cols-2 gap-5 sm:grid-cols-4">
              {results.map((p, i) => (
                <motion.div key={p.slug} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Link href={`/product/${p.slug}`} onClick={onClose} className="group block">
                    <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-ivory">
                      <Image src={p.hanger} alt={p.name} fill sizes="240px" className="object-contain p-4 transition-transform duration-700 group-hover:scale-105" />
                    </div>
                    <p className="mt-2 font-display text-lg leading-tight text-maroon">{p.name}</p>
                    <p className="text-xs text-ink-60">{formatINR(p.price)}</p>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

function MobileMenu({ open, onClose }) {
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ clipPath: "inset(0 0 100% 0)" }}
          animate={{ clipPath: "inset(0 0 0% 0)" }}
          exit={{ clipPath: "inset(0 0 100% 0)" }}
          transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-[90] overflow-y-auto bg-paper"
          data-lenis-prevent
        >
          <div className="flex items-center justify-between px-5 py-5">
            <Logo />
            <button onClick={onClose} type="button" className="text-xs uppercase tracking-[0.25em] text-maroon">
              Close ✕
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 px-5">
            {CATEGORIES.map((c, i) => (
              <motion.div key={c.slug} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + i * 0.05 }}>
                <Link href={`/collections/${c.slug}`} onClick={onClose} className="relative block aspect-[3/4] overflow-hidden rounded-2xl">
                  <Image src={c.image} alt={c.name} fill sizes="50vw" className="object-cover" style={{ objectPosition: c.focus }} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <p className="absolute bottom-3 left-3 font-display text-xl text-ivory">{c.name}</p>
                </Link>
              </motion.div>
            ))}
          </div>
          <nav className="mt-6 space-y-1 px-5 pb-10">
            {[
              ["All sarees", "/collections"],
              ["Wishlist", "/wishlist"],
              ["Track order", "/track-order"],
              ["Your bag", "/cart"],
            ].map(([l, h]) => (
              <Link key={h} href={h} onClick={onClose} className="block border-b border-line py-4 font-display text-2xl text-maroon">
                {l}
              </Link>
            ))}
          </nav>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

const Icon = ({ children, ...p }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" {...p}>
    {children}
  </svg>
);

export default function Header() {
  const pathname = usePathname();
  const lenis = useLenis();
  const { totals, wishlist, setDrawerOpen, cartBump, cartIconRef, hydrated } = useStore();
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mega, setMega] = useState(false);
  const [search, setSearch] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [bump, setBump] = useState(false);
  const last = useRef(0);

  // expose header visibility so sticky toolbars can tuck up under it
  useEffect(() => {
    document.documentElement.dataset.header = hidden && !mega ? "hidden" : "shown";
  }, [hidden, mega]);

  useEffect(() => {
    if (!lenis) return;
    const onScroll = ({ scroll }) => {
      setScrolled(scroll > 40);
      if (scroll > 220 && scroll > last.current + 4) setHidden(true);
      else if (scroll < last.current - 4) setHidden(false);
      last.current = scroll;
    };
    lenis.on("scroll", onScroll);
    return () => lenis.off("scroll", onScroll);
  }, [lenis]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- close overlays on navigation
    setMega(false);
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

  const nav = [
    { label: "Shop", href: "/collections", mega: true },
    { label: "Kanchipuram", href: "/collections/kanchipuram" },
    { label: "Bridal", href: "/collections/bridal" },
    { label: "Banarasi", href: "/collections/banarasi" },
  ];

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)] ${
          hidden && !mega ? "-translate-y-full" : "translate-y-0"
        }`}
      >
        <Announcement />
        <div
          className={`relative transition-[background-color,box-shadow] duration-500 ${
            scrolled || mega ? "bg-paper/90 shadow-[0_1px_0_0_var(--color-line)] backdrop-blur-xl" : "bg-paper/0"
          }`}
        >
          <div className="mx-auto grid h-[76px] max-w-[1500px] grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-8">
            <nav className="hidden items-center gap-8 lg:flex">
              {nav.map((n) => (
                <Link
                  key={n.label}
                  href={n.href}
                  onMouseEnter={() => setMega(!!n.mega)}
                  className="link-underline text-[11px] font-semibold uppercase tracking-[0.22em] text-ink/80 transition-colors hover:text-maroon"
                >
                  {n.label}
                  {n.mega ? <span className="ml-1 inline-block text-gold">+</span> : null}
                </Link>
              ))}
            </nav>
            <button className="flex items-center gap-2 text-maroon lg:hidden" onClick={() => setMobile(true)} aria-label="Open menu" type="button">
              <Icon>
                <path d="M3 7h18M3 12h12M3 17h18" />
              </Icon>
            </button>

            <Logo />

            <div className="flex items-center justify-end gap-1 sm:gap-3">
              <button type="button" onClick={() => setSearch(true)} className="rounded-full p-2 text-ink/80 transition hover:bg-maroon/5 hover:text-maroon" aria-label="Search">
                <Icon>
                  <circle cx="11" cy="11" r="6.5" />
                  <path d="M20 20l-4-4" />
                </Icon>
              </button>
              <Link href="/wishlist" className="relative hidden rounded-full p-2 text-ink/80 transition hover:bg-maroon/5 hover:text-maroon sm:block" aria-label="Wishlist">
                <Icon>
                  <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
                </Icon>
                {hydrated && wishlist.length ? (
                  <span className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-gold" />
                ) : null}
              </Link>
              <button
                ref={cartIconRef}
                type="button"
                onClick={() => setDrawerOpen(true)}
                className={`relative flex items-center gap-2 rounded-full p-2 text-ink/80 transition hover:bg-maroon/5 hover:text-maroon ${bump ? "animate-[bagbump_.6s_ease]" : ""}`}
                aria-label="Open bag"
              >
                <Icon>
                  <path d="M6 8h12l-1 12H7L6 8z" />
                  <path d="M9 8V7a3 3 0 0 1 6 0v1" />
                </Icon>
                <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-maroon px-1 text-[10px] font-semibold text-ivory">
                  {hydrated ? totals.count : 0}
                </span>
              </button>
            </div>
          </div>
          <MegaMenu open={mega} onClose={() => setMega(false)} />
        </div>
        <style>{`@keyframes bagbump{0%{transform:scale(1)}30%{transform:scale(1.25) rotate(-8deg)}60%{transform:scale(.92) rotate(5deg)}100%{transform:scale(1)}}`}</style>
      </header>
      <SearchOverlay open={search} onClose={() => setSearch(false)} />
      <MobileMenu open={mobile} onClose={() => setMobile(false)} />
    </>
  );
}
