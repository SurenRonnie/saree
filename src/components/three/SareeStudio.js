"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Html, Lightformer, OrbitControls } from "@react-three/drei";
import { DepthOfField, EffectComposer, N8AO, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import gsap from "gsap";
import { buildSareeMaps, makeWeaveNormal, SAREE_LENGTH, SAREE_WIDTH } from "./fabricMaps";
import { CAMERA, COUNTER_EDGE, delayFor, liftFor, poseAt, ROD_Y, TOURS } from "./sareePoses";

const SEG_L = 440;
const SEG_W = 36;

const LIGHTS = {
  daylight: {
    label: "Daylight",
    bg: "#f3ece0",
    floor: "#f0e9dd",
    room: "#9a8f80",
    key: { color: "#ffffff", intensity: 2.1, pos: [2.5, 4.5, 3] },
    fill: 0.4,
    env: [
      { color: "#fffaf0", intensity: 1.15, pos: [0, 1.6, 5], scale: [6, 3, 1], rot: [0, Math.PI, 0] },
      { color: "#ffffff", intensity: 1.5, pos: [0, 5, 0], scale: [10, 10, 1], rot: [Math.PI / 2, 0, 0] },
      { color: "#fff8ec", intensity: 1.4, pos: [-5, 1, 2], scale: [4, 6, 1], rot: [0, Math.PI / 2, 0] },
      { color: "#ffffff", intensity: 1.2, pos: [5, 2, -2], scale: [4, 6, 1], rot: [0, -Math.PI / 2, 0] },
      { color: "#ffffff", intensity: 1.1, pos: [0, 2.2, -5], scale: [9, 2.5, 1], rot: [0, 0, 0] },
    ],
  },
  showroom: {
    label: "Showroom",
    bg: "#f1e5d1",
    floor: "#ebe0cc",
    room: "#8d7a62",
    key: { color: "#ffe6bf", intensity: 3.2, pos: [0.6, 5, 1.6] },
    fill: 0.35,
    env: [
      { color: "#fffaf0", intensity: 1.15, pos: [0, 1.6, 5], scale: [6, 3, 1], rot: [0, Math.PI, 0] },
      { color: "#ffe9c4", intensity: 3.2, pos: [0, 5, 0], scale: [3, 3, 1], rot: [Math.PI / 2, 0, 0] },
      { color: "#fff3df", intensity: 1.0, pos: [-4, 1.5, 3], scale: [2, 6, 1], rot: [0, Math.PI / 3, 0] },
      { color: "#ffd9a0", intensity: 0.8, pos: [4, 1.5, 3], scale: [2, 6, 1], rot: [0, -Math.PI / 3, 0] },
      { color: "#ffe7c2", intensity: 1.4, pos: [0, 2.5, -5], scale: [7, 2, 1], rot: [0, 0, 0] },
    ],
  },
  diya: {
    label: "Diya glow",
    bg: "#eadabc",
    floor: "#e2cfac",
    room: "#6f5538",
    key: { color: "#ffb25e", intensity: 2.6, pos: [-2.6, 1.0, 2.2] },
    fill: 0.22,
    env: [
      { color: "#fffaf0", intensity: 1.15, pos: [0, 1.6, 5], scale: [6, 3, 1], rot: [0, Math.PI, 0] },
      { color: "#ffb465", intensity: 2.6, pos: [-4, 0.6, 3], scale: [2, 2, 1], rot: [0, Math.PI / 3, 0] },
      { color: "#ff9a3d", intensity: 1.8, pos: [4, 0.6, 3], scale: [2, 2, 1], rot: [0, -Math.PI / 3, 0] },
      { color: "#fff0d6", intensity: 0.6, pos: [0, 5, 0], scale: [6, 6, 1], rot: [Math.PI / 2, 0, 0] },
      { color: "#ffa04a", intensity: 1.2, pos: [0, 1.2, -4], scale: [5, 1.5, 1], rot: [0, 0, 0] },
    ],
  },
};

export const STUDIO_MODES = [
  { id: "folded", label: "Folded", hint: "As it rests on the shop counter" },
  { id: "spread", label: "Unfold", hint: "Flung open across the counter" },
  { id: "drape", label: "Drape", hint: "Pallu falling from a brass stand" },
  { id: "flow", label: "In the air", hint: "Six yards caught in the breeze" },
  { id: "macro", label: "Weave close-up", hint: "Zari, threads & sheen" },
];

/* ------------------------------------------------------------------ */
/*  Thread-level weave layered over the zari relief (two normal maps)  */
/* ------------------------------------------------------------------ */
let weaveDetail = null;
const weaveCacheKey = () => "saree-weave-detail";
function addWeaveDetail(shader) {
  weaveDetail ??= makeWeaveNormal(256, [1, 1]);
  shader.uniforms.detailNormal = { value: weaveDetail };
  shader.uniforms.detailRepeat = { value: new THREE.Vector2(SAREE_LENGTH * 70, SAREE_WIDTH * 70) };
  shader.uniforms.detailScale = { value: 0.42 };
  shader.fragmentShader =
    "uniform sampler2D detailNormal;\nuniform vec2 detailRepeat;\nuniform float detailScale;\n" +
    shader.fragmentShader.replace(
      "#include <normal_fragment_maps>",
      /* glsl */ `
      #ifdef USE_NORMALMAP_TANGENTSPACE
        vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
        mapN.xy *= normalScale;
        vec3 dN = texture2D( detailNormal, vNormalMapUv * detailRepeat ).xyz * 2.0 - 1.0;
        dN.xy *= detailScale;
        mapN = normalize( vec3( mapN.xy + dN.xy, mapN.z * dN.z ) ); // UDN blend
        normal = normalize( tbn * mapN );
      #else
        #include <normal_fragment_maps>
      #endif
      `
    );
}

/* ------------------------------------------------------------------ */
function SareeCloth({ product, mode, onReady, showHotspots }) {
  const matRef = useRef();
  const geom = useMemo(() => new THREE.PlaneGeometry(SAREE_LENGTH, SAREE_WIDTH, SEG_L, SEG_W), []);
  const uv = useMemo(() => {
    const a = geom.attributes.uv.array;
    const U = new Float32Array(a.length / 2);
    const V = new Float32Array(a.length / 2);
    for (let i = 0; i < U.length; i++) {
      U[i] = a[i * 2];
      V[i] = a[i * 2 + 1];
    }
    return { U, V };
  }, [geom]);
  const state = useRef({ mode, prevMode: mode, blend: { v: 1 }, ripple: { v: 0 }, prev: null, first: true });
  const tmp = useMemo(() => [0, 0, 0], []);
  const anchors = useRef([]);
  const hotspotDefs = useMemo(
    () => [
      { u: 0.9, v: 0.5, title: "The pallu", text: "Cross-border bands of woven zari, ending in loose warp threads." },
      { u: 0.64, v: 0.06, title: "Zari border", text: product.zari },
      { u: 0.62, v: 0.6, title: "Body", text: `${product.fabricType} · ${product.weave}` },
    ],
    [product]
  );

  useEffect(() => () => geom.dispose(), [geom]);

  // seed the folded pose so the first frame isn't a flat plane
  useEffect(() => {
    const pos = geom.attributes.position.array;
    for (let i = 0; i < uv.U.length; i++) {
      poseAt(state.current.mode, uv.U[i], uv.V[i], 0, tmp);
      pos[i * 3] = tmp[0];
      pos[i * 3 + 1] = tmp[1];
      pos[i * 3 + 2] = tmp[2];
    }
    geom.attributes.position.needsUpdate = true;
    geom.computeVertexNormals();
    geom.computeBoundingSphere();
  }, [geom, uv, tmp]);

  // Mode morph
  useEffect(() => {
    const s = state.current;
    if (s.mode === mode) return;
    s.prev = Float32Array.from(geom.attributes.position.array);
    s.prevMode = s.mode;
    s.mode = mode;
    gsap.killTweensOf(s.blend);
    s.blend.v = 0;
    gsap.to(s.blend, { v: 1, duration: mode === "flow" ? 2.6 : 2.3, ease: "power2.inOut" });
  }, [mode, geom]);

  // Material maps (built from real fabric photographs). Colour change = shake-out ripple + swap.
  useEffect(() => {
    let alive = true;
    buildSareeMaps(product).then((m) => {
      if (!alive || !matRef.current) return;
      const mat = matRef.current;
      const apply = () => {
        mat.map = m.map;
        mat.roughnessMap = m.rmMap;
        mat.metalnessMap = m.rmMap;
        mat.normalMap = m.relief; // raised zari; the thread-level weave is layered on in the shader
        mat.sheen = (product.fabric.sheen ?? 1) * 0.55;
        // silk glints in its own colour, zari glints gold: tint the sheen with the woven texture itself
        mat.sheenColorMap = m.map;
        mat.sheenColor = new THREE.Color(1.6, 1.55, 1.5);
        mat.transparent = !!product.fabric.sheer;
        mat.opacity = product.fabric.sheer ? 0.86 : 1;
        mat.needsUpdate = true;
      };
      const s = state.current;
      if (s.first) {
        s.first = false;
        apply();
        onReady?.();
      } else {
        gsap.killTweensOf(s.ripple);
        gsap
          .timeline()
          .to(s.ripple, { v: 1, duration: 0.45, ease: "power2.out", onComplete: apply })
          .to(s.ripple, { v: 0, duration: 1.1, ease: "power2.inOut" });
      }
    });
    return () => {
      alive = false;
    };
  }, [product, onReady]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const s = state.current;
    const pos = geom.attributes.position.array;
    const b = s.blend.v;
    const morphing = b < 1 && s.prev;
    const rip = s.ripple.v;
    const { U, V } = uv;
    for (let i = 0; i < U.length; i++) {
      const u = U[i],
        v = V[i];
      poseAt(s.mode, u, v, t, tmp);
      let x = tmp[0],
        y = tmp[1],
        z = tmp[2];
      if (morphing) {
        const d = delayFor(s.mode, u);
        let e = Math.min(1, Math.max(0, (b * 1.6 - d) / 1.0));
        e = e * e * (3 - 2 * e);
        const j = i * 3;
        x = s.prev[j] + (x - s.prev[j]) * e;
        z = s.prev[j + 2] + (z - s.prev[j + 2]) * e;
        y = s.prev[j + 1] + (y - s.prev[j + 1]) * e + Math.sin(e * Math.PI) * liftFor(s.prevMode, s.mode, u);
        z += Math.sin(e * Math.PI) * 0.05 * Math.sin(u * 40 + t * 3);
      }
      if (rip > 0) {
        y += rip * 0.05 * Math.sin(u * 34 - t * 9 + v * 4) * (0.4 + u);
      }
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
    }
    geom.attributes.position.needsUpdate = true;
    geom.computeVertexNormals();

    // hotspot anchors follow the cloth
    hotspotDefs.forEach((h, k) => {
      const g = anchors.current[k];
      if (!g) return;
      const ix = Math.round(h.u * SEG_L);
      const row = Math.round((1 - h.v) * SEG_W);
      const idx = (row * (SEG_L + 1) + ix) * 3;
      g.position.set(pos[idx], pos[idx + 1] + 0.02, pos[idx + 2]);
    });
  });

  return (
    <group>
      <mesh geometry={geom} castShadow receiveShadow frustumCulled={false}>
        <meshPhysicalMaterial
          ref={matRef}
          color="#ffffff"
          roughness={1}
          metalness={1}
          sheen={1}
          sheenRoughness={0.3}
          sheenColor="#ffffff"
          normalScale={new THREE.Vector2(0.55, 0.55)}
          anisotropy={0.4}
          anisotropyRotation={0}
          side={THREE.DoubleSide}
          envMapIntensity={0.9}
          onBeforeCompile={addWeaveDetail}
          customProgramCacheKey={weaveCacheKey}
        />
      </mesh>
      {hotspotDefs.map((h, k) => (
        <group key={h.title} ref={(el) => (anchors.current[k] = el)}>
          {showHotspots ? (
            <Html center zIndexRange={[20, 0]} distanceFactor={3.2} style={{ pointerEvents: "auto" }}>
              <Hotspot title={h.title} text={h.text} />
            </Html>
          ) : null}
        </group>
      ))}
    </group>
  );
}

function Hotspot({ title, text }) {
  const [open, setOpen] = useState(false);
  return (
    <button
      type="button"
      onClick={() => setOpen((o) => !o)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      className="group relative flex items-center gap-2"
      aria-label={title}
    >
      <span className="relative flex h-6 w-6 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-white/60" />
        <span className="relative h-3 w-3 rounded-full border-2 border-white bg-maroon shadow-lg" />
      </span>
      <span
        className={`pointer-events-none absolute left-7 top-1/2 w-52 -translate-y-1/2 rounded-xl bg-white/95 px-3 py-2 text-left shadow-xl ring-1 ring-black/5 backdrop-blur transition-all duration-300 ${
          open ? "translate-x-0 opacity-100" : "-translate-x-1 opacity-0"
        }`}
      >
        <span className="block font-display text-base text-maroon">{title}</span>
        <span className="block text-[11px] leading-snug text-ink-60">{text}</span>
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
const EDGE = 0.02; // counter edge radius (matches the cloth pose)

/** Floor that sweeps up into a back wall — a product-photography cove. */
function makeCyclorama() {
  const g = new THREE.PlaneGeometry(40, 30, 1, 90);
  const p = g.attributes.position;
  const R = 4,
    FLOOR = -0.9,
    FRONT = 12,
    BEND_AT = 17;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const s = 15 - p.getY(i); // 0 at the front, 30 at the top of the wall
    let y, z;
    if (s < BEND_AT) {
      y = FLOOR;
      z = FRONT - s;
    } else if (s < BEND_AT + (Math.PI / 2) * R) {
      const th = (s - BEND_AT) / R;
      y = FLOOR + R * (1 - Math.cos(th));
      z = FRONT - BEND_AT - R * Math.sin(th);
    } else {
      y = FLOOR + R + (s - BEND_AT - (Math.PI / 2) * R);
      z = FRONT - BEND_AT - R;
    }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

/** Procedural teak: warm grain lines with slow figure, drawn once. */
function makeTeak() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#8a5a36";
  g.fillRect(0, 0, 1024, 256);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) {
    const y0 = rnd() * 256;
    const a = 2 + rnd() * 6;
    const f = 0.004 + rnd() * 0.01;
    const ph = rnd() * 6.28;
    g.strokeStyle = rnd() > 0.5 ? `rgba(60,32,15,${0.08 + rnd() * 0.22})` : `rgba(170,115,70,${0.06 + rnd() * 0.15})`;
    g.lineWidth = 0.6 + rnd() * 2.2;
    g.beginPath();
    for (let x = 0; x <= 1024; x += 8) {
      const y = y0 + a * Math.sin(x * f + ph) + 1.5 * Math.sin(x * f * 5.3 + ph);
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 1);
  t.anisotropy = 8;
  return t;
}

function ShopSet({ light, mode }) {
  const stand = useRef();
  const L = LIGHTS[light];
  useFrame((_, dt) => {
    if (!stand.current) return;
    const target = mode === "drape" ? 1 : 0.0001;
    const s = stand.current.scale;
    s.y += (target - s.y) * Math.min(1, dt * 3.2);
    stand.current.visible = s.y > 0.01;
  });
  const brass = { color: "#c9a253", metalness: 1, roughness: 0.28 };
  const { cotton, teak, cyc } = useMemo(() => {
    const cotton = makeWeaveNormal(256, [4.9 * 26, 1.7 * 26]);
    return { cotton, teak: makeTeak(), cyc: makeCyclorama() };
  }, []);
  useEffect(() => () => cyc.dispose(), [cyc]);
  const D = COUNTER_EDGE - EDGE; // half-depth of the flat top
  return (
    <group>
      {/* counter covered with white cotton, the way silk shops display sarees */}
      <mesh position={[0, -EDGE / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[4.9, EDGE, D * 2]} />
        <meshStandardMaterial color="#fbf8f1" roughness={0.97} normalMap={cotton} normalScale={[0.5, 0.5]} />
      </mesh>
      {/* rounded front edge the silk rolls over */}
      <mesh position={[0, -EDGE, D]} rotation={[0, 0, Math.PI / 2]} receiveShadow castShadow>
        <cylinderGeometry args={[EDGE, EDGE, 4.9, 32, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color="#fbf8f1" roughness={0.97} />
      </mesh>
      {/* cotton cover hangs down the front a little */}
      <mesh position={[0, -EDGE - 0.05, COUNTER_EDGE - 0.001]} receiveShadow>
        <planeGeometry args={[4.9, 0.1]} />
        <meshStandardMaterial color="#f7f2e8" roughness={0.97} normalMap={cotton} normalScale={[0.5, 0.5]} />
      </mesh>
      <mesh position={[0, -0.46, 0]} receiveShadow castShadow>
        <boxGeometry args={[4.86, 0.88, D * 2 - 0.004]} />
        <meshStandardMaterial map={teak} roughness={0.42} metalness={0.02} color="#c9a07a" />
      </mesh>
      <mesh position={[0, -0.135, D + 0.004]}>
        <boxGeometry args={[4.88, 0.014, 0.014]} />
        <meshStandardMaterial {...brass} />
      </mesh>
      <mesh position={[0, -0.885, D + 0.004]}>
        <boxGeometry args={[4.88, 0.014, 0.014]} />
        <meshStandardMaterial {...brass} />
      </mesh>
      {/* seamless photographer's cove — no horizon line */}
      <mesh geometry={cyc} receiveShadow>
        <meshStandardMaterial color={L.floor} roughness={1} side={THREE.DoubleSide} />
      </mesh>
      {/* brass display stand */}
      <group ref={stand} scale={[1, 0.0001, 1]}>
        {[-0.8, 0.8].map((x) => (
          <group key={x}>
            <mesh position={[x, ROD_Y / 2, 0]} castShadow>
              <cylinderGeometry args={[0.012, 0.012, ROD_Y, 16]} />
              <meshStandardMaterial {...brass} />
            </mesh>
            <mesh position={[x, 0.008, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.08, 0.016, 32]} />
              <meshStandardMaterial {...brass} />
            </mesh>
            <mesh position={[x, ROD_Y, 0]}>
              <sphereGeometry args={[0.026, 24, 16]} />
              <meshStandardMaterial {...brass} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, ROD_Y, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 1.6, 24]} />
          <meshStandardMaterial {...brass} />
        </mesh>
      </group>
    </group>
  );
}

function Lights({ light }) {
  const L = LIGHTS[light];
  return (
    <>
      <color attach="background" args={[L.bg]} />
      <ambientLight intensity={L.fill} />
      <directionalLight
        position={L.key.pos}
        color={L.key.color}
        intensity={L.key.intensity}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
        shadow-camera-left={-3.2}
        shadow-camera-right={3.2}
        shadow-camera-top={3.2}
        shadow-camera-bottom={-3.2}
        shadow-camera-near={0.5}
        shadow-camera-far={14}
      />
      <Environment key={light} resolution={256} frames={1}>
        {/* the room around the counter: what silk & zari reflect between the softboxes */}
        <mesh scale={40}>
          <sphereGeometry args={[1, 32, 16]} />
          <meshBasicMaterial color={L.room} side={THREE.BackSide} />
        </mesh>
        {L.env.map((e, i) => (
          <Lightformer key={i} form="rect" color={e.color} intensity={e.intensity} position={e.pos} scale={e.scale} rotation={e.rot} />
        ))}
      </Environment>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Photographic finish: contact shadows in every fold, macro depth of field */
function Post({ mode, compact }) {
  const dof = useRef(null);
  const controls = useThree((st) => st.controls);
  useFrame(() => {
    if (dof.current?.target && controls) dof.current.target.copy(controls.target);
  });
  const ao = <N8AO halfRes quality={compact ? "low" : "medium"} aoRadius={0.12} distanceFalloff={0.4} intensity={1.7} color="#2b1408" />;
  if (mode === "macro")
    return (
      <EffectComposer key="macro" multisampling={4}>
        {ao}
        <DepthOfField ref={dof} target={[0, 0, 0]} worldFocusRange={0.1} bokehScale={4.5} />
        <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      </EffectComposer>
    );
  return (
    <EffectComposer key="std" multisampling={4}>
      {ao}
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
    </EffectComposer>
  );
}

/* ------------------------------------------------------------------ */
function CameraRig({ mode, tour, onTourEnd, apiRef }) {
  const { camera, controls } = useThree();
  const tl = useRef(null);

  const kill = useCallback(() => {
    tl.current?.kill();
    tl.current = null;
  }, []);

  const flyTo = useCallback(
    (pos, target, duration = 2.2, ease = "power3.inOut") => {
      if (!controls) return;
      kill();
      const t = gsap.timeline({ onUpdate: () => controls.update() });
      t.to(camera.position, { x: pos[0], y: pos[1], z: pos[2], duration, ease }, 0);
      t.to(controls.target, { x: target[0], y: target[1], z: target[2], duration, ease }, 0);
      tl.current = t;
    },
    [camera, controls, kill]
  );

  useEffect(() => {
    if (!controls) return;
    const c = CAMERA[mode];
    flyTo(c.pos, c.target, 2.4);
  }, [mode, controls, flyTo]);

  useEffect(() => {
    if (!tour || !controls) return;
    const path = TOURS[mode] || TOURS.spread;
    kill();
    const t = gsap.timeline({ onUpdate: () => controls.update(), onComplete: onTourEnd });
    t.to(camera.position, { x: path[0].pos[0], y: path[0].pos[1], z: path[0].pos[2], duration: 1.8, ease: "power2.inOut" }, 0);
    t.to(controls.target, { x: path[0].target[0], y: path[0].target[1], z: path[0].target[2], duration: 1.8, ease: "power2.inOut" }, 0);
    path.slice(1).forEach((k) => {
      const at = t.duration();
      t.to(camera.position, { x: k.pos[0], y: k.pos[1], z: k.pos[2], duration: k.d, ease: "sine.inOut" }, at);
      t.to(controls.target, { x: k.target[0], y: k.target[1], z: k.target[2], duration: k.d, ease: "sine.inOut" }, at);
    });
    tl.current = t;
    return kill;
  }, [tour, mode, controls, camera, kill, onTourEnd]);

  useEffect(() => {
    if (!controls) return;
    const stop = () => {
      if (tl.current) {
        kill();
        onTourEnd?.();
      }
    };
    controls.addEventListener("start", stop);
    return () => controls.removeEventListener("start", stop);
  }, [controls, kill, onTourEnd]);

  useEffect(() => {
    apiRef.current = {
      zoom: (f) => {
        if (!controls) return;
        const dir = camera.position.clone().sub(controls.target);
        const len = THREE.MathUtils.clamp(dir.length() * f, 0.25, 8);
        dir.setLength(len);
        const p = controls.target.clone().add(dir);
        flyTo([p.x, p.y, p.z], [controls.target.x, controls.target.y, controls.target.z], 0.7, "power2.out");
      },
      reset: () => {
        const c = CAMERA[mode];
        flyTo(c.pos, c.target, 1.6);
      },
    };
  }, [controls, camera, flyTo, mode, apiRef]);

  return null;
}

/* ------------------------------------------------------------------ */
export default function SareeStudio({ product, family = [], onSelect, compact = false, bleed = false }) {
  const wrap = useRef(null);
  const api = useRef(null);
  const [mode, setMode] = useState("folded");
  const [light, setLight] = useState("daylight");
  const [tour, setTour] = useState(false);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  const [isFull, setIsFull] = useState(false);
  const [settled, setSettled] = useState(false);
  const autoplayed = useRef(false);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // First time the studio comes into view: the shopkeeper unfolds it for you.
  useEffect(() => {
    if (!ready || !visible || autoplayed.current) return;
    const id = setTimeout(() => {
      autoplayed.current = true;
      setMode((m) => (m === "folded" ? "spread" : m));
    }, 1100);
    return () => clearTimeout(id);
  }, [ready, visible]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hide hotspots while the cloth morphs
    setSettled(false);
    const id = setTimeout(() => setSettled(true), 2600);
    return () => clearTimeout(id);
  }, [mode]);

  useEffect(() => {
    const onFs = () => setIsFull(document.fullscreenElement === wrap.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const onReady = useCallback(() => setReady(true), []);
  const endTour = useCallback(() => setTour(false), []);

  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else wrap.current?.requestFullscreen?.();
  };

  const activeMode = STUDIO_MODES.find((m) => m.id === mode);

  return (
    <div
      ref={wrap}
      data-lenis-prevent
      className={`relative isolate overflow-hidden bg-[#f3ece0] ${isFull ? "h-screen w-screen" : compact ? "h-[70vh] min-h-[520px] rounded-[28px]" : bleed ? "h-[92vh] min-h-[640px]" : "h-[82vh] min-h-[600px] rounded-[28px]"}`}
    >
      <div className="absolute inset-0">
        <Canvas
          shadows="soft"
          dpr={[1, 2]}
          frameloop={visible ? "always" : "never"}
          camera={{ position: [0.55, 0.78, 1.25], fov: 34, near: 0.05, far: 60 }}
          gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.0, preserveDrawingBuffer: false }}
        >
          <Suspense fallback={null}>
            <Lights light={light} />
            <ShopSet light={light} mode={mode} />
            <SareeCloth product={product} mode={mode} onReady={onReady} showHotspots={settled && (mode === "spread" || mode === "drape")} />
            <OrbitControls
              makeDefault
              enableDamping
              dampingFactor={0.08}
              enablePan={false}
              minDistance={0.25}
              maxDistance={7}
              maxPolarAngle={Math.PI * 0.49}
              rotateSpeed={0.7}
              zoomSpeed={0.8}
            />
            <CameraRig mode={mode} tour={tour} onTourEnd={endTour} apiRef={api} />
            <Post mode={mode} compact={compact} />
          </Suspense>
        </Canvas>
      </div>

      {/* loading veil */}
      <div
        className={`pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-[#f3ece0] transition-opacity duration-1000 ${
          ready ? "opacity-0" : "opacity-100"
        }`}
      >
        <div className="relative h-px w-48 overflow-hidden bg-gold/30">
          <div className="absolute inset-y-0 left-0 w-1/3 animate-[loom_1.4s_ease-in-out_infinite] bg-gold" />
        </div>
        <p className="font-display text-2xl italic text-maroon">Weaving your saree…</p>
        <style>{`@keyframes loom{0%{transform:translateX(-100%)}100%{transform:translateX(300%)}}`}</style>
      </div>

      {/* Top bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between p-4 sm:p-6">
        <div className="pointer-events-auto max-w-[60%]">
          <p className="eyebrow">Saree Studio · 3D</p>
          <p className="mt-1 font-display text-2xl leading-tight text-maroon sm:text-3xl">{activeMode?.hint}</p>
          <p className="mt-1 hidden text-xs text-ink-60 sm:block">Drag to look from any angle · scroll or pinch to move closer</p>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <IconBtn label="Zoom in" onClick={() => api.current?.zoom(0.7)}>
            <path d="M12 5v14M5 12h14" />
          </IconBtn>
          <IconBtn label="Zoom out" onClick={() => api.current?.zoom(1.4)}>
            <path d="M5 12h14" />
          </IconBtn>
          <IconBtn label="Reset view" onClick={() => api.current?.reset()}>
            <path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4" />
          </IconBtn>
          <IconBtn label={isFull ? "Exit full screen" : "Full screen"} onClick={toggleFull}>
            {isFull ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
          </IconBtn>
        </div>
      </div>

      {/* Right rail: colours + light */}
      <div className="absolute right-3 top-1/2 z-10 hidden -translate-y-1/2 flex-col gap-4 rounded-2xl bg-white/70 p-3 shadow-[0_10px_40px_-15px_rgba(80,15,36,.35)] ring-1 ring-black/5 backdrop-blur-md sm:flex sm:right-6">
        {family.length > 1 ? (
          <div>
            <p className="mb-2 text-center text-[9px] font-semibold uppercase tracking-[0.25em] text-ink-60">Colour</p>
            <div className="flex flex-col items-center gap-2">
              {family.map((f) => (
                <button
                  key={f.slug}
                  type="button"
                  title={f.color}
                  aria-label={`Show ${f.color}`}
                  onClick={() => onSelect?.(f)}
                  className={`h-8 w-8 rounded-full ring-offset-2 ring-offset-white transition-all duration-300 hover:scale-110 ${
                    f.slug === product.slug ? "ring-2 ring-maroon" : "ring-1 ring-black/10"
                  }`}
                  style={{ background: `radial-gradient(circle at 30% 30%, #fff8 0, transparent 45%), ${f.hex}` }}
                />
              ))}
            </div>
          </div>
        ) : null}
        <div>
          <p className="mb-2 text-center text-[9px] font-semibold uppercase tracking-[0.25em] text-ink-60">Light</p>
          <div className="flex flex-col gap-1.5">
            {Object.entries(LIGHTS).map(([id, l]) => (
              <button
                key={id}
                type="button"
                onClick={() => setLight(id)}
                className={`rounded-full px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] transition ${
                  light === id ? "bg-maroon text-ivory" : "text-ink-60 hover:bg-maroon/5"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom: modes + tour */}
      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-3 p-4 sm:p-6">
        {/* mobile colour + light row */}
        <div className="flex items-center gap-2 sm:hidden">
          {family.map((f) => (
            <button
              key={f.slug}
              type="button"
              aria-label={`Show ${f.color}`}
              onClick={() => onSelect?.(f)}
              className={`h-7 w-7 rounded-full ring-offset-2 ring-offset-[#f3ece0] ${f.slug === product.slug ? "ring-2 ring-maroon" : "ring-1 ring-black/10"}`}
              style={{ background: f.hex }}
            />
          ))}
          <span className="mx-1 h-5 w-px bg-black/10" />
          <select value={light} onChange={(e) => setLight(e.target.value)} className="rounded-full bg-white/80 px-3 py-1.5 text-[11px]">
            {Object.entries(LIGHTS).map(([id, l]) => (
              <option key={id} value={id}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex max-w-full items-center gap-2">
          <div className="no-scrollbar flex max-w-full gap-1 overflow-x-auto rounded-full bg-white/75 p-1.5 shadow-[0_10px_40px_-15px_rgba(80,15,36,.4)] ring-1 ring-black/5 backdrop-blur-md">
            {STUDIO_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setTour(false);
                  setMode(m.id);
                }}
                className={`relative whitespace-nowrap rounded-full px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors duration-300 sm:px-5 ${
                  mode === m.id ? "bg-maroon text-ivory" : "text-ink-60 hover:text-maroon"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              if (mode === "folded" || mode === "macro") setMode("spread");
              setTour((t) => !t);
            }}
            className="flex shrink-0 items-center gap-2 rounded-full bg-gold px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink shadow-lg transition hover:bg-gold-600 hover:text-white"
          >
            {tour ? (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="5" width="4" height="14" />
                <rect x="14" y="5" width="4" height="14" />
              </svg>
            ) : (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <path d="M7 4l13 8-13 8z" />
              </svg>
            )}
            <span className="hidden sm:inline">{tour ? "Pause tour" : "Cinematic tour"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function IconBtn({ label, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex h-10 w-10 items-center justify-center rounded-full bg-white/75 text-maroon shadow-sm ring-1 ring-black/5 backdrop-blur-md transition hover:bg-maroon hover:text-ivory"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </svg>
    </button>
  );
}
