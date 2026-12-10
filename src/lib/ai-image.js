import "server-only";
import { db } from "./db";
import { HttpError } from "./api";
import { getNvidiaKey } from "./ai";
import { saveImage } from "./storage";

/**
 * AI product illustrations through NVIDIA-hosted image models (same API key as the text AI,
 * Admin → Settings → AI). Images are saved like uploads and flagged aiImage, so the storefront
 * labels them "for illustration".
 */

const GENAI = process.env.NVIDIA_GENAI_URL || "https://ai.api.nvidia.com/v1/genai"; // override only for local tests
const TIMEOUT = 120_000;

/** Selectable models. `body` builds the request; responses are parsed defensively (artifacts[] or image). */
export const IMAGE_MODELS = {
  "black-forest-labs/flux.1-dev": {
    label: "FLUX.1 dev — best detail (slower)",
    body: (prompt, seed) => ({ prompt, mode: "base", cfg_scale: 3.5, width: 896, height: 1152, seed, steps: 40 }),
  },
  "black-forest-labs/flux.1-schnell": {
    label: "FLUX.1 schnell — fast drafts",
    body: (prompt, seed) => ({ prompt, width: 896, height: 1152, seed, steps: 4 }),
  },
  "stabilityai/stable-diffusion-3-medium": {
    label: "Stable Diffusion 3 medium",
    body: (prompt, seed) => ({ prompt, negative_prompt: NEGATIVE, cfg_scale: 5, aspect_ratio: "4:5", seed, steps: 40 }),
  },
};
export const DEFAULT_IMAGE_MODEL = "black-forest-labs/flux.1-dev";

const NEGATIVE = "text, letters, watermark, logo, brand name, label text, signature, blurry, low quality, distorted, extra limbs, deformed hands, cropped";

export const IMAGE_STYLES = {
  mannequin: "draped elegantly on a slim display mannequin, full length, pleats neatly arranged, pallu falling over the shoulder",
  model: "worn by a graceful Indian woman model, full length, natural pose, pleats and pallu clearly visible, face softly turned away",
  folded: "neatly folded flat-lay on a clean surface with the pallu and border fanned out to show the weave",
};

const nameOf = (slugs, names) => (slugs || []).map((s) => names[s] || s.replace(/-/g, " ")).filter(Boolean);

/** Prompt from the product's own fields (no brand names, no text in the image). */
export function buildImagePrompt(p, { style = "mannequin", names = {} } = {}) {
  const types = nameOf(p.type, names).filter((t) => !/^(designer|printed|handloom|zari work)$/i.test(t));
  const material = nameOf(p.material, names)[0] || p.fabricType || "silk";
  const bits = [
    `Professional e-commerce catalogue photograph of a ${p.color || p.colour || ""} ${types.slice(0, 2).join(" ")} saree in ${material}`.replace(/\s+/g, " "),
    p.pattern && `${p.pattern.toLowerCase()} pattern`,
    p.border && `${p.border.toLowerCase()}`,
    p.zari && `${p.zari.toLowerCase()}`,
    p.weave && p.weave.split("·")[0].trim().toLowerCase(),
    IMAGE_STYLES[style] || IMAGE_STYLES.mannequin,
    "authentic Indian handloom textile detail, rich true-to-life colours, soft diffused studio lighting, warm ivory seamless backdrop, sharp focus on fabric texture, photorealistic, 85mm lens",
    "no text, no watermark, no logo",
  ];
  return bits.filter(Boolean).join(", ").slice(0, 1400);
}

async function log(task, model, ok, error) {
  try {
    await db.aiLog.create({ data: { task, model, ok, error: error ? String(error).slice(0, 500) : null } });
  } catch {}
}

/** Generate one image → Buffer. */
export async function generateImage(prompt, { model = DEFAULT_IMAGE_MODEL, seed } = {}) {
  const def = IMAGE_MODELS[model];
  if (!def) throw new HttpError(422, "Unknown image model");
  const { value: key } = await getNvidiaKey();
  if (!key) throw new HttpError(503, "AI is not configured — add the NVIDIA API key in Settings → AI");
  const s = Number.isInteger(seed) ? seed : Math.floor(Math.random() * 2_000_000_000);
  let res;
  try {
    res = await fetch(`${GENAI}/${model}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(def.body(prompt, s)),
      signal: AbortSignal.timeout(TIMEOUT),
    });
  } catch (e) {
    await log("product-image", model, false, e.message);
    throw new HttpError(502, e?.name === "TimeoutError" ? "The image model took too long — try again or pick the fast model" : "Could not reach the NVIDIA image API");
  }
  if (!res.ok) {
    let msg = "";
    try {
      const j = await res.json();
      msg = String(j?.detail || j?.message || j?.title || "").slice(0, 200);
    } catch {}
    await log("product-image", model, false, `HTTP ${res.status} ${msg}`);
    const hint = res.status === 401 || res.status === 403 ? "the NVIDIA key is not allowed to use this model (enable it at build.nvidia.com) — try another model" : res.status === 429 ? "rate limit reached, wait a minute" : msg || `HTTP ${res.status}`;
    throw new HttpError(502, `Image generation failed: ${hint}`);
  }
  const j = await res.json().catch(() => ({}));
  const art = Array.isArray(j?.artifacts) ? j.artifacts[0] : null;
  if (art?.finishReason && /CONTENT_FILTERED/i.test(art.finishReason)) {
    await log("product-image", model, false, "content filtered");
    throw new HttpError(422, "The image model filtered this prompt — adjust the prompt and retry");
  }
  const b64 = art?.base64 || j?.image || j?.data?.[0]?.b64_json;
  if (!b64) {
    await log("product-image", model, false, "no image in response");
    throw new HttpError(502, "The image model returned no image");
  }
  await log("product-image", model, true);
  return Buffer.from(b64, "base64");
}

/**
 * Generate and attach an AI image to a product.
 * mode: "cover" (insert first), "add" (append), "replace" (remove every existing image first).
 */
export async function generateForProduct(productId, { prompt, model, style, mode = "cover" } = {}) {
  const p = await db.product.findUnique({ where: { id: productId }, include: { images: { orderBy: { position: "asc" } } } });
  if (!p) throw new HttpError(404, "Product not found");
  const names = Object.fromEntries((await db.category.findMany({ select: { slug: true, name: true } })).map((c) => [c.slug, c.name]));
  const finalPrompt = (prompt || "").trim() || buildImagePrompt(p, { style, names });
  const buf = await generateImage(finalPrompt, { model });
  const saved = await saveImage(buf, { folder: "products" });
  const alt = `${p.name} — illustration`;

  await db.$transaction(async (tx) => {
    if (mode === "replace") await tx.productImage.deleteMany({ where: { productId } });
    const kept = mode === "replace" ? [] : p.images;
    if (mode === "add") {
      await tx.productImage.create({ data: { productId, ...saved, alt, aiImage: true, position: kept.length } });
    } else {
      for (const im of kept) await tx.productImage.update({ where: { id: im.id }, data: { position: im.position + 1 } });
      await tx.productImage.create({ data: { productId, ...saved, alt, aiImage: true, position: 0 } });
    }
  });
  return { image: { ...saved, alt, aiImage: true }, prompt: finalPrompt };
}
