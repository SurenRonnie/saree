"use client";

import { useCatalog } from "@/components/providers/CatalogProvider";

/** Scrolling weave names — edited in Admin → Hero & Banners. */
export default function WeaveMarquee() {
  const { MARQUEE } = useCatalog();
  const WORDS = MARQUEE?.length ? MARQUEE : [];
  if (!WORDS.length) return null;
  return (
    <div className="relative overflow-hidden border-y border-line bg-paper py-7">
      <div className="flex w-max animate-[marq2_38s_linear_infinite] items-center gap-10">
        {[...WORDS, ...WORDS, ...WORDS].map((w, i) => (
          <span key={i} className="flex items-center gap-10 font-display text-5xl italic text-transparent sm:text-6xl" style={{ WebkitTextStroke: "1px #a9843f" }}>
            {w}
            <span className="text-2xl not-italic text-gold" style={{ WebkitTextStroke: 0 }}>
              ✦
            </span>
          </span>
        ))}
      </div>
      <style>{`@keyframes marq2{from{transform:translateX(0)}to{transform:translateX(-33.333%)}}`}</style>
    </div>
  );
}
