"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { formatINR } from "@/lib/format";
import { PRODUCTS } from "@/lib/products";
import HeroSilk from "./HeroSilk";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const AUTOPLAY = 7000;
const PEDESTAL_FOCUS = [0.64, 0.5];
const PEDESTAL_FOCUS_SM = [0.97, 0.5];
const byCat = (c) => PRODUCTS.find((p) => p.category === c) || PRODUCTS[0];

const SLIDES = [
  {
    kind: "pedestal",
    image: "/images/hero/tissue-pedestal.webp",
    alt: "Ivory and gold Kanchipuram tissue silk saree draped on a stand over a travertine pedestal",
    title: ["The Art of", "Six Yards."],
    copy: "Pure silk, real zari, woven by hand on pit looms. Every saree is made to be handed down.",
    cta: { label: "View collection", href: "/collections" },
    badge: "Pure silk · Real zari",
  },
  {
    kind: "framed",
    image: "/images/photos/cat-banarasi.webp",
    focus: "50% 22%",
    alt: "Woman in a purple Banarasi silk saree with gold zari",
    title: ["Woven in", "Banaras."],
    copy: "Kadhwa butis and jaal patterns from the looms of Varanasi, in pure katan silk with real zari.",
    cta: { label: "Shop Banarasi", href: "/collections/banarasi" },
    badge: "Silk Mark certified",
    product: byCat("banarasi"),
  },
  {
    kind: "framed",
    image: "/images/photos/silk-red2.webp",
    focus: "50% 20%",
    alt: "Bride in a red and pink silk saree with gold zari and temple jewellery",
    title: ["Made for the", "Muhurtham."],
    copy: "Heavy zari heirlooms for the most important morning of her life. Unfold each one in 3D before you choose.",
    cta: { label: "Shop bridal silk", href: "/collections/bridal" },
    badge: "Free shipping · COD",
    product: byCat("bridal"),
  },
];

function HeadingTag({ first, children, ...rest }) {
  return first ? <h1 {...rest}>{children}</h1> : <h2 {...rest}>{children}</h2>;
}

function Arrow({ dir, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={dir < 0 ? "Previous slide" : "Next slide"}
      className="group absolute top-1/2 z-30 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-ink shadow-[0_10px_30px_-12px_rgba(60,30,10,.45)] ring-1 ring-black/5 backdrop-blur transition duration-500 hover:scale-105 hover:bg-maroon hover:text-ivory sm:flex"
      style={dir < 0 ? { left: "clamp(12px, 2vw, 32px)" } : { right: "clamp(12px, 2vw, 32px)" }}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="transition-transform duration-500 group-hover:scale-110">
        {dir < 0 ? <path d="M15 5l-7 7 7 7" /> : <path d="M9 5l7 7-7 7" />}
      </svg>
    </button>
  );
}

function Framed({ slide }) {
  return (
    <>
      <Image src="/images/hero/studio-wall.webp" alt="" fill priority sizes="100vw" className="object-cover" style={{ objectPosition: "30% 50%" }} />
      <div className="absolute inset-0 bg-gradient-to-t from-[#e7d6bf]/70 via-transparent to-transparent" />
      <div className="absolute bottom-[9%] left-1/2 top-[47%] aspect-[3/4] -translate-x-1/2 sm:bottom-[12%] sm:left-auto sm:right-[9%] sm:top-[9%] sm:translate-x-0 lg:right-[11%]">
        {/* plinth */}
        <div className="absolute -bottom-[7%] left-1/2 h-[9%] w-[118%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(ellipse_at_50%_35%,#fbf5ea_0%,#eadcc6_60%,#d9c6aa_100%)] shadow-[0_30px_50px_-18px_rgba(90,55,20,.55)]" />
        <div data-frame className="absolute inset-0 overflow-hidden rounded-t-[999px] rounded-b-[18px] bg-ivory shadow-[0_50px_90px_-40px_rgba(80,40,15,.65)] ring-1 ring-white/70">
          <Image src={slide.image} alt={slide.alt} fill sizes="(max-width:640px) 64vw, 40vw" className="object-cover [filter:sepia(.08)_saturate(.96)]" style={{ objectPosition: slide.focus }} />
          <div className="absolute inset-2.5 rounded-t-[999px] rounded-b-[12px] border border-white/45" />
        </div>
        {slide.product && (
          <Link
            href={`/product/${slide.product.slug}`}
            className="absolute -left-[26%] bottom-[9%] z-10 hidden items-center gap-3 rounded-2xl bg-white/85 p-2 pr-5 shadow-[0_20px_50px_-20px_rgba(80,15,36,.5)] ring-1 ring-white backdrop-blur-xl transition hover:-translate-y-0.5 md:flex"
          >
            <span className="relative h-14 w-11 overflow-hidden rounded-lg bg-ivory">
              <Image src={slide.product.hanger} alt="" fill sizes="44px" className="object-contain p-0.5" />
            </span>
            <span>
              <span className="block text-[9px] font-semibold uppercase tracking-[0.22em] text-gold-600">Worn here</span>
              <span className="block max-w-[180px] truncate font-display text-base leading-tight text-maroon">{slide.product.name}</span>
              <span className="text-xs text-ink-60">from {formatINR(slide.product.price)}</span>
            </span>
          </Link>
        )}
      </div>
    </>
  );
}

export default function Hero() {
  const root = useRef(null);
  const slidesRef = useRef([]);
  const copyRef = useRef([]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [started, setStarted] = useState(false);
  const current = useRef(0);
  const busy = useRef(false);
  const drag = useRef(null);

  // intro once the curtain lifts
  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      gsap.set(slidesRef.current.slice(1), { autoAlpha: 0 });
      gsap.set(copyRef.current.slice(1), { autoAlpha: 0 });
      const first = slidesRef.current[0];
      const firstCopy = copyRef.current[0];
      const intro = gsap.timeline({ paused: true, onComplete: () => setStarted(true) });
      intro
        .from(first.querySelector("[data-media]"), { scale: 1.22, duration: 2.4, ease: "expo.out" }, 0)
        .from(firstCopy.querySelectorAll("[data-line] > span"), { yPercent: 115, duration: 1.3, stagger: 0.1, ease: "expo.out" }, 0.25)
        .from(firstCopy.querySelectorAll("[data-fade]"), { opacity: 0, y: 18, duration: 1, stagger: 0.08, ease: "power3.out" }, 0.6)
        .from(q("[data-chrome]"), { opacity: 0, duration: 1 }, 0.9);
      const play = () => intro.play();
      if (sessionStorage.getItem("varnam.intro")) play();
      else window.addEventListener("varnam:intro-done", play, { once: true });

      // scroll: the photo sinks slowly, copy lifts away
      gsap.to(q("[data-stage]"), {
        yPercent: 14,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
      });
      gsap.to(q("[data-copywrap]"), {
        yPercent: -30,
        opacity: 0,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
      });
      return () => window.removeEventListener("varnam:intro-done", play);
    },
    { scope: root }
  );

  const go = useCallback((to, dir) => {
    const from = current.current;
    const n = SLIDES.length;
    to = ((to % n) + n) % n;
    if (to === from || busy.current) return;
    dir = dir ?? (to > from ? 1 : -1);
    busy.current = true;
    current.current = to;
    setIndex(to);

    const a = slidesRef.current[from];
    const b = slidesRef.current[to];
    const ca = copyRef.current[from];
    const cb = copyRef.current[to];
    const tl = gsap.timeline({
      defaults: { ease: "expo.inOut" },
      onComplete: () => {
        gsap.set(a, { autoAlpha: 0, zIndex: 1 });
        gsap.set(ca, { autoAlpha: 0 });
        gsap.set(b, { zIndex: 2 });
        busy.current = false;
      },
    });
    gsap.set(a, { zIndex: 2 });
    gsap.set(cb, { autoAlpha: 1 });
    gsap.set(b, { autoAlpha: 1, zIndex: 3, clipPath: dir > 0 ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)" });
    tl.to(b, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.35 }, 0)
      .fromTo(b.querySelector("[data-media]"), { xPercent: dir * 18, scale: 1.18 }, { xPercent: 0, scale: 1, duration: 1.6, ease: "expo.out" }, 0.05)
      .to(a.querySelector("[data-media]"), { xPercent: -dir * 14, duration: 1.35 }, 0)
      .to(ca.querySelectorAll("[data-line] > span, [data-fade]"), { opacity: 0, y: -14, duration: 0.45, ease: "power2.in", stagger: 0.03 }, 0)
      .fromTo(cb.querySelectorAll("[data-line] > span"), { yPercent: 115, opacity: 1, y: 0 }, { yPercent: 0, duration: 1.2, stagger: 0.09, ease: "expo.out" }, 0.55)
      .fromTo(cb.querySelectorAll("[data-fade]"), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.07, ease: "power3.out" }, 0.75)
      .set(a.querySelector("[data-media]"), { xPercent: 0 });
    const frame = b.querySelector("[data-frame]");
    if (frame) tl.fromTo(frame, { clipPath: "inset(100% 0% 0% 0% round 999px 999px 18px 18px)" }, { clipPath: "inset(0% 0% 0% 0% round 999px 999px 18px 18px)", duration: 1.5 }, 0.35);
  }, []);

  const next = useCallback(() => go(current.current + 1, 1), [go]);
  const prev = useCallback(() => go(current.current - 1, -1), [go]);

  // autoplay (pauses on hover / when hidden)
  useEffect(() => {
    if (!started || paused) return;
    const id = setTimeout(next, AUTOPLAY);
    return () => clearTimeout(id);
  }, [index, paused, started, next]);

  // keyboard when the hero is on screen
  useEffect(() => {
    const onKey = (e) => {
      if (window.scrollY > innerHeight * 0.6) return;
      if (e.target.closest?.("input,textarea,select")) return;
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  // pointer parallax on the photograph
  useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches) return;
    const el = root.current?.querySelector("[data-parallax]");
    if (!el) return;
    const qx = gsap.quickTo(el, "x", { duration: 1.4, ease: "power3.out" });
    const qy = gsap.quickTo(el, "y", { duration: 1.4, ease: "power3.out" });
    const move = (e) => {
      qx((e.clientX / innerWidth - 0.5) * -18);
      qy((e.clientY / innerHeight - 0.5) * -10);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  // swipe
  const onDown = (e) => {
    if (e.pointerType === "mouse" || e.target.closest("a,button")) return;
    drag.current = { x: e.clientX, y: e.clientY };
  };
  const onUp = (e) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - d.y)) (dx < 0 ? next : prev)();
  };

  return (
    <section
      ref={root}
      aria-roledescription="carousel"
      aria-label="Featured sarees"
      className="relative overflow-hidden bg-[#eadfcf] pt-[var(--header-h)]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        className="relative h-[calc(100svh-var(--header-h))] min-h-[560px] overflow-hidden"
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={() => (drag.current = null)}
      >
        <div data-stage className="absolute inset-0">
          <div data-parallax className="absolute -inset-6">
            {SLIDES.map((s, i) => (
              <div
                key={s.image}
                ref={(el) => (slidesRef.current[i] = el)}
                className="absolute inset-0 overflow-hidden"
                style={{ zIndex: i === 0 ? 2 : 1 }}
                aria-hidden={i !== index}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${SLIDES.length}`}
              >
                <div data-media className={`absolute inset-x-0 bottom-0 will-change-transform ${s.kind === "pedestal" ? "top-[40%] sm:top-0" : "top-0"}`}>
                  {s.kind === "pedestal" ? (
                    <>
                      <Image
                        src={s.image}
                        alt={s.alt}
                        fill
                        priority
                        sizes="100vw"
                        className="object-cover object-[97%_50%] sm:object-[64%_50%]"
                      />
                      <HeroSilk src={s.image} focus={PEDESTAL_FOCUS} focusSm={PEDESTAL_FOCUS_SM} active={index === i} />
                      <div className="absolute inset-x-0 top-0 h-[38%] bg-gradient-to-b from-[#eadfcf] via-[#eadfcf]/60 to-transparent sm:hidden" />
                    </>
                  ) : (
                    <Framed slide={s} />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* soft light so the copy always reads */}
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-full bg-gradient-to-r from-[#f1e7d8]/80 via-[#f1e7d8]/25 to-transparent sm:w-[62%]" />
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-28 bg-gradient-to-b from-[#eadfcf]/60 to-transparent sm:hidden" />

        {/* copy — one stack per slide, cross-animated */}
        <div data-copywrap className="absolute inset-0 z-20">
          {SLIDES.map((s, i) => (
            <div
              key={s.title.join()}
              ref={(el) => (copyRef.current[i] = el)}
              aria-hidden={i !== index}
              className={`absolute inset-0 flex items-start pt-[9vh] sm:items-center sm:pt-0 ${i === index ? "" : "pointer-events-none"}`}
            >
              <div className="w-full px-6 sm:px-[clamp(56px,7vw,120px)]">
                <div className="max-w-[760px]">
                  <p data-fade className="mb-5 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.34em] text-gold-600">
                    <span className="h-px w-8 bg-gold-600/60" />
                    {String(i + 1).padStart(2, "0")} — Varnam Silks
                  </p>
                  <HeadingTag first={i === 0} className="font-display text-[clamp(40px,5.4vw,92px)] font-normal uppercase leading-[0.92] tracking-[0.01em] text-[#2a1810]">
                    {s.title.map((l) => (
                      <span key={l} data-line className="line-mask block">
                        <span className="block">{l}</span>
                      </span>
                    ))}
                  </HeadingTag>
                  <p data-fade className="mt-6 max-w-[380px] text-[14px] leading-relaxed text-[#4b3b2c] sm:text-[15px]">
                    {s.copy}
                  </p>
                  <div data-fade className="mt-8">
                    <Link
                      href={s.cta.href}
                      tabIndex={i === index ? 0 : -1}
                      className="group inline-flex items-center gap-3 rounded-[4px] bg-[#3d1414] px-7 py-3.5 text-[11px] font-semibold uppercase tracking-[0.24em] text-ivory shadow-[0_14px_30px_-14px_rgba(61,20,20,.8)] transition duration-500 hover:bg-maroon-700"
                    >
                      {s.cta.label}
                      <span className="transition-transform duration-500 group-hover:translate-x-1">→</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* top-right badge */}
        <div data-chrome className="pointer-events-none absolute right-[clamp(16px,3vw,40px)] top-5 z-30 hidden sm:block">
          <div className="flex items-center gap-2.5 rounded-full bg-white/75 py-1.5 pl-1.5 pr-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink shadow-sm ring-1 ring-black/5 backdrop-blur">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-maroon text-[11px] text-gold">✦</span>
            <span key={index} className="animate-[badgein_.7s_ease]">{SLIDES[index].badge}</span>
          </div>
        </div>

        <div data-chrome>
          <Arrow dir={-1} onClick={prev} />
          <Arrow dir={1} onClick={next} />
        </div>

        {/* dots with autoplay progress */}
        <div data-chrome className="absolute bottom-6 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2.5">
          {SLIDES.map((s, i) => (
            <button
              key={s.image}
              type="button"
              onClick={() => go(i)}
              aria-label={`Go to slide ${i + 1}`}
              aria-current={i === index}
              className={`relative h-[6px] overflow-hidden rounded-full transition-all duration-700 ${i === index ? "w-10 bg-[#3d1414]/20" : "w-[6px] bg-[#3d1414]/30 hover:bg-[#3d1414]/60"}`}
            >
              {i === index && (
                <span
                  key={`${index}-${paused}-${started}`}
                  className="absolute inset-y-0 left-0 bg-[#3d1414]"
                  style={{
                    width: started && !paused ? undefined : "100%",
                    animation: started && !paused ? `heroprog ${AUTOPLAY}ms linear forwards` : "none",
                  }}
                />
              )}
            </button>
          ))}
        </div>

        <style>{`
          @keyframes heroprog{from{width:0}to{width:100%}}
          @keyframes badgein{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
        `}</style>
      </div>
    </section>
  );
}
