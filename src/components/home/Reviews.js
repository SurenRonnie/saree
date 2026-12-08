"use client";
import { useCatalog } from "@/components/providers/CatalogProvider";

function Card({ r }) {
  return (
    <figure className="w-[340px] shrink-0 rounded-[22px] bg-white p-7 ring-1 ring-line sm:w-[400px]">
      <p className="text-sm tracking-[3px] text-gold">★★★★★</p>
      <blockquote className="mt-4 font-display text-[22px] leading-snug text-ink">“{r.text}”</blockquote>
      <figcaption className="mt-5 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-maroon font-display text-lg text-ivory">{r.name[0]}</span>
        <span>
          <span className="block text-sm font-semibold text-ink">
            {r.name} · <span className="font-normal text-ink-60">{r.city}</span>
          </span>
          <span className="text-xs text-emerald">Verified buyer · {r.product}</span>
        </span>
      </figcaption>
    </figure>
  );
}

export default function Reviews() {
  const { REVIEWS } = useCatalog();
  const a = REVIEWS.slice(0, 4);
  const b = REVIEWS.slice(4);
  return (
    <section className="overflow-hidden bg-ivory py-28 sm:py-36">
      <div className="mx-auto max-w-[1500px] px-5 text-center sm:px-10">
        <p className="eyebrow">Worn. Loved. Remembered.</p>
        <h2 className="mt-4 font-display text-5xl leading-[1.02] text-maroon sm:text-7xl">
          <span className="text-foil">4.9</span> / 5 from 12,000+ women
        </h2>
      </div>
      <div className="group mt-16 space-y-6">
        {[a, b].map((row, k) => (
          <div key={k} className="flex w-max gap-6 group-hover:[animation-play-state:paused]" style={{ animation: `marq ${k ? 46 : 40}s linear infinite ${k ? "reverse" : ""}` }}>
            {[...row, ...row, ...row].map((r, i) => (
              <Card key={i} r={r} />
            ))}
          </div>
        ))}
      </div>
      <style>{`@keyframes marq{from{transform:translateX(0)}to{transform:translateX(-33.333%)}}`}</style>
    </section>
  );
}
