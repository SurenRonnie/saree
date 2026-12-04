"use client";

import { useEffect, useRef } from "react";

/*
 * Living photograph: the real pedestal photo is drawn in WebGL so the pallu
 * can breathe in a soft draught and the zari can catch a moving light.
 * Everything outside the pallu stays pixel-still, so it still reads as a photo.
 */

const VERT = `
attribute vec2 p;
varying vec2 vUv;
void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tex;
uniform vec2 res;      // canvas px
uniform vec2 img;      // image px
uniform vec2 focus;    // object-position (0..1)
uniform float t;
uniform vec2 mouse;    // -1..1, eased
uniform float on;      // 0..1 fade of the motion

vec2 cover(vec2 uv){
  float ra = res.x / res.y, ia = img.x / img.y;
  vec2 s = ra > ia ? vec2(1.0, ia / ra) : vec2(ra / ia, 1.0);
  return (uv - 0.5) * s + 0.5 + (focus - 0.5) * (1.0 - s);
}

void main(){
  vec2 uv = cover(vec2(vUv.x, 1.0 - vUv.y));   // image space, y down

  // ---- pallu region (image space, measured on the photo) ----
  float m = smoothstep(0.665, 0.735, uv.x) * (1.0 - smoothstep(0.935, 0.975, uv.x))
          * smoothstep(0.19, 0.36, uv.y) * (1.0 - smoothstep(0.86, 0.905, uv.y));
  // hangs from the shoulder: further from it, freer it moves
  float hang = smoothstep(0.18, 0.75, distance(uv, vec2(0.69, 0.17)));
  float w = m * hang * on;

  float a = t * 1.05;
  vec2 d;
  d.x = sin(uv.y * 11.0 - a + uv.x * 4.0) * 0.0042
      + sin(uv.y * 23.0 - a * 1.7) * 0.0012;
  d.y = sin(uv.x * 9.0 - a * 0.8) * 0.0018;
  // tassels flick a touch more
  float tassel = smoothstep(0.78, 0.86, uv.y) * smoothstep(0.8, 0.9, uv.x);
  d.x += sin(uv.x * 60.0 - a * 2.3) * 0.0016 * tassel;
  vec2 suv = uv + d * w;

  vec3 c = texture2D(tex, suv).rgb;

  // ---- light on the zari: a slow diagonal glint, steered by the pointer ----
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  float gold = smoothstep(0.42, 0.75, lum) * smoothstep(0.02, 0.12, c.r - c.b);
  float saree = smoothstep(0.585, 0.625, uv.x) * (1.0 - smoothstep(0.94, 0.98, uv.x))
              * smoothstep(0.07, 0.12, uv.y) * (1.0 - smoothstep(0.83, 0.88, uv.y));
  float band = uv.x * 0.9 + uv.y * 0.55;
  float pos = fract(t * 0.07) * 2.2 - 0.3 + mouse.x * 0.12;
  float glint = exp(-pow((band - pos) * 7.0, 2.0));
  // fabric folds move the highlight with them
  glint *= 0.75 + 0.25 * sin(suv.y * 140.0 + suv.x * 40.0);
  c += vec3(1.0, 0.86, 0.6) * glint * gold * saree * 0.16 * on;

  // shading of the swaying cloth: a fold turning to the light brightens
  c *= 1.0 + d.x * 18.0 * w;

  gl_FragColor = vec4(c, 1.0);
}`;

export default function HeroSilk({ src, focus = [0.62, 0.5], focusSm = focus, active = true, className = "" }) {
  const canvas = useRef(null);
  const state = useRef({ active });
  useEffect(() => {
    state.current.active = active;
  }, [active]);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const gl = cv.getContext("webgl", { antialias: false, premultipliedAlpha: false, alpha: true });
    if (!gl) return;

    const sh = (type, s) => {
      const o = gl.createShader(type);
      gl.shaderSource(o, s);
      gl.compileShader(o);
      return o;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const U = (n) => gl.getUniformLocation(prog, n);
    const u = { res: U("res"), img: U("img"), focus: U("focus"), t: U("t"), mouse: U("mouse"), on: U("on") };

    let raf = 0;
    let ready = false;
    let visible = true;
    let on = 0;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const t0 = performance.now();

    let tex = null;
    const image = new window.Image();
    image.decoding = "async";
    image.src = src;
    image.onload = () => {
      if (gl.isContextLost()) return;
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
      gl.uniform2f(u.img, image.naturalWidth, image.naturalHeight);
      ready = true;
      resize();
      cv.style.opacity = "1";
    };

    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const w = Math.round(cv.clientWidth * dpr);
      const h = Math.round(cv.clientHeight * dpr);
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
      }
      const f = cv.clientWidth < 640 ? focusSm : focus;
      gl.uniform2f(u.focus, f[0], f[1]);
      gl.viewport(0, 0, w, h);
      gl.uniform2f(u.res, w, h);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(cv);

    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(cv);

    const move = (e) => {
      mouse.tx = (e.clientX / innerWidth) * 2 - 1;
      mouse.ty = (e.clientY / innerHeight) * 2 - 1;
    };
    addEventListener("pointermove", move, { passive: true });

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (!ready || !visible) return;
      on += ((state.current.active ? 1 : 0) - on) * 0.04;
      mouse.x += (mouse.tx - mouse.x) * 0.04;
      mouse.y += (mouse.ty - mouse.y) * 0.04;
      gl.uniform1f(u.t, (now - t0) / 1000);
      gl.uniform2f(u.mouse, mouse.x, mouse.y);
      gl.uniform1f(u.on, on);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      removeEventListener("pointermove", move);
      // keep the context alive (a remount reuses this canvas); just free what we made
      image.onload = null;
      if (tex) gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, [src, focus, focusSm]);

  return (
    <canvas
      ref={canvas}
      aria-hidden
      className={`absolute inset-0 h-full w-full opacity-0 transition-opacity duration-700 ${className}`}
    />
  );
}
