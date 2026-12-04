"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useStore } from "@/components/providers/StoreProvider";
import { formatINR } from "@/lib/format";

gsap.registerPlugin(ScrollTrigger);

/**
 * The Silk Rail — sarees hanging on a brass rail. Each hanger is a damped pendulum:
 * moving the rail (drag / scroll) makes them swing, hovering nudges them and their neighbours.
 * mode="drag"   → grab & throw horizontally (with inertia)
 * mode="pinned" → section pins and vertical scroll walks you along the rail
 */
export default function SareeRail({ products, mode = "drag", draggable, header = null, className = "" }) {
  const { setQuickView } = useStore();
  const section = useRef(null);
  const viewport = useRef(null);
  const track = useRef(null);
  const items = useRef([]);
  const sim = useRef({ x: 0, target: 0, prevX: 0, prevV: 0, min: 0, dragging: false, moved: 0, bodies: [] });
  const effectiveMode = draggable ? "drag" : mode;

  // physics loop
  useEffect(() => {
    const s = sim.current;
    s.bodies = products.map((_, i) => ({ th: 0, w: 0, phase: i * 1.7, push: 0 }));
    let raf;
    const measure = () => {
      const vw = viewport.current?.clientWidth || 0;
      const tw = track.current?.scrollWidth || 0;
      s.min = Math.min(0, vw - tw);
      s.target = Math.max(s.min, Math.min(0, s.target));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (viewport.current) ro.observe(viewport.current);
    if (track.current) ro.observe(track.current);

    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      s.x += (s.target - s.x) * (s.dragging ? 0.35 : 0.085);
      const v = (s.x - s.prevX) / Math.max(dt, 0.001);
      const a = (v - s.prevV) / Math.max(dt, 0.001);
      s.prevX = s.x;
      s.prevV = v;
      if (track.current) track.current.style.transform = `translate3d(${s.x}px,0,0)`;
      const t = now / 1000;
      s.bodies.forEach((b, i) => {
        const el = items.current[i];
        if (!el) return;
        const breeze = 0.35 * Math.sin(t * 0.9 + b.phase);
        const force = -38 * (b.th - breeze) - 4.2 * b.w - a * 0.0016 + b.push;
        b.push *= 0.82;
        b.w += force * dt;
        b.th += b.w * dt;
        b.th = Math.max(-14, Math.min(14, b.th));
        el.style.transform = `rotate(${b.th}deg)`;
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [products]);

  // pinned scroll mode
  useEffect(() => {
    if (effectiveMode !== "pinned") return;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px)", () => {
      const s = sim.current;
      const st = ScrollTrigger.create({
        trigger: section.current,
        start: "top top",
        end: () => `+=${Math.max(600, -s.min + window.innerHeight * 0.35)}`,
        pin: true,
        scrub: true,
        refreshPriority: 2, // pins higher on the page must measure first
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          s.target = s.min * self.progress;
        },
      });
      // created after layout-effect triggers further down the page: re-measure them all
      ScrollTrigger.refresh();
      return () => st.kill();
    });
    return () => mm.revert();
  }, [effectiveMode]);

  // drag / wheel
  const onPointerDown = (e) => {
    const s = sim.current;
    if (effectiveMode === "pinned" && window.innerWidth >= 768) return;
    s.dragging = true;
    s.moved = 0;
    s.startX = e.clientX;
    s.startTarget = s.target;
    s.lastX = e.clientX;
    s.vel = 0;
    s.pointerId = e.pointerId;
    s.captured = false;
  };
  const onPointerMove = (e) => {
    const s = sim.current;
    if (!s.dragging) return;
    const dx = e.clientX - s.startX;
    s.moved = Math.max(s.moved, Math.abs(dx));
    // capture only once it's clearly a drag, so plain clicks still reach the saree
    if (s.moved > 8 && !s.captured) {
      s.captured = true;
      viewport.current.setPointerCapture?.(s.pointerId);
    }
    s.vel = e.clientX - s.lastX;
    s.lastX = e.clientX;
    let next = s.startTarget + dx;
    if (next > 0) next *= 0.35;
    if (next < s.min) next = s.min + (next - s.min) * 0.35;
    s.target = next;
  };
  const onPointerUp = () => {
    const s = sim.current;
    if (!s.dragging) return;
    s.dragging = false;
    s.target = Math.max(s.min, Math.min(0, s.target + s.vel * 14));
  };
  const onWheel = (e) => {
    if (effectiveMode === "pinned") return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      const s = sim.current;
      s.target = Math.max(s.min, Math.min(0, s.target - e.deltaX));
    }
  };

  const nudge = (i) => {
    const b = sim.current.bodies;
    if (b[i]) b[i].push += 260;
    if (b[i - 1]) b[i - 1].push -= 120;
    if (b[i + 1]) b[i + 1].push += 120;
  };

  const scrollBy = (dir) => {
    const s = sim.current;
    const step = (viewport.current?.clientWidth || 800) * 0.7;
    s.target = Math.max(s.min, Math.min(0, s.target - dir * step));
  };

  return (
    <div ref={section} className={`relative overflow-hidden ${effectiveMode === "pinned" ? "md:h-screen" : ""} ${className}`}>
      {header}
      <div
        ref={viewport}
        className="relative cursor-grab select-none active:cursor-grabbing"
        style={{ touchAction: "pan-y" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
      >
        <div ref={track} className="relative flex w-max items-start gap-6 px-[6vw] pb-10 pt-10 will-change-transform sm:gap-10">
          {/* brass rail */}
          <div className="pointer-events-none absolute left-[2vw] right-[2vw] top-[44px] h-[9px] rounded-full bg-gradient-to-b from-[#f7e5b3] via-[#c9a253] to-[#8d6a2a] shadow-[0_10px_14px_-6px_rgba(80,15,36,.45)]">
            <div className="absolute inset-x-0 top-[1px] h-[2px] rounded-full bg-white/60" />
          </div>
          <div className="pointer-events-none absolute left-[2vw] top-[30px] h-9 w-3 rounded-sm bg-gradient-to-r from-[#8d6a2a] via-[#e9cf8e] to-[#8d6a2a]" />
          <div className="pointer-events-none absolute right-[2vw] top-[30px] h-9 w-3 rounded-sm bg-gradient-to-r from-[#8d6a2a] via-[#e9cf8e] to-[#8d6a2a]" />

          {products.map((p, i) => (
            <div key={p.slug} className="group relative w-[170px] shrink-0 sm:w-[230px]" onMouseEnter={() => nudge(i)}>
              <div ref={(el) => (items.current[i] = el)} className="origin-[50%_14px] will-change-transform">
                <button
                  type="button"
                  className="relative block w-full transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)] group-hover:-translate-y-3"
                  onClick={() => {
                    if (sim.current.moved > 8) return;
                    setQuickView(p);
                  }}
                  aria-label={`Quick view ${p.name}`}
                 
                >
                  <div className="relative aspect-[554/1372] w-full">
                    <Image
                      src={p.hanger}
                      alt={p.name}
                      fill
                      draggable={false}
                      sizes="(max-width:640px) 170px, 230px"
                      className="object-contain object-top drop-shadow-[0_22px_18px_rgba(80,15,36,.22)] transition-[filter] duration-700 group-hover:drop-shadow-[0_34px_26px_rgba(80,15,36,.32)]"
                    />
                  </div>
                </button>
              </div>
              {/* floor shadow */}
              <div className="mx-auto mt-1 h-3 w-3/4 rounded-[50%] bg-maroon/15 blur-md transition-all duration-700 group-hover:w-2/3 group-hover:bg-maroon/10" />
              <div className="mt-3 text-center">
                <p className="font-display text-lg leading-tight text-maroon">{p.name}</p>
                <p className="mt-0.5 text-xs text-ink-60">
                  {p.color} · {formatINR(p.price)}
                </p>
                <p className="mt-2 inline-block translate-y-2 rounded-full bg-maroon px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.22em] text-ivory opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                  Quick view
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
      {effectiveMode === "drag" ? (
        <div className="mx-auto flex max-w-[1400px] justify-end gap-2 px-5 sm:px-10">
          {[-1, 1].map((d) => (
            <button
              key={d}
              type="button"
              aria-label={d < 0 ? "Previous" : "Next"}
              onClick={() => scrollBy(d)}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-maroon/25 text-maroon transition hover:bg-maroon hover:text-ivory"
            >
              {d < 0 ? "←" : "→"}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
