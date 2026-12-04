"use client";

import * as THREE from "three";

/* ------------------------------------------------------------------ */
/*  Micro weave normal map (procedural over/under silk threads)        */
/* ------------------------------------------------------------------ */
let weaveCache = null;
export function makeWeaveNormal(size = 256, repeat = [60, 12]) {
  if (weaveCache) {
    const t = weaveCache.clone();
    t.repeat.set(repeat[0], repeat[1]);
    t.needsUpdate = true;
    return t;
  }
  const threads = 16;
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const fx = (x / size) * threads;
      const fy = (y / size) * threads;
      const cx = Math.floor(fx),
        cy = Math.floor(fy);
      const lx = fx - cx,
        ly = fy - cy;
      const warpOver = (cx + cy) % 2 === 0;
      const warp = Math.sin(lx * Math.PI); // thread profile across warp
      const weft = Math.sin(ly * Math.PI);
      const along = warpOver ? 0.65 + 0.35 * Math.sin(ly * Math.PI) : 0.65 + 0.35 * Math.sin(lx * Math.PI);
      h[y * size + x] = (warpOver ? warp : weft) * along;
    }
  }
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(size, size);
  const s = 2.2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const l = h[y * size + ((x - 1 + size) % size)],
        r = h[y * size + ((x + 1) % size)];
      const u = h[((y - 1 + size) % size) * size + x],
        d = h[((y + 1) % size) * size + x];
      let nx = (l - r) * s,
        ny = (u - d) * s,
        nz = 1;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      nz /= len;
      const i = (y * size + x) * 4;
      img.data[i] = (nx * 0.5 + 0.5) * 255;
      img.data[i + 1] = (ny * 0.5 + 0.5) * 255;
      img.data[i + 2] = (nz * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  weaveCache = tex;
  return tex.clone();
}

/* ------------------------------------------------------------------ */
/*  Image helpers                                                      */
/* ------------------------------------------------------------------ */
const imgCache = new Map();
export function loadImage(src) {
  if (!imgCache.has(src)) {
    imgCache.set(
      src,
      new Promise((resolve, reject) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      })
    );
  }
  return imgCache.get(src);
}

const hexToRgb = (hex) => {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const isGold = (r, g, b) => r > 85 && g > 0.5 * r && b < 0.82 * g && r - b > 45;

/** Recolour the ground of a zari border to `ground`, optionally turn gold zari into silver. */
function processBorder(img, ground, zari) {
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  if (!ground && zari !== "silver") return c;
  const data = ctx.getImageData(0, 0, c.width, c.height);
  const d = data.data;
  let sum = 0,
    n = 0;
  for (let i = 0; i < d.length; i += 16) {
    if (!isGold(d[i], d[i + 1], d[i + 2])) {
      sum += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
      n++;
    }
  }
  const avg = sum / Math.max(1, n);
  const [gr, gg, gb] = ground ? hexToRgb(ground) : [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i],
      g = d[i + 1],
      b = d[i + 2];
    const lum = 0.3 * r + 0.59 * g + 0.11 * b;
    if (isGold(r, g, b)) {
      if (zari === "silver") {
        const L = Math.min(255, lum * 1.12 + 18);
        d[i] = L * 0.95;
        d[i + 1] = L * 0.96;
        d[i + 2] = L;
      }
    } else if (ground) {
      const k = Math.min(1.35, Math.max(0.55, lum / avg));
      d[i] = Math.min(255, gr * k);
      d[i + 1] = Math.min(255, gg * k);
      d[i + 2] = Math.min(255, gb * k);
    }
  }
  ctx.putImageData(data, 0, 0);
  return c;
}

/* ------------------------------------------------------------------ */
/*  Relief normal map: raised zari + woven motifs                       */
/* ------------------------------------------------------------------ */
function boxBlur(src, w, h, r) {
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  const n = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    let acc = 0;
    const row = y * w;
    for (let x = -r; x <= r; x++) acc += src[row + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[row + x] = acc / n;
      acc += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / n;
      acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
    }
  }
  return out;
}

/** Height from the zari mask (B channel of the roughness/metal data) → tangent-space normal map. */
function buildRelief(rm, W, H) {
  const metal = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) metal[i] = rm[i * 4 + 2] / 235;
  // zari threads stand proud of the silk: soft dome over each motif + crisp thread edges
  const soft = boxBlur(metal, W, H, 3);
  const softer = boxBlur(soft, W, H, 2);
  const h = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) h[i] = softer[i] * 0.85 + metal[i] * 0.25;

  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  const img = g.createImageData(W, H);
  const s = 1.1;
  for (let y = 0; y < H; y++) {
    const yu = Math.max(0, y - 1),
      yd = Math.min(H - 1, y + 1);
    for (let x = 0; x < W; x++) {
      const xl = Math.max(0, x - 1),
        xr = Math.min(W - 1, x + 1);
      // tangent space: +x along u, +y along v (canvas rows run toward -v because flipY)
      let nx = -(h[y * W + xr] - h[y * W + xl]) * s;
      let ny = (h[yd * W + x] - h[yu * W + x]) * s;
      const len = Math.hypot(nx, ny, 1);
      const i = (y * W + x) * 4;
      img.data[i] = (nx / len * 0.5 + 0.5) * 255;
      img.data[i + 1] = (ny / len * 0.5 + 0.5) * 255;
      img.data[i + 2] = (1 / len * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  return tex;
}

/** Re-dye a woven swatch: keeps its light and shade (weave), takes the hue of `hex`. */
function tintImage(img, hex) {
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = "color";
  g.fillStyle = hex;
  g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = "destination-in";
  g.drawImage(img, 0, 0);
  return c;
}

/* ------------------------------------------------------------------ */
/*  Full saree texture: body · borders · pallu                          */
/* ------------------------------------------------------------------ */
export const SAREE_LENGTH = 5.5; // metres
export const SAREE_WIDTH = 1.15;
export const PALLU_START = 0.8; // u where the pallu begins

const mapCache = new Map();

export function buildSareeMaps(product) {
  if (mapCache.has(product.slug)) return mapCache.get(product.slug);
  const p = (async () => {
    const f = product.fabric;
    const [bodyImg, borderImg] = await Promise.all([loadImage(f.body), loadImage(f.border)]);
    const body = f.tint ? tintImage(bodyImg, f.tint) : bodyImg;
    const border = processBorder(borderImg, f.ground, f.zari);

    const W = 4096,
      H = 1024;
    const pxU = W / SAREE_LENGTH,
      pxV = H / SAREE_WIDTH;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingQuality = "high";

    // Body — mirrored tiling hides seams of the real swatch photograph
    const T = f.tile * SAREE_WIDTH; // tile size in metres
    const tw = T * pxU,
      th = T * pxV;
    const bodyEnd = PALLU_START * W;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, bodyEnd + 2, H);
    ctx.clip();
    for (let ix = 0; ix * tw < bodyEnd + tw; ix++) {
      for (let iy = 0; iy * th < H + th; iy++) {
        ctx.save();
        ctx.translate(ix * tw + (ix % 2 ? tw : 0), iy * th + (iy % 2 ? th : 0));
        ctx.scale(ix % 2 ? -1 : 1, iy % 2 ? -1 : 1);
        ctx.drawImage(body, 0, 0, tw, th);
        ctx.restore();
      }
    }
    ctx.restore();

    // Borders along both selvedges
    const bandBottom = 0.16 * SAREE_WIDTH * pxV;
    const bandTop = 0.09 * SAREE_WIDTH * pxV;
    const drawBand = (y, hgt, flip, xFrom, xTo) => {
      const segW = (border.width / border.height) * hgt * (pxU / pxV);
      for (let x = xFrom, k = 0; x < xTo; x += segW, k++) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(xFrom, y, xTo - xFrom, hgt);
        ctx.clip();
        ctx.translate(x + (k % 2 ? segW : 0), y + (flip ? hgt : 0));
        ctx.scale(k % 2 ? -1 : 1, flip ? -1 : 1);
        ctx.drawImage(border, 0, 0, segW, hgt);
        ctx.restore();
      }
    };
    drawBand(H - bandBottom, bandBottom, false, 0, W);
    drawBand(0, bandTop, true, 0, W);

    // Pallu — cross borders alternating with body bands, then a fringe of loose warp threads
    const crossBand = (x, w) => {
      const segH = (border.width / border.height) * w * (pxV / pxU);
      for (let y = bandTop, k = 0; y < H - bandBottom; y += segH, k++) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, bandTop, w, H - bandTop - bandBottom);
        ctx.clip();
        ctx.translate(x + w, y);
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(border, 0, 0, segH, w);
        ctx.restore();
      }
    };
    const bodyBand = (x, w, scale = 0.6) => {
      const tw2 = tw * scale,
        th2 = th * scale;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, bandTop, w, H - bandTop - bandBottom);
      ctx.clip();
      for (let ix = 0; ix * tw2 < w + tw2; ix++)
        for (let iy = 0; iy * th2 < H + th2; iy++) {
          ctx.save();
          ctx.translate(x + ix * tw2 + (ix % 2 ? tw2 : 0), iy * th2 + (iy % 2 ? th2 : 0));
          ctx.scale(ix % 2 ? -1 : 1, iy % 2 ? -1 : 1);
          ctx.drawImage(body, 0, 0, tw2, th2);
          ctx.restore();
        }
      ctx.restore();
    };
    const bb = 0.13 * SAREE_WIDTH * pxU;
    let x = bodyEnd;
    const seq = [
      ["c", bb * 1.1],
      ["b", W * 0.03],
      ["c", bb * 0.6],
      ["b", W * 0.012],
      ["c", bb],
      ["c", bb],
      ["b", W * 0.012],
      ["c", bb * 0.6],
      ["b", W * 0.05],
    ];
    for (const [kind, w] of seq) {
      if (x >= W) break;
      const ww = Math.min(w, W - x);
      if (kind === "c") crossBand(x, ww);
      else bodyBand(x, ww);
      x += ww;
    }
    if (x < W) bodyBand(x, W - x, 0.6);
    // fringe
    const fringe = 0.012 * W;
    ctx.save();
    ctx.globalAlpha = 0.9;
    for (let fx = W - fringe; fx < W; fx += 3) {
      ctx.fillStyle = (fx | 0) % 2 ? "rgba(197,160,89,.9)" : product.hex;
      ctx.fillRect(fx, 0, 2, H);
    }
    ctx.restore();

    // Slight vignette of the weave so folds read as cloth
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "rgba(0,0,0,0.04)");
    grad.addColorStop(0.5, "rgba(255,255,255,0.0)");
    grad.addColorStop(1, "rgba(0,0,0,0.05)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Roughness (G) / metalness (B) from zari detection
    const rm = document.createElement("canvas");
    const RW = 2048,
      RH = 512;
    rm.width = RW;
    rm.height = RH;
    const rctx = rm.getContext("2d", { willReadFrequently: true });
    rctx.drawImage(c, 0, 0, RW, RH);
    const data = rctx.getImageData(0, 0, RW, RH);
    const d = data.data;
    const baseR = Math.round((f.roughness ?? 0.5) * 255);
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i],
        g = d[i + 1],
        b = d[i + 2];
      let metal = 0;
      if (f.zari === "silver") {
        const mx = Math.max(r, g, b),
          mn = Math.min(r, g, b);
        if (mx - mn < 20 && mx > 150) metal = 1;
      } else if (isGold(r, g, b)) metal = Math.min(1, (r - b) / 120);
      d[i] = 0;
      d[i + 1] = metal ? Math.round(baseR * 0.45) : baseR;
      d[i + 2] = Math.round(metal * 235);
      d[i + 3] = 255;
    }
    rctx.putImageData(data, 0, 0);

    // Relief: zari & extra-weft motifs are woven *on top* of the ground — raise them.
    const relief = buildRelief(d, RW, RH);

    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const rmMap = new THREE.CanvasTexture(rm);
    rmMap.anisotropy = 4;
    const normal = makeWeaveNormal(256, [SAREE_LENGTH * 70, SAREE_WIDTH * 70]);
    return { map, rmMap, normal, relief, preview: c };
  })();
  mapCache.set(product.slug, p);
  return p;
}
