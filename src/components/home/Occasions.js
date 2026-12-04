"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { OCCASIONS } from "@/lib/products";
import { LineReveal } from "@/components/ui/Reveal";

export default function Occasions() {
  const [open, setOpen] = useState(0);
  return (
    <section className="bg-paper py-28 sm:py-36">
      <div className="mx-auto max-w-[1500px] px-5 sm:px-10">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow">Made for your moments</p>
            <LineReveal lines={["A saree for every", "chapter of your story"]} className="mt-4 font-display text-5xl leading-[1.02] text-maroon sm:text-7xl" />
          </div>
        </div>
        <div className="mt-14 flex h-[560px] flex-col gap-3 md:flex-row">
          {OCCASIONS.map((o, i) => (
            <Link
              key={o.name}
              href={o.href}
              onMouseEnter={() => setOpen(i)}
              onFocus={() => setOpen(i)}
              className="group relative min-h-[90px] overflow-hidden rounded-[24px] transition-[flex-grow] duration-[900ms] ease-[cubic-bezier(.76,0,.24,1)]"
              style={{ flexGrow: open === i ? 3.2 : 1, flexBasis: 0 }}
             
            >
              <Image src={o.image} alt={o.name} fill sizes="(max-width:768px) 100vw, 50vw" className={`object-cover transition-transform duration-[1400ms] ${open === i ? "scale-100" : "scale-110"}`} />
              <div className={`absolute inset-0 transition-colors duration-700 ${open === i ? "bg-gradient-to-t from-black/65 via-black/10 to-transparent" : "bg-black/35"}`} />
              <div className="absolute inset-x-0 bottom-0 p-6 text-ivory sm:p-8">
                <p className="text-[10px] uppercase tracking-[0.3em] text-gold-100">0{i + 1}</p>
                <p className={`mt-2 font-display leading-none transition-all duration-700 ${open === i ? "text-5xl" : "text-3xl md:[writing-mode:vertical-rl] md:rotate-180"}`}>{o.name}</p>
                <p className={`mt-3 max-w-xs text-sm text-ivory/85 transition-all duration-700 ${open === i ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}>
                  {o.note} — shop the edit →
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
