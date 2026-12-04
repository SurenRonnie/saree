"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const STEPS = [
  { t: "The thread", d: "Mulberry silk from Karnataka, twisted three-ply and dyed in small batches until the colour is just right.", img: "/images/photos/spools.webp", alt: "Rows of silk thread cones" },
  { t: "The warp", d: "Thousands of threads are stretched and counted by hand — a single saree can take a week just to set up.", img: "/images/photos/loom-warp.webp", alt: "Warp threads on a loom" },
  { t: "The weave", d: "Two weavers at a pit loom, shuttle flying, foot pedals lifting the jacquard pattern line by line.", img: "/images/photos/loom-hands.webp", alt: "Weaver's hands at a handloom" },
  { t: "The zari", d: "Gold zari is worked into the border and pallu — the korvai interlocked by hand at every pass.", img: "/images/photos/fab-folded.webp", alt: "Folded silk sarees showing gold zari borders" },
  { t: "The heirloom", d: "Eighteen days later, six yards come off the loom — checked, Silk Mark tagged, and folded for you.", img: "/images/sarees/saree-a-1.webp", alt: "Finished maroon Kanchipuram saree on a brass hanger", contain: true },
];

export default function ThreadStory() {
  const root = useRef(null);
  const [step, setStep] = useState(0);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const path = q("[data-thread]")[0];
      const len = path.getTotalLength();
      gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
      gsap.to(path, {
        strokeDashoffset: 0,
        ease: "none",
        scrollTrigger: { trigger: q("[data-steps]")[0], start: "top 60%", end: "bottom 60%", scrub: true },
      });
      // one trigger over all steps: robust to fast flicks / jumps, last step stays lit after leaving
      const n = STEPS.length;
      ScrollTrigger.create({
        trigger: q("[data-steps]")[0],
        start: "top 55%",
        end: "bottom 55%",
        onUpdate: (self) => setStep(Math.min(n - 1, Math.floor(self.progress * n))),
        onLeave: () => setStep(n - 1),
        onLeaveBack: () => setStep(0),
      });
    },
    { scope: root }
  );

  return (
    <section ref={root} className="relative bg-ivory py-28 sm:py-36">
      <div className="mx-auto max-w-[1500px] px-5 sm:px-10">
        <div className="mx-auto max-w-3xl text-center">
          <p className="eyebrow">Heritage</p>
          <h2 className="mt-4 font-display text-5xl leading-[1.02] text-maroon sm:text-7xl">
            From thread <em className="text-gold-600">to timeless</em>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-ink-60">Woven by hand, carried through generations. Follow a single thread from the cone to your shoulders.</p>
        </div>

        <div className="mt-20 grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="sticky top-28 aspect-[4/5] overflow-hidden rounded-[28px] bg-paper shadow-[0_50px_100px_-50px_rgba(80,15,36,.5)]">
              {STEPS.map((s, i) => (
                <div
                  key={s.t}
                  className="absolute inset-0 transition-[clip-path,transform] duration-[1200ms] ease-[cubic-bezier(.76,0,.24,1)]"
                  style={{
                    clipPath: i <= step ? "inset(0% 0% 0% 0%)" : "inset(100% 0% 0% 0%)",
                    zIndex: i,
                  }}
                >
                  <div className={`absolute inset-0 ${s.contain ? "bg-paper" : ""} transition-transform duration-[2000ms] ${i === step ? "scale-100" : "scale-110"}`}>
                    <Image src={s.img} alt={s.alt} fill sizes="(max-width:1024px) 90vw, 680px" className={s.contain ? "object-contain p-10" : "object-cover"} />
                  </div>
                </div>
              ))}
              <div className="absolute bottom-6 left-6 z-10 rounded-full bg-white/85 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-maroon backdrop-blur">
                Step 0{step + 1} / 0{STEPS.length}
              </div>
            </div>
          </div>
          <div data-steps className="relative lg:col-span-6">
            <svg className="pointer-events-none absolute -left-2 top-0 hidden h-full w-16 lg:block" viewBox="0 0 60 1000" preserveAspectRatio="none" aria-hidden>
              <path d="M30 0 C 55 120, 5 220, 30 330 S 55 540, 30 660 S 5 860, 30 1000" fill="none" stroke="#e6dccb" strokeWidth="2" />
              <path data-thread d="M30 0 C 55 120, 5 220, 30 330 S 55 540, 30 660 S 5 860, 30 1000" fill="none" stroke="#c5a059" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
            {STEPS.map((s, i) => (
              <div key={s.t} data-step className="flex min-h-[46vh] flex-col justify-center lg:pl-20">
                <p className={`text-xs font-semibold tracking-[0.3em] transition-colors duration-500 ${step === i ? "text-gold-600" : "text-ink-60/40"}`}>0{i + 1}</p>
                <h3 className={`mt-3 font-display text-5xl transition-all duration-700 sm:text-6xl ${step === i ? "text-maroon" : "text-ink/25"}`}>{s.t}</h3>
                <p className={`mt-4 max-w-md text-[15px] leading-relaxed transition-opacity duration-700 ${step === i ? "text-ink-60 opacity-100" : "opacity-40"}`}>{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
