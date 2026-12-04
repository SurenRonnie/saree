// Parametric cloth poses for a full 5.5 m saree.
// Every pose maps a material coordinate (u along the length, v across the width) to a 3D point,
// so we can morph the same piece of cloth between "folded", "unfolded on the counter",
// "draped on a stand", "flowing in the air" — exactly how a shopkeeper shows a saree.
import { SAREE_LENGTH as L, SAREE_WIDTH as WD } from "./fabricMaps";

export const MODES = ["folded", "spread", "drape", "flow", "macro"];

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const PANEL = L / 14; // accordion panel (~39 cm): 14 even folds, wide border + pallu end on top
const LAYER = 0.002; // cloth thickness per layer
const BEND = 0.04; // length of cloth that rolls round each fold
export const COUNTER_TOP = 0;
export const COUNTER_EDGE = 0.85; // front edge of the counter (z)
const EDGE_R = 0.02; // rounded edge of the cotton-covered counter

/**
 * Hand-folded stack: accordion along the length, folded once along the width, pallu on top.
 * Folds roll softly (cloth, not paper), layers sit slightly out of line and the stack is a little
 * pillowy — the way a silk saree actually rests on a shop counter.
 */
function folded(s, w, out, cx = 0, cz = 0) {
  const n = Math.ceil(L / PANEL);
  const k = Math.min(n - 1, Math.floor(s / PANEL));
  const t = s - k * PANEL;
  const dir = k % 2 === 0 ? 1 : -1;
  const xs = dir * (t - PANEL / 2);

  // The strip is two plies thick (width folded in half). At every accordion turn the plies swap
  // order — the outer ply wraps wider — so which half lies on top alternates panel by panel.
  const half = smooth(-0.02, 0.02, w); // 0 → w<0 half, 1 → w>0 half
  const up = k % 2 === 0 ? half : 1 - half; // 1 = this ply is the upper one on panel k
  const toNext = k < n - 1 ? smooth(PANEL - BEND, PANEL, t) : 0;
  const fromPrev = k > 0 ? 1 - smooth(0, BEND, t) : 0;
  // meet the neighbouring panel half-way through the turn (continuous for both plies)
  let y =
    COUNTER_TOP +
    0.003 +
    k * 2 * LAYER +
    up * LAYER +
    0.5 * toNext * (2 * LAYER + (1 - 2 * up) * LAYER) +
    0.5 * fromPrev * (-2 * LAYER + (1 - 2 * up) * LAYER);

  // the rolled fold edge bulges outward; the outer ply of each turn wraps a little wider
  const edge = Math.min(t, PANEL - t);
  const roll = edge < BEND ? 1 - edge / BEND : 0;
  const atEnd = t > PANEL / 2;
  const outer = atEnd ? 1 - up : up;
  const bulge = (0.005 + 0.0015 * Math.sin(k * 2.7) + 0.003 * outer) * roll * roll;

  // imperfect hand folding: smooth drift along the cloth, different on every layer
  const jx = 0.004 * Math.sin(s * 1.7 + 1.0) + 0.0025 * Math.sin(s * 4.3);
  const jz = 0.003 * Math.sin(s * 2.3 + 0.4) + 0.002 * Math.sin(s * 5.9);

  // width folded in half along w = 0: rounded crease on one side, open selvedges on the other
  const aw = Math.abs(w);
  const crease = aw < 0.03 ? (1 - aw / 0.03) ** 2 * 0.004 : 0;
  const z = aw - WD / 4 - crease;

  // pillowy top: soft dome, stronger on the upper layers
  const xn = (t - PANEL / 2) / (PANEL / 2);
  const zn = z / (WD / 4);
  y += 0.005 * Math.max(0, 1 - xn * xn) * Math.max(0, 1 - zn * zn) * (0.25 + 0.75 * (k / n));

  out[0] = cx + xs + Math.sign(xs || 1) * bulge + jx;
  out[1] = y;
  out[2] = cz + z + jz;
}

/** Cloth that slides past the counter's front edge rolls over it and hangs toward the customer. */
function overEdge(t, out) {
  const zc = COUNTER_EDGE - EDGE_R;
  const o = out[2] - zc;
  if (o <= 0) return;
  const r = EDGE_R + Math.max(0.004, out[1] - COUNTER_TOP);
  const yc = COUNTER_TOP - EDGE_R;
  const quarter = (Math.PI / 2) * r;
  if (o < quarter) {
    const th = o / r;
    out[2] = zc + r * Math.sin(th);
    out[1] = yc + r * Math.cos(th);
  } else {
    const drop = o - quarter;
    out[2] = zc + r + 0.02 * drop + 0.012 * Math.sin(t * 0.9 + out[0] * 3) * drop;
    out[1] = yc - drop;
  }
}

export const SPREAD_SPLIT = 0.5; // u where the unfolded part begins
const SPREAD_X0 = -1.35;
const STACK_X = -1.78;
const SPREAD_Z = 0.36; // slid forward so the wide border falls over the counter edge

/** Pallu end flung open across the counter (border over the front edge); the rest stays stacked. */
function spread(s, w, t, out) {
  const s0 = SPREAD_SPLIT * L;
  if (s < s0) {
    folded(s, w, out, STACK_X, 0.08);
    return;
  }
  const d = s - s0;
  const n = Math.ceil(s0 / PANEL);
  const stackTop = COUNTER_TOP + 0.003 + n * 2 * LAYER;
  const settle = smooth(0, 0.34, d);
  out[0] = SPREAD_X0 + d - 0.18 * (1 - settle);
  // soft ridges where the flung silk didn't quite flatten, plus air under the pallu end
  const ridge =
    0.012 * Math.max(0, Math.sin(d * 2.1 + w * 2.6 + 0.5)) ** 3 + 0.007 * Math.max(0, Math.sin(d * 3.7 - w * 4.1 + 2.0)) ** 4;
  out[1] =
    COUNTER_TOP +
    0.006 +
    (stackTop - COUNTER_TOP) * (1 - settle) +
    (ridge + 0.002 * Math.sin(d * 9 + w * 5)) * settle +
    smooth(0.8, 1, s / L) * 0.01 * (1 + Math.sin(t * 1.3 + d * 4 + w * 2));
  // the width fold opens like a book as the cloth comes off the stack
  const zOpen = -w * (1 - 0.02 * Math.sin(d * 2.3)) + 0.012 * Math.sin(d * 1.9) + SPREAD_Z;
  const zFold = 0.08 + Math.abs(w) - WD / 4;
  out[2] = zFold + (zOpen - zFold) * settle;
  out[1] += (1 - settle) * smooth(-0.02, 0.02, w) * LAYER + Math.max(0, w) * Math.sin(settle * Math.PI) * 0.22;
  overEdge(t, out);
}

export const ROD_Y = 1.55;
const ROD_R = 0.022;
const DROP = 1.5; // visible drop in front of the rod

/** Draped over a brass display rod: pallu falls in front with pleats & breeze. */
function drape(s, w, t, out) {
  const sRod = L - DROP;
  const sBack = sRod - DROP;
  if (s < sBack) {
    folded(s, w, out, 0, -0.5); // remainder rests folded behind the stand
    return;
  }
  const d = s - sRod;
  const arc = (Math.PI * ROD_R) / 2;
  let y, z;
  if (Math.abs(d) <= arc) {
    const th = d / ROD_R;
    y = ROD_Y + ROD_R * Math.cos(th);
    z = ROD_R * Math.sin(th);
  } else {
    const drop = Math.abs(d) - arc;
    const sign = Math.sign(d);
    y = ROD_Y - drop;
    // soft pleats that open up as the cloth falls, plus a slow breeze
    const pleat = 0.05 * Math.sin(w * Math.PI * 2 * 3.1 + 0.7) * smooth(0, 0.7, drop) + 0.012 * Math.sin(w * 23 + drop * 3) * smooth(0, 1, drop);
    const breeze = 0.045 * Math.sin(t * 1.05 + drop * 2.1) * drop * (sign > 0 ? 1 : 0.4);
    z = sign * (ROD_R + Math.abs(pleat)) + (sign > 0 ? pleat * 0.6 + breeze : -0.01 * drop);
  }
  const dropAmt = Math.max(0, ROD_Y - y);
  out[0] = w * (1 - 0.05 * dropAmt) + 0.025 * Math.sin(t * 0.8 + dropAmt * 1.6) * dropAmt;
  out[1] = y;
  out[2] = z;
}

/** The whole saree flowing in the air — the cinematic "silk in the wind" shot. */
function flow(s, w, t, out) {
  const u = s / L;
  const x = (u - 0.5) * L * 0.92;
  const a = 0.35 + 0.65 * u;
  const th = 0.95 * Math.sin(x * 0.5 - t * 0.7) * a + 0.35 * Math.sin(x * 1.3 + t * 0.5);
  const yc = 1.32 + 0.32 * Math.sin(x * 0.8 - t * 1.25) * a + 0.1 * Math.sin(x * 2.0 + t * 0.9);
  const zc = 0.28 * Math.sin(x * 1.05 - t * 1.0) * a;
  // travelling ripples + finer flutter at the free (pallu) end
  const ripple = 0.022 * Math.sin(x * 9 - t * 4.5 + w * 4) * a + 0.008 * Math.sin(x * 21 - t * 7 + w * 9) * u * u;
  out[0] = x + 0.05 * Math.sin(w * 2 + t);
  out[1] = yc + w * Math.cos(th);
  out[2] = zc + w * Math.sin(th) + ripple;
}

export function poseAt(mode, u, v, t, out) {
  const s = u * L;
  const w = (v - 0.5) * WD;
  switch (mode) {
    case "folded":
      return folded(s, w, out);
    case "spread":
    case "macro":
      return spread(s, w, t, out);
    case "drape":
      return drape(s, w, t, out);
    case "flow":
      return flow(s, w, t, out);
    default:
      return folded(s, w, out);
  }
}

/** Per-vertex delay so morphs travel along the cloth (pallu leads, like it is being flung). */
export function delayFor(mode, u) {
  if (mode === "folded") return u * 0.55;
  return (1 - u) * 0.6;
}

/** Arc lift during a transition — cloth rises through the air between poses. */
export function liftFor(from, to, u) {
  if (to === "spread" || to === "macro") return u > SPREAD_SPLIT ? 0.18 + 0.45 * (u - SPREAD_SPLIT) : 0.05;
  if (to === "folded") return 0.22 * u;
  if (to === "drape") return 0.12;
  return 0.1;
}

export const CAMERA = {
  folded: { pos: [0.5, 0.42, 0.78], target: [0, 0.015, 0.02] },
  spread: { pos: [-0.15, 1.95, 3.25], target: [-0.2, -0.05, 0.3] },
  drape: { pos: [0.2, 1.05, 3.35], target: [0, 0.82, 0] },
  flow: { pos: [0.2, 1.45, 4.7], target: [0, 1.3, 0] },
  macro: { pos: [0.95, 0.14, 1.2], target: [0.62, -0.01, 0.78] },
};

/** Cinematic camera paths per mode (position, target, duration). */
export const TOURS = {
  spread: [
    { pos: [-2.4, 0.5, 1.9], target: [-1.6, 0.03, 0.2], d: 0 },
    { pos: [-1.0, 0.16, 1.35], target: [-0.6, 0.0, 0.7], d: 3.2 },
    { pos: [0.4, 0.04, 1.4], target: [0.6, -0.04, 0.85], d: 3.6 },
    { pos: [1.0, 1.25, 1.0], target: [0.85, 0, 0.3], d: 3.2 },
    { pos: [2.4, 0.6, 1.7], target: [0.9, 0, 0.3], d: 3.0 },
    { pos: [-0.15, 1.95, 3.25], target: [-0.2, -0.05, 0.3], d: 3.0 },
  ],
  drape: [
    { pos: [-1.6, 1.6, 1.8], target: [0, 1.2, 0], d: 0 },
    { pos: [-0.3, 0.6, 0.75], target: [0, 0.55, 0], d: 3.6 },
    { pos: [0.6, 1.3, 0.55], target: [0.2, 1.2, 0], d: 3.4 },
    { pos: [1.7, 0.9, 1.6], target: [0, 0.9, 0], d: 3.2 },
    { pos: [0.2, 1.05, 3.35], target: [0, 0.82, 0], d: 3.0 },
  ],
  flow: [
    { pos: [-3.2, 1.0, 2.4], target: [-1.2, 1.3, 0], d: 0 },
    { pos: [-0.8, 1.6, 1.1], target: [0.2, 1.3, 0], d: 3.6 },
    { pos: [1.6, 1.2, 1.4], target: [1.6, 1.3, 0], d: 3.6 },
    { pos: [0.2, 1.45, 4.7], target: [0, 1.3, 0], d: 3.4 },
  ],
  folded: [
    { pos: [-0.8, 0.35, 0.75], target: [0, 0.02, 0], d: 0 },
    { pos: [0.0, 0.16, 0.5], target: [0, 0.03, 0.2], d: 3.2 },
    { pos: [0.75, 0.38, 0.5], target: [0, 0.02, 0], d: 3.2 },
    { pos: [0.5, 0.42, 0.78], target: [0, 0.015, 0.02], d: 3.0 },
  ],
};
