"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import Reveal from "@/components/ui/Reveal";
import { useCatalog } from "@/components/providers/CatalogProvider";

const SareeStudio = dynamic(() => import("@/components/three/SareeStudio"), {
  ssr: false,
  loading: () => <div className="h-[70vh] min-h-[520px] rounded-[28px] bg-[#f3ece0]" />,
});

export default function StudioTeaser() {
  const { PRODUCTS, familyOf } = useCatalog();
  const [p, setP] = useState(PRODUCTS[1]);
  return (
    <section className="bg-paper py-28 sm:py-36">
      <div className="mx-auto grid max-w-[1500px] items-center gap-12 px-5 sm:px-10 lg:grid-cols-12">
        <Reveal className="lg:col-span-4">
          <p className="eyebrow">The 3D Saree Studio</p>
          <h2 className="mt-4 font-display text-5xl leading-[1.02] text-maroon sm:text-6xl">
            Unfolded for you, <em className="text-gold-600">just like in the shop</em>
          </h2>
          <p className="mt-6 text-ink-60">
            In a traditional Surat silk shop, the salesman flings the saree open across the white counter so you can see the body, the border and the pallu. We rebuilt that moment in 3D — with the real woven fabric.
          </p>
          <ul className="mt-8 space-y-4">
            {[
              ["Any angle", "Drag to walk around it, pinch to step close to the zari."],
              ["Five ways to see it", "Folded, flung open, draped, flowing in the air, or thread-close."],
              ["Every colour, every light", "Daylight, showroom, or diya glow — watch the zari change."],
            ].map(([a, b]) => (
              <li key={a} className="flex gap-4">
                <span className="mt-1 text-gold">✦</span>
                <span>
                  <span className="block font-display text-xl text-maroon">{a}</span>
                  <span className="text-sm text-ink-60">{b}</span>
                </span>
              </li>
            ))}
          </ul>
          <Link href={`/product/${p.slug}#studio`} className="btn-primary mt-10">
            Open full studio
          </Link>
        </Reveal>
        <div className="lg:col-span-8">
          <SareeStudio product={p} family={familyOf(p)} onSelect={setP} compact />
        </div>
      </div>
    </section>
  );
}
