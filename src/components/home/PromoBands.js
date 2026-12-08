"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { useCatalog } from "@/components/providers/CatalogProvider";
import { PROMO_THEME } from "@/lib/banner-meta";

/** Offer bands managed in Admin → Hero & Banners (placement "home_promo"). */
export default function PromoBands() {
  const { PROMOS, PRODUCTS } = useCatalog();
  if (!PROMOS?.length) return null;
  return (
    <section className="mx-auto max-w-[1400px] space-y-5 px-5 py-10 sm:px-10">
      {PROMOS.map((b, i) => {
        const th = PROMO_THEME[b.theme] || PROMO_THEME.maroon;
        const product = b.productId ? PRODUCTS.find((p) => p.id === b.productId) : null;
        const image = b.image || product?.images?.[0];
        const href = b.ctaHref || (product ? `/product/${product.slug}` : null);
        const body = (
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.9, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
            className="group grid overflow-hidden rounded-[28px] md:grid-cols-[1.25fr_1fr]"
            style={{ background: th.bg, color: th.fg }}
          >
            <div className="flex flex-col justify-center gap-3 p-8 sm:p-12">
              {b.eyebrow ? (
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em]" style={{ color: th.accent }}>
                  {b.eyebrow}
                </p>
              ) : null}
              {b.badge ? (
                <p className="font-display text-5xl leading-none sm:text-6xl" style={{ color: th.accent }}>
                  {b.badge}
                </p>
              ) : null}
              <h3 className="font-display text-3xl leading-tight sm:text-4xl">{b.title.replace(/\n/g, " ")}</h3>
              {b.subtitle ? <p className="max-w-md text-sm opacity-80">{b.subtitle}</p> : null}
              {href ? (
                <span className="mt-3 inline-flex w-fit items-center gap-2 rounded-full px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] transition group-hover:gap-3" style={{ background: th.fg, color: th.bg }}>
                  {b.ctaLabel || "Shop now"} →
                </span>
              ) : null}
            </div>
            <div className="relative min-h-[240px] md:min-h-[320px]">
              {image ? <Image src={image} alt={b.alt || b.title} fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover transition duration-[1.4s] group-hover:scale-[1.04]" style={{ objectPosition: b.focus || "50% 25%" }} /> : null}
            </div>
          </motion.div>
        );
        return href ? (
          <Link key={b.id} href={href} className="block">
            {body}
          </Link>
        ) : (
          <div key={b.id}>{body}</div>
        );
      })}
    </section>
  );
}
