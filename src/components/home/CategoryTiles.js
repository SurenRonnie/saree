"use client";

import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/ui/Reveal";
import { useCatalog } from "@/components/providers/CatalogProvider";

const TILES = [
  { slug: "pure-silk", title: "Silk sarees", note: "Silk, in its finest form", image: "/images/categories/silk.webp" },
  { slug: "cotton", title: "Cotton sarees", note: "Light, easy, all day", image: "/images/categories/cotton.webp" },
  { slug: "wedding", title: "Wedding sarees", note: "For the big day", image: "/images/categories/wedding.webp" },
  { slug: null, title: "All sarees", note: "Every colour, every weave", image: "/images/categories/all.webp" },
];

/** The four simplest ways into the shop, right under the hero. */
export default function CategoryTiles() {
  const { categoryCount } = useCatalog();
  const tiles = TILES.filter((t) => !t.slug || categoryCount(t.slug));
  return (
    <section className="bg-paper py-14 sm:py-20" aria-labelledby="category-tiles">
      <div className="mx-auto max-w-[1500px] px-5 sm:px-10">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 sm:mb-8">
          <div>
            <h2 id="category-tiles" className="font-display text-4xl leading-none text-maroon sm:text-5xl">
              Find your saree
            </h2>
            <p className="mt-3 text-[15px] text-ink-60">For every day, and for the days you will remember.</p>
          </div>
          <Link href="/categories" className="border-b border-maroon pb-1 text-[14px] font-medium text-maroon transition-colors hover:border-gold hover:text-gold-600">
            All categories
          </Link>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {tiles.map((t, i) => (
            <Reveal as="li" key={t.title} delay={i * 0.06} y={20}>
              <Link href={t.slug ? `/collections/${t.slug}` : "/collections"} className="group relative block aspect-[4/5] overflow-hidden rounded-lg bg-ivory lg:aspect-[10/11]">
                <Image src={t.image} alt="" fill sizes="(max-width: 1024px) 50vw, 25vw" className="object-cover transition-transform duration-700 ease-silk group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-6">
                  <span className="block font-display text-[24px] font-medium leading-tight sm:text-[32px]">{t.title}</span>
                  <span className="mt-1 block text-[13px] text-white/90 sm:text-[14px]">{t.note}</span>
                </span>
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
