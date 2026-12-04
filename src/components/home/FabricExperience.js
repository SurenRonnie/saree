"use client";

import Image from "next/image";
import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const NOTES = [
  { k: "01", t: "Mulberry silk", d: "Three-ply twisted yarn — the reason a Kanchipuram stands on its own.", x: "8%", y: "22%" },
  { k: "02", t: "Real zari", d: "Silver thread, electroplated in 24-carat gold, wound by hand.", x: "60%", y: "30%" },
  { k: "03", t: "Korvai join", d: "Body and border woven separately, interlocked thread by thread.", x: "14%", y: "62%" },
];

export default function FabricExperience() {
  const root = useRef(null);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();
      mm.add("(min-width: 768px)", () => {
        const tl = gsap.timeline({
          scrollTrigger: { trigger: root.current, start: "top top", end: "+=260%", scrub: 1, pin: true, anticipatePin: 1, refreshPriority: 1 },
        });
        tl.fromTo(q("[data-frame]"), { clipPath: "inset(26% 18% 8% 18% round 28px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 1, ease: "power2.inOut" }, 0)
          .fromTo(q("[data-img-a]"), { scale: 1.05 }, { scale: 1.6, duration: 2, ease: "none" }, 0)
          .to(q("[data-title]"), { opacity: 0, y: -50, duration: 0.4 }, 0.12)
          .to(q("[data-img-a]"), { opacity: 0, duration: 0.6 }, 1.6)
          .fromTo(q("[data-img-b]"), { scale: 1.4, opacity: 0 }, { scale: 1.0, opacity: 1, duration: 1.2, ease: "power2.out" }, 1.6);
        q("[data-note]").forEach((n, i) => {
          tl.fromTo(n, { opacity: 0, y: 30, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.35 }, 0.9 + i * 0.45).to(n, { opacity: 0, y: -20, duration: 0.3 }, 2.6);
        });
        tl.fromTo(q("[data-final]"), { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.5 }, 2.75);
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <section ref={root} className="relative h-screen overflow-hidden bg-paper max-md:h-auto max-md:py-24">
      <div data-frame className="absolute inset-0 overflow-hidden max-md:relative max-md:mx-5 max-md:aspect-[4/5] max-md:rounded-[28px]">
        <div data-img-a className="absolute inset-0">
          <Image src="/images/photos/fab-zari.webp" alt="Close-up of a crimson silk saree with gold zari borders" fill sizes="100vw" className="object-cover" />
        </div>
        <div data-img-b className="absolute inset-0 opacity-0">
          <Image src="/images/photos/fab-elephant.webp" alt="Woven gold border with elephant motifs" fill sizes="100vw" className="object-cover" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/45" />
      </div>

      <div data-title className="pointer-events-none absolute inset-x-0 top-[8%] z-10 text-center max-md:relative max-md:top-0 max-md:mb-8 max-md:px-5">
        <p className="eyebrow">The fabric experience</p>
        <h2 className="mx-auto mt-4 max-w-5xl font-display text-5xl leading-[1.02] text-maroon sm:text-6xl xl:text-7xl">
          Feel the weave <em className="text-gold">before</em> you wear it
        </h2>
      </div>

      {NOTES.map((n) => (
        <div
          key={n.k}
          data-note
          className="absolute z-10 max-w-xs rounded-2xl bg-white/85 p-5 opacity-0 shadow-2xl ring-1 ring-white backdrop-blur-xl max-md:hidden"
          style={{ left: n.x, top: n.y }}
        >
          <p className="text-[10px] font-semibold tracking-[0.3em] text-gold-600">{n.k}</p>
          <p className="mt-1 font-display text-2xl text-maroon">{n.t}</p>
          <p className="mt-1 text-sm text-ink-60">{n.d}</p>
          <span className="absolute -left-2 top-6 h-4 w-4 rotate-45 bg-white/85" />
        </div>
      ))}

      <div data-final className="absolute inset-x-0 bottom-[10%] z-10 text-center opacity-0 max-md:hidden">
        <p className="font-display text-4xl italic text-ivory drop-shadow-[0_4px_30px_rgba(0,0,0,.5)] sm:text-6xl">Every thread has a story.</p>
      </div>
    </section>
  );
}
