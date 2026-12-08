import "server-only";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";

const UPLOAD_DIR = path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR || "./storage/uploads");
const PUBLIC_PREFIX = "/uploads";
/** Production (Vercel): files go to Vercel Blob. Locally they are written to UPLOAD_DIR and served by app/uploads. */
const blobEnabled = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

async function put(key, data, contentType) {
  if (blobEnabled()) {
    const { put: blobPut } = await import("@vercel/blob");
    const res = await blobPut(key, data, { access: "public", contentType, addRandomSuffix: false, cacheControlMaxAge: 31536000 });
    return res.url;
  }
  const file = path.join(UPLOAD_DIR, key);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, data);
  return `${PUBLIC_PREFIX}/${key}`;
}

/**
 * Optimises an uploaded image (auto-rotate, max 1600px, WebP, alpha kept for hanger cut-outs) and stores it.
 * Returns { url, width, height, blurData }.
 */
export async function saveImage(buffer, { folder = "products", maxSize = 1600 } = {}) {
  const id = crypto.randomBytes(10).toString("hex");
  const { data, info } = await sharp(buffer, { failOn: "none" })
    .rotate()
    .resize({ width: maxSize, height: maxSize, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 84, alphaQuality: 90 })
    .toBuffer({ resolveWithObject: true });
  const url = await put(`${folder}/${id}.webp`, data, "image/webp");
  const tiny = await sharp(buffer).rotate().resize(16, 16, { fit: "inside" }).webp({ quality: 40 }).toBuffer();
  return { url, width: info.width, height: info.height, blurData: `data:image/webp;base64,${tiny.toString("base64")}` };
}

/** Small JPEG data URL for sending to the vision model. */
export async function toVisionDataUrl(buffer, size = 768) {
  const out = await sharp(buffer).rotate().flatten({ background: "#ffffff" }).resize(size, size, { fit: "inside" }).jpeg({ quality: 80 }).toBuffer();
  return `data:image/jpeg;base64,${out.toString("base64")}`;
}

export async function deleteImage(url) {
  if (!url) return;
  if (/^https:\/\/[^/]+\.blob\.vercel-storage\.com\//.test(url) && blobEnabled()) {
    try {
      const { del } = await import("@vercel/blob");
      await del(url);
    } catch {}
    return;
  }
  if (!url.startsWith(PUBLIC_PREFIX + "/")) return;
  const rel = url.slice(PUBLIC_PREFIX.length + 1);
  if (rel.includes("..")) return;
  try {
    await unlink(path.join(UPLOAD_DIR, rel));
  } catch {}
}

/** Download a remote image (e.g. from a CSV import) and store it. */
export async function importRemoteImage(url, opts) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`Image download failed (${res.status})`);
  const buf = Buffer.from(await res.arrayBuffer());
  return saveImage(buf, opts);
}
