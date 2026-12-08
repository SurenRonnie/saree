"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, Lightformer, useTexture } from "@react-three/drei";
import * as THREE from "three";
import gsap from "gsap";
import SilkRibbon from "@/components/three/SilkRibbon";
import { useLenis } from "@/components/providers/SmoothScroll";
import { useCatalog } from "@/components/providers/CatalogProvider";
function Ribbons({ progress }) {
  const [border, ivory] = useTexture(["/textures/border-temple.jpg", "/textures/ivory.jpg"]);
  border.wrapS = border.wrapT = THREE.MirroredRepeatWrapping;
  border.repeat.set(3.2, 1);
  border.colorSpace = THREE.SRGBColorSpace;
  ivory.wrapS = ivory.wrapT = THREE.MirroredRepeatWrapping;
  ivory.repeat.set(9, 2);
  ivory.colorSpace = THREE.SRGBColorSpace;
  return (
    <>
      <SilkRibbon
        length={18}
        width={3.4}
        segL={260}
        segW={30}
        map={ivory}
        metalness={0.35}
        roughness={0.4}
        sheenColor="#fff4d2"
        amp={0.55}
        twist={0.8}
        speed={0.9}
        progress={progress}
        sweepFrom={-22}
        sweepTo={20}
        position={[0, 0.2, -1]}
        rotation={[0.1, 0, -0.08]}
      />
      <SilkRibbon
        length={16}
        width={1.5}
        segL={240}
        segW={20}
        map={border}
        metalness={0.5}
        roughness={0.35}
        sheenColor="#ffd9a0"
        amp={0.45}
        twist={1.1}
        speed={1.1}
        phase={2}
        progress={progress}
        sweepFrom={-26}
        sweepTo={18}
        position={[0, -0.7, 0.6]}
        rotation={[0.05, 0, 0.12]}
      />
    </>
  );
}

export default function IntroCurtain() {
  const { SITE } = useCatalog();
  const [show, setShow] = useState(false);
  const [done, setDone] = useState(false);
  const root = useRef(null);
  const progress = useRef(0);
  const lenis = useLenis();
  const tl = useRef(null);

  useEffect(() => {
    if (sessionStorage.getItem("varnam.intro")) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the intro plays once per session (client-only flag)
    setShow(true);
  }, []);

  useEffect(() => {
    if (!show) return;
    lenis?.stop();
    const el = root.current;
    const prog = { v: 0 };
    const t = gsap.timeline({
      onComplete: () => {
        sessionStorage.setItem("varnam.intro", "1");
        setDone(true);
        lenis?.start();
        window.dispatchEvent(new Event("varnam:intro-done"));
      },
    });
    t.to(prog, { v: 1, duration: 3.4, ease: "power2.inOut", onUpdate: () => (progress.current = prog.v) }, 0)
      .from(el.querySelectorAll("[data-letter]"), { yPercent: 120, rotate: 8, duration: 1.1, stagger: 0.07, ease: "expo.out" }, 1.2)
      .from(el.querySelector("[data-rule]"), { scaleX: 0, duration: 1.1, ease: "expo.inOut" }, 1.5)
      .from(el.querySelectorAll("[data-sub]"), { opacity: 0, y: 12, duration: 0.8, stagger: 0.1 }, 1.8)
      .to(el.querySelector("[data-canvas]"), { opacity: 0, duration: 0.8 }, 3.0)
      .to(el, { clipPath: "inset(0% 0% 100% 0%)", duration: 1.2, ease: "expo.inOut" }, 3.45);
    tl.current = t;
    return () => t.kill();
  }, [show, lenis]);

  if (!show || done) return null;
  return (
    <div ref={root} className="fixed inset-0 z-[200] bg-paper" style={{ clipPath: "inset(0% 0% 0% 0%)" }}>
      <div data-canvas className="absolute inset-0">
        <Canvas dpr={[1, 1.75]} camera={{ position: [0, 0, 7], fov: 40 }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}>
          <color attach="background" args={["#f8f2e6"]} />
          <ambientLight intensity={0.6} />
          <directionalLight position={[3, 4, 5]} intensity={2.4} />
          <directionalLight position={[-4, -2, 3]} intensity={0.8} color="#ffd9a0" />
          <Environment resolution={128} frames={1}>
            <Lightformer form="rect" intensity={3} position={[0, 4, 3]} scale={[10, 4, 1]} />
            <Lightformer form="rect" intensity={1.5} color="#ffe2b0" position={[-5, 0, 2]} scale={[3, 8, 1]} rotation={[0, Math.PI / 2, 0]} />
          </Environment>
          <Suspense fallback={null}>
            <Ribbons progress={progress} />
          </Suspense>
        </Canvas>
      </div>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <h1 className="flex overflow-hidden font-display text-[16vw] font-medium uppercase leading-none tracking-[0.18em] sm:text-[9vw]">
          {SITE.name.split("").map((c, i) => (
            <span key={i} data-letter className="inline-block text-foil" style={{ paddingBottom: "0.06em" }}>
              {c}
            </span>
          ))}
        </h1>
        <div data-rule className="zari-rule mt-4 w-56 origin-center" />
        <p data-sub className="mt-4 text-[10px] font-semibold uppercase tracking-[0.5em] text-gold-600">
          {SITE.tagline}
        </p>
        <p data-sub className="mt-2 font-display text-lg italic text-maroon/80">
          {SITE.established}
        </p>
      </div>
      <button
        type="button"
        onClick={() => tl.current?.progress(0.92)}
        className="absolute bottom-8 right-8 text-[10px] font-semibold uppercase tracking-[0.3em] text-maroon/70 hover:text-maroon"
      >
        Skip intro →
      </button>
    </div>
  );
}
