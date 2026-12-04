"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { makeWeaveNormal } from "./fabricMaps";

/**
 * A length of silk animated on the CPU (real normals → real sheen highlights).
 * The ribbon flutters, twists and travels like a pallu caught in a breeze.
 */
export default function SilkRibbon({
  length = 6,
  width = 1.2,
  segL = 220,
  segW = 26,
  map = null,
  color = "#d8b15a",
  metalness = 0.25,
  roughness = 0.38,
  sheen = 1,
  sheenColor = "#fff2cc",
  amp = 0.35,
  speed = 0.6,
  twist = 0.7,
  phase = 0,
  progress, // optional ref {current:0..1} — sweeps the ribbon across the scene
  sweepFrom = -10,
  sweepTo = 10,
  ...props
}) {
  const mesh = useRef();
  const geom = useMemo(() => {
    const g = new THREE.PlaneGeometry(length, width, segL, segW);
    g.userData.base = g.attributes.position.array.slice();
    return g;
  }, [length, width, segL, segW]);

  const normalMap = useMemo(() => makeWeaveNormal(256), []);
  useEffect(() => () => normalMap.dispose(), [normalMap]);
  useEffect(() => () => geom.dispose(), [geom]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime * speed + phase;
    const pos = geom.attributes.position.array;
    const base = geom.userData.base;
    const off = progress ? THREE.MathUtils.lerp(sweepFrom, sweepTo, progress.current) : 0;
    for (let i = 0; i < pos.length; i += 3) {
      const x0 = base[i];
      const v = base[i + 1];
      const xs = x0 + off;
      const th = twist * Math.sin(x0 * 0.45 - t * 0.9) + 0.25 * Math.sin(x0 * 1.3 + t * 0.7);
      const lift = 0.45 * Math.sin(x0 * 0.55 + t * 1.1) + 0.18 * Math.sin(x0 * 1.6 - t * 1.6);
      const wav = amp * Math.sin(x0 * 0.9 + t * 2.0) + amp * 0.45 * Math.sin(x0 * 2.1 - t * 1.4 + v * 1.8);
      const ripple = 0.035 * Math.sin(x0 * 9.0 - t * 5.0 + v * 3.0);
      pos[i] = xs + 0.08 * Math.sin(v * 2 + t);
      pos[i + 1] = lift + v * Math.cos(th);
      pos[i + 2] = wav + v * Math.sin(th) + ripple;
    }
    geom.attributes.position.needsUpdate = true;
    geom.computeVertexNormals();
  });

  return (
    <mesh ref={mesh} geometry={geom} castShadow receiveShadow {...props}>
      <meshPhysicalMaterial
        map={map}
        color={map ? "#ffffff" : color}
        metalness={metalness}
        roughness={roughness}
        sheen={sheen}
        sheenColor={sheenColor}
        sheenRoughness={0.35}
        normalMap={normalMap}
        normalScale={new THREE.Vector2(0.25, 0.25)}
        side={THREE.DoubleSide}
        clearcoat={0.15}
        clearcoatRoughness={0.6}
      />
    </mesh>
  );
}
