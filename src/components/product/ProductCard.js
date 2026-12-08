"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { motion } from "motion/react";
import { useStore } from "@/components/providers/StoreProvider";
import { discountPct, formatINR } from "@/lib/format";
import { useCatalog } from "@/components/providers/CatalogProvider";
export default function ProductCard({ p, index = 0 }) {
  const { labelOf } = useCatalog();
  const { addToCart, toggleWish, wishlist, setQuickView, hydrated } = useStore();
  const card = useRef(null);
  const wished = hydrated && wishlist.includes(p.slug);

  // subtle 3D tilt toward the cursor
  const onMove = (e) => {
    const el = card.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg) translateY(-6px)`;
  };
  const onLeave = () => {
    if (card.current) card.current.style.transform = "";
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.8, delay: (index % 4) * 0.06, ease: [0.22, 1, 0.36, 1] }}
      className="group"
    >
      <div
        ref={card}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        className="relative overflow-hidden rounded-[24px] bg-ivory transition-transform duration-500 ease-out will-change-transform"
      >
        <Link href={`/product/${p.slug}`} className="relative block aspect-[3/4]">
          {p.kind === "hanger" ? (
            <>
              <div className="absolute left-[12%] right-[12%] top-[5%] h-[3px] rounded-full bg-gradient-to-r from-gold-600 via-[#f2dea6] to-gold-600 opacity-80" />
              <div className="absolute inset-x-[16%] bottom-[4%] top-[4%] origin-top transition-transform duration-[1200ms] ease-[cubic-bezier(.22,1,.36,1)] group-hover:rotate-[1.6deg] group-hover:scale-[1.03]">
                <Image src={p.hanger} alt={p.name} fill sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw" className="object-contain object-top drop-shadow-[0_22px_18px_rgba(80,15,36,.2)]" />
              </div>
            </>
          ) : (
            <Image src={p.hanger} alt={p.name} fill sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw" className="object-cover transition-transform duration-[1400ms] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.06]" style={{ objectPosition: p.focus }} />
          )}
          {/* weave macro reveal */}
          <div className="absolute bottom-[74px] right-4 h-16 w-16 overflow-hidden rounded-full opacity-0 max-lg:bottom-4 shadow-xl ring-2 ring-white transition-all duration-700 group-hover:h-24 group-hover:w-24 group-hover:opacity-100">
            <Image src={p.fabric.body} alt="" fill sizes="96px" className="scale-150 object-cover transition-transform duration-[1500ms] group-hover:scale-110" />
          </div>
        </Link>
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {p.badge ? <span className="rounded-full bg-white/90 px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-maroon backdrop-blur">{p.badge}</span> : null}
          {discountPct(p.price, p.mrp) >= 20 ? <span className="rounded-full bg-[#d0263a] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-white">{discountPct(p.price, p.mrp)}% off</span> : null}
        </div>
        <button
          type="button"
          onClick={() => toggleWish(p.slug)}
          aria-label="Save to wishlist"
          className={`absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full backdrop-blur transition ${wished ? "bg-maroon text-ivory" : "bg-white/80 text-maroon hover:bg-white"}`}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill={wished ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6">
            <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
          </svg>
        </button>
        <div className="absolute inset-x-3 bottom-3 flex translate-y-[130%] gap-2 transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:translate-y-0 max-lg:hidden">
          <button type="button" onClick={() => setQuickView(p)} className="flex-1 rounded-full bg-white/90 py-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-maroon backdrop-blur transition hover:bg-white">
            Quick view
          </button>
          <button
            type="button"
            onClick={(e) => addToCart(p.slug, 1, { fromEl: e.currentTarget })}
            className="flex-1 rounded-full bg-maroon py-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory transition hover:bg-maroon-700"
          >
            Add to bag
          </button>
        </div>
      </div>
      <div className="mt-4 px-1">
        <div className="flex items-start justify-between gap-3">
          <Link href={`/product/${p.slug}`} className="font-display text-[19px] leading-tight text-maroon sm:text-[22px]">
            {p.name}
          </Link>
          <span className="mt-1 h-4 w-4 shrink-0 rounded-full ring-1 ring-black/10" style={{ background: p.hex }} title={p.color} />
        </div>
        <p className="mt-0.5 truncate text-xs text-ink-60">
          {labelOf(p.type[0])} · {p.fabricType} · {p.color}
        </p>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
          <span className="font-semibold">{formatINR(p.price)}</span>
          <span className="text-xs text-ink-60 line-through">{formatINR(p.mrp)}</span>
          <span className="text-xs font-semibold text-emerald">{discountPct(p.price, p.mrp)}% off</span>
        </div>
        <p className="mt-1 text-[11px] text-ink-60">
          <span className="text-gold">★</span> {p.rating} ({p.reviews}) · <span className="text-emerald">COD</span> · {p.ships}
        </p>
      </div>
    </motion.article>
  );
}
