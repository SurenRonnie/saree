"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/** Floating gold particles that twinkle and drift upward — reads on light backgrounds. */
export default function GoldDust({ count = 420, area = [9, 6, 4], size = 7 }) {
  const mat = useRef();
  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * area[0];
      pos[i * 3 + 1] = (Math.random() - 0.5) * area[1];
      pos[i * 3 + 2] = (Math.random() - 0.5) * area[2];
      seed[i] = Math.random();
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
    return g;
  }, [count, area]);

  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uSize: { value: size }, uHeight: { value: area[1] }, uPixelRatio: { value: 1 } }),
    [size, area]
  );

  useFrame(({ clock, gl }) => {
    uniforms.uTime.value = clock.elapsedTime;
    uniforms.uPixelRatio.value = gl.getPixelRatio();
  });

  return (
    <points geometry={geom}>
      <shaderMaterial
        ref={mat}
        transparent
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          attribute float seed;
          uniform float uTime; uniform float uSize; uniform float uHeight; uniform float uPixelRatio;
          varying float vTw; varying float vSeed;
          void main(){
            vec3 p = position;
            p.y = mod(p.y + uTime * (0.05 + seed * 0.12) + uHeight*0.5, uHeight) - uHeight*0.5;
            p.x += sin(uTime * 0.4 + seed * 12.0) * 0.12;
            p.z += cos(uTime * 0.3 + seed * 9.0) * 0.1;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            vTw = 0.55 + 0.45 * sin(uTime * (1.2 + seed * 2.5) + seed * 40.0);
            vSeed = seed;
            gl_PointSize = uSize * (0.35 + seed) * vTw * uPixelRatio * (4.0 / -mv.z);
          }`}
        fragmentShader={`
          varying float vTw; varying float vSeed;
          void main(){
            vec2 c = gl_PointCoord - 0.5;
            float d = length(c);
            float core = smoothstep(0.5, 0.0, d);
            float star = max(0.0, 1.0 - abs(c.x*c.y)*90.0) * smoothstep(0.5,0.0,d) * step(0.75, vSeed);
            vec3 gold = mix(vec3(0.66,0.50,0.22), vec3(0.98,0.86,0.55), vTw);
            float a = (core * core * 0.9 + star * 0.6) * vTw;
            if (a < 0.02) discard;
            gl_FragColor = vec4(gold, a);
          }`}
      />
    </points>
  );
}
