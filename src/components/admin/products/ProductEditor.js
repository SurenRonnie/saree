"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft, Boxes, Copy, Crosshair, Eye, Image as ImageIcon, IndianRupee, Languages, Layers, Loader2, Palette, Rocket, Save, ScanSearch, Search, Shapes, Sparkles, Tag, Type, Wand, Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { cn, formatINR, slugify, discountPct, storeUrl } from "@/lib/utils";
import { BADGES, FAMILIES, KINDS, SAREE_ATTRS } from "@/lib/saree-attrs";
import { api } from "../fetcher";
import { BackLink, Card, ConfirmButton, Field, Pill, TagInput, Toggle, Spinner } from "../ui";
import ImageUploader from "./ImageUploader";
import { AiMark, ChipSelect, ColourSelect, FabricEditor, FocusPicker, GroupLabel, ListEditor, ProductPreviewCard, SerpPreview } from "./EditorParts";

const ATTR_LABEL = { pattern: "Pattern", border: "Border", weaving: "Weaving", embellishment: "Embellishment" };
const STRING_FIELDS = new Set(["name", "shortDescription", "description", "seoTitle", "seoDesc", "slug", "color", "fabricType", "zari", "weave"]);
const LANGS = [
  ["Hindi", "हिंदी"],
  ["Gujarati", "ગુજરાતી"],
  ["Tamil", "தமிழ்"],
];
const LANG_HEADINGS = /<h3>(हिंदी में विवरण|ગુજરાતીમાં વર્ણન|தமிழில் விவரம்)<\/h3>[\s\S]*?(?=<h3>|$)/g;

const EMPTY = {
  name: "", slug: "", sku: "", kind: "photo", focus: "50% 25%", badge: "", status: "DRAFT", isFeatured: false, codAvailable: true,
  category: "", family: "", type: [], material: [], occasion: [], collection: [], colour: "",
  color: "", hex: "", fabricType: "", zari: "", weave: "", pattern: "", border: "", weaving: "", embellishment: "",
  blouse: true, ships: "Ready to ship", length: "5.5 m + 0.8 m blouse", weight: "", care: "Dry clean only",
  price: "", mrp: "", costPrice: "", stock: 1, lowStockAt: 2,
  shortDescription: "", description: "", highlights: [], tags: [], seoTitle: "", seoDesc: "",
  aiGenerated: false, fabric: null, images: [],
};

function fromProduct(p) {
  if (!p) return { ...EMPTY };
  const out = { ...EMPTY };
  for (const k of Object.keys(EMPTY)) if (p[k] !== undefined && p[k] !== null) out[k] = p[k];
  out.fabric = p.fabric && typeof p.fabric === "object" ? p.fabric : null;
  out.images = (p.images || []).map(({ url, alt, width, height, blurData }) => ({ url, alt: alt || "", width, height, blurData }));
  out.costPrice = p.costPrice ?? "";
  return out;
}

/** Per-field AI button. `ai` = { aiBusy, aiOn, run(task, extra) }. */
function AiBtn({ ai, task, children, extra, icon: Icon = Sparkles, className }) {
  const key = task + (extra?.lang || "");
  return (
    <button type="button" className={cn("a-btn a-btn-ai a-btn-sm", className)} disabled={!!ai.aiBusy || !ai.aiOn} onClick={() => ai.run(task, extra)} title={ai.aiOn ? undefined : "AI offline"}>
      {ai.aiBusy === key ? <Spinner /> : <Icon />} {children}
    </button>
  );
}

const isEmptyVal = (v) => v === "" || v === null || v === undefined || (Array.isArray(v) && v.length === 0);

/**
 * Saree editor.
 * props: product (with images, dates as ISO) | null, meta: { groups: [{key,label,plural,multi,categories:[{id,slug,name,group,section,hex}]}] },
 *        storeName, aiOn, isAdmin
 */
export default function ProductEditor({ product, meta, storeName, aiOn, isAdmin }) {
  const router = useRouter();
  const isNew = !product;
  const [form, setForm] = useState(() => fromProduct(product));
  const [baseline, setBaseline] = useState(() => JSON.stringify(fromProduct(product)));
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [aiBusy, setAiBusy] = useState(null);
  const [aiPrev, setAiPrev] = useState({}); // key -> previous value (for undo)
  const [typing, setTyping] = useState(new Set());
  const [aiInfo, setAiInfo] = useState(null);
  const [aiAltKeys, setAiAltKeys] = useState(new Set());
  const [autoRun, setAutoRun] = useState(true);
  const [onlyEmpty, setOnlyEmpty] = useState(!isNew);
  const [hint, setHint] = useState("");
  const [descTab, setDescTab] = useState("write");
  const [tone, setTone] = useState("premium");
  const timers = useRef([]);
  const formRef = useRef(form);
  useEffect(() => {
    formRef.current = form;
  }, [form]);

  const groups = useMemo(() => Object.fromEntries((meta?.groups || []).map((g) => [g.key, g])), [meta]);
  const cats = (key) => groups[key]?.categories || [];
  const nameOf = useMemo(() => {
    const m = {};
    for (const g of meta?.groups || []) for (const c of g.categories) m[c.slug] = c.name;
    return m;
  }, [meta]);

  useEffect(() => {
    try {
      const v = localStorage.getItem("adm-ai-autorun");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- preference lives in localStorage, readable only after mount
      if (v !== null) setAutoRun(v === "1");
    } catch {}
    const list = timers.current;
    return () => list.forEach(clearInterval);
  }, []);

  const dirty = useMemo(() => JSON.stringify(form) !== baseline, [form, baseline]);
  useEffect(() => {
    const h = (e) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  /* ───────── field helpers ───────── */
  const set = useCallback(
    (key, value) => {
      setForm((f) => {
        const next = { ...f, [key]: value };
        if (key === "name" && !slugTouched) next.slug = slugify(`${value}`);
        return next;
      });
      // manual edit = accept the AI value
      setAiPrev((p) => {
        if (!(key in p)) return p;
        const n = { ...p };
        delete n[key];
        return n;
      });
    },
    [slugTouched]
  );

  const typeInto = (key, text) => {
    const full = String(text);
    const total = full.length;
    const steps = Math.min(70, Math.max(12, Math.round(total / 6)));
    let i = 0;
    setTyping((s) => new Set(s).add(key));
    const t = setInterval(() => {
      i++;
      const cut = i >= steps ? full : full.slice(0, Math.round((total * i) / steps));
      setForm((f) => ({ ...f, [key]: cut }));
      if (i >= steps) {
        clearInterval(t);
        setTyping((s) => {
          const n = new Set(s);
          n.delete(key);
          return n;
        });
      }
    }, 18);
    timers.current.push(t);
  };

  /** Apply AI values with highlight + undo memory + typing animation for text. */
  const applyAi = (patch, { respectEmpty = onlyEmpty } = {}) => {
    const cur = formRef.current;
    const prev = {};
    let delay = 0;
    let changed = 0;
    for (const [key, value] of Object.entries(patch)) {
      if (isEmptyVal(value)) continue;
      if (respectEmpty && !isEmptyVal(cur[key]) && !(key === "slug" && !slugTouched)) continue;
      if (JSON.stringify(cur[key]) === JSON.stringify(value)) continue;
      if (key === "slug" && slugTouched) continue;
      prev[key] = cur[key];
      changed++;
      if (STRING_FIELDS.has(key) && typeof value === "string") {
        const d = delay;
        setTimeout(() => typeInto(key, value), d);
        delay += 120;
      } else {
        setForm((f) => ({ ...f, [key]: value }));
      }
    }
    if (changed) {
      setAiPrev((p) => ({ ...prev, ...p }));
      setForm((f) => ({ ...f, aiGenerated: true }));
    }
    return changed;
  };

  const accept = (key) =>
    setAiPrev((p) => {
      const n = { ...p };
      delete n[key];
      return n;
    });
  const undo = (key) => {
    setForm((f) => ({ ...f, [key]: aiPrev[key] }));
    accept(key);
  };
  const acceptAll = () => setAiPrev({});
  const undoAll = () => {
    setForm((f) => ({ ...f, ...aiPrev }));
    setAiPrev({});
  };
  const mark = (key) => <AiMark active={key in aiPrev} onAccept={() => accept(key)} onUndo={() => undo(key)} />;
  const glow = (key) => (key in aiPrev || typing.has(key) ? "ai-touched" : "");

  /* ───────── AI: photo → listing ───────── */
  const runAutofill = async (imgs = formRef.current.images) => {
    if (!aiOn) return toast.error("AI is offline — add the NVIDIA key in Settings → AI");
    if (!imgs.length) return toast.error("Upload a photo first");
    setAiBusy("fill");
    const tid = toast.loading("Reading the saree… (vision model)");
    try {
      const r = await api("/api/admin/ai/product-from-image", {
        method: "POST",
        body: { imageUrl: imgs[0].url, imageCount: imgs.length, hint },
      });
      toast.loading("Writing the listing…", { id: tid });
      const { altTexts = [], priceBand, fabric, ...fields } = r.fields;
      delete fields.aiGenerated;
      const patch = {};
      for (const [k, v] of Object.entries(fields)) if (k in EMPTY) patch[k] = v ?? "";
      if (fabric && (!onlyEmpty || !formRef.current.fabric)) patch.fabric = { ...(formRef.current.fabric || {}), ...fabric };
      const n = applyAi(patch);
      // alt texts → only empty alts
      if (altTexts.length) {
        const keys = new Set();
        setForm((f) => ({
          ...f,
          images: f.images.map((im, i) => {
            if (!im.alt && altTexts[i]) {
              keys.add(im.url);
              return { ...im, alt: altTexts[i] };
            }
            return im;
          }),
        }));
        setAiAltKeys(keys);
      }
      setAiInfo({ priceBand, meta: r.meta, detected: fields });
      toast.success(`AI filled ${n} field${n === 1 ? "" : "s"} · confidence ${Math.round((r.meta?.confidence || 0) * 100)}%`, { id: tid });
    } catch (e) {
      toast.error(e.message, { id: tid });
    } finally {
      setAiBusy(null);
    }
  };

  const onUploaded = (added, all) => {
    const f = formRef.current;
    const looksEmpty = !f.name && !f.description;
    if (autoRun && aiOn && all.length === added.length && looksEmpty) runAutofill(all);
  };

  /* ───────── AI: per-field tools ───────── */
  const productPayload = () => {
    const f = formRef.current;
    // images and fabric are not part of the copy prompt
    const { images, fabric, ...rest } = f;
    return { ...rest, price: Number(f.price) || null, costPrice: undefined };
  };

  const fieldAi = async (task, extra = {}) => {
    if (!aiOn) return toast.error("AI is offline — add the NVIDIA key in Settings → AI");
    if (!formRef.current.name && task !== "alt") return toast.error("Add a saree name (or run Create from photo) first");
    setAiBusy(task + (extra.lang || ""));
    try {
      const r = await api("/api/admin/ai/product-field", {
        method: "POST",
        body: { task, product: productPayload(), imageUrls: task === "alt" ? formRef.current.images.map((i) => i.url) : [], ...extra },
      });
      if (task === "seo") applyAi({ seoTitle: r.seoTitle, seoDesc: r.seoDesc, ...(formRef.current.shortDescription ? {} : { shortDescription: r.shortDescription }) }, { respectEmpty: false });
      else if (task === "tags") applyAi({ tags: r.tags }, { respectEmpty: false });
      else if (task === "description") applyAi({ description: r.description, highlights: r.highlights }, { respectEmpty: false });
      else if (task === "highlights") applyAi({ highlights: r.highlights }, { respectEmpty: false });
      else if (task === "translate") {
        const base = (formRef.current.description || "").replace(LANG_HEADINGS, "");
        applyAi({ description: `${base}${r.html}` }, { respectEmpty: false });
        setDescTab("preview");
      } else if (task === "alt") {
        const keys = new Set();
        setForm((f) => ({
          ...f,
          images: f.images.map((im, i) => {
            if (r.alts?.[i]) {
              keys.add(im.url);
              return { ...im, alt: r.alts[i] };
            }
            return im;
          }),
        }));
        setAiAltKeys(keys);
      }
      toast.success("AI suggestion applied — review the highlighted fields");
    } catch (e) {
      toast.error(e.message);
    } finally {
      setAiBusy(null);
    }
  };

  /* ───────── misc actions ───────── */
  const genSku = async () => {
    try {
      const r = await api("/api/admin/products/sku");
      set("sku", r.sku);
    } catch (e) {
      toast.error(e.message);
    }
  };

  const save = async (overrides = {}) => {
    const f = { ...formRef.current, ...overrides };
    if (!f.name.trim()) return toast.error("Saree name is required");
    if (!(Number(f.price) > 0)) return toast.error("Selling price is required");
    if (f.status === "ACTIVE" && !f.images.length) return toast.error("Add at least one photo before publishing");
    if (f.hex && !/^#[0-9a-f]{6}$/i.test(f.hex)) return toast.error("Shade hex must look like #7a1636");
    setSaving(true);
    const body = {
      ...f,
      category: f.category || null,
      family: f.family || null,
      colour: f.colour || null,
      hex: f.hex || null,
      badge: f.badge || null,
      price: Number(f.price),
      mrp: Number(f.mrp) || Number(f.price),
      costPrice: f.costPrice === "" ? null : Number(f.costPrice),
      stock: Number(f.stock) || 0,
      lowStockAt: Number(f.lowStockAt) || 0,
      highlights: f.highlights.filter((h) => h.trim()),
    };
    try {
      const r = await api(isNew ? "/api/admin/products" : `/api/admin/products/${product.id}`, { method: isNew ? "POST" : "PUT", body });
      const p = r.product;
      const saved = { ...f, slug: p.slug, sku: p.sku, category: p.category || "", colour: p.colour || "", fabric: p.fabric ?? f.fabric, type: p.type, material: p.material, occasion: p.occasion, collection: p.collection };
      setForm(saved);
      setBaseline(JSON.stringify(saved));
      setAiPrev({});
      setAiAltKeys(new Set());
      setSlugTouched(true);
      toast.success(isNew ? "Saree created" : "Saved");
      if (isNew) router.replace(`/admin/products/${p.id}`);
      else router.refresh();
    } catch (e) {
      const issues = e.data?.issues;
      if (issues) {
        const [k, v] = Object.entries(issues)[0] || [];
        toast.error(k ? `${k}: ${v?.[0]}` : e.message);
      } else toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  // Ctrl/Cmd+S
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
  useEffect(() => {
    const h = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveRef.current();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const duplicate = async () => {
    try {
      const r = await api(`/api/admin/products/${product.id}/duplicate`, { method: "POST" });
      toast.success("Duplicated as draft");
      router.push(`/admin/products/${r.product.id}`);
    } catch (e) {
      toast.error(e.message);
    }
  };
  const remove = async () => {
    const r = await api(`/api/admin/products/${product.id}`, { method: "DELETE" });
    toast.success(r.message || "Deleted");
    setBaseline(JSON.stringify(formRef.current));
    router.push("/admin/products");
  };

  /* ───────── derived ───────── */
  const price = Number(form.price) || 0;
  const mrp = Number(form.mrp) || 0;
  const cost = Number(form.costPrice) || 0;
  const discount = discountPct(price, mrp);
  const margin = cost && price ? Math.round(((price - cost) / price) * 100) : null;
  const aiCount = Object.keys(aiPrev).length;
  const primaryChoices = [...new Set([...form.type, ...form.occasion, ...form.material])];
  const colourCat = cats("colour").find((c) => c.slug === form.colour);
  const busy = (t) => aiBusy === t;
  const ai = { aiBusy, aiOn, run: fieldAi };
  const detectedText = Array.isArray(aiInfo?.meta?.visibleText) ? aiInfo.meta.visibleText.join(" · ") : aiInfo?.meta?.visibleText;

  return (
    <div className="pb-24">
      {/* sticky top bar */}
      <div className="sticky top-14 z-30 -mx-3 mb-5 border-b border-line bg-ink/80 px-3 py-2.5 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="flex items-center gap-2">
          <BackLink href="/admin/products" className="a-btn a-btn-ghost a-btn-sm a-btn-icon" aria-label="Back to sarees">
            <ArrowLeft />
          </BackLink>
          <div className="min-w-0 flex-1">
            <div className="truncate font-display text-[22px] leading-none sm:text-[26px]">{form.name || (isNew ? "New saree" : "Untitled")}</div>
            <div className="mt-1 flex items-center gap-2 text-[11px] text-mute">
              <span className="font-mono">{form.sku || "SKU auto"}</span>
              {form.aiGenerated && (
                <Pill tone="gold" className="!h-[18px] !text-[10px]">
                  AI assisted
                </Pill>
              )}
              <AnimatePresence>
                {dirty && (
                  <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-1 text-gold-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-gold" /> Unsaved
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </div>
          {aiCount > 0 && (
            <div className="hidden items-center gap-1 rounded-xl border border-gold/30 bg-gold/5 px-2 py-1 md:flex">
              <span className="text-[11.5px] text-gold-2">
                <span className="a-num">{aiCount}</span> AI changes
              </span>
              <button className="a-btn a-btn-ghost a-btn-sm" onClick={acceptAll}>
                Accept all
              </button>
              <button className="a-btn a-btn-ghost a-btn-sm" onClick={undoAll}>
                Undo all
              </button>
            </div>
          )}
          {!isNew && form.status === "ACTIVE" && (
            <a href={storeUrl(`/product/${form.slug}`)} target="_blank" rel="noreferrer" className="a-btn a-btn-ghost a-btn-sm hidden sm:inline-flex">
              <Eye /> View
            </a>
          )}
          {form.status !== "ACTIVE" && (
            <button className="a-btn a-btn-sm hidden sm:inline-flex" disabled={saving} onClick={() => save({ status: "ACTIVE" })}>
              <Rocket /> Save & publish
            </button>
          )}
          <button className="a-btn a-btn-gold" disabled={saving} onClick={() => save()} title="Save (Ctrl+S)">
            {saving ? <Spinner /> : <Save />} <span className="hidden sm:inline">Save</span>
          </button>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* ══════════ MAIN ══════════ */}
        <div className="min-w-0 space-y-5">
          <Card
            title="Photos"
            icon={ImageIcon}
            actions={
              form.images.length > 0 && (
                <AiBtn ai={ai} task="alt" icon={ScanSearch}>
                  Alt text
                </AiBtn>
              )
            }
          >
            <ImageUploader
              images={form.images}
              onChange={(imgs) => setForm((f) => ({ ...f, images: imgs }))}
              onUploaded={onUploaded}
              analysing={busy("fill")}
              aiAltKeys={aiAltKeys}
              kind={form.kind}
              focus={form.focus}
            />

            {/* AI create-from-photo console */}
            <div className="mt-4 overflow-hidden rounded-2xl border border-gold/25 bg-[linear-gradient(120deg,rgba(122,29,58,.08),rgba(255,194,26,.06)_60%,transparent)]">
              <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-[13.5px] font-semibold">
                    <Sparkles className="h-4 w-4 text-gold" /> Create from photo
                  </div>
                  <p className="mt-0.5 text-[12px] text-mute">
                    Reads the first photo, picks the saree type, fabric, occasion and colour from your categories, notes the pattern, border and zari, then writes the name, description, highlights, tags and SEO. Every change is highlighted so you can accept or undo it.
                  </p>
                </div>
                <button type="button" className="a-btn a-btn-gold !h-10 flex-none" disabled={!!aiBusy || !form.images.length || !aiOn} onClick={() => runAutofill()}>
                  {busy("fill") ? <Loader2 className="animate-spin" /> : <Wand2 />} {busy("fill") ? "Analysing…" : "✦ Create from photo"}
                </button>
              </div>
              <div className="grid gap-3 border-t border-gold/15 px-4 py-3 sm:grid-cols-[1fr_auto_auto] sm:items-center">
                <input className="a-input a-input-sm" placeholder="Optional hint for AI, e.g. “Banarasi art silk, gold zari, for wedding guests”" value={hint} onChange={(e) => setHint(e.target.value)} maxLength={300} />
                <Toggle
                  checked={autoRun}
                  onChange={(v) => {
                    setAutoRun(v);
                    try {
                      localStorage.setItem("adm-ai-autorun", v ? "1" : "0");
                    } catch {}
                  }}
                  label={<span className="text-[12px]">Auto-run on upload</span>}
                />
                <Toggle checked={onlyEmpty} onChange={setOnlyEmpty} label={<span className="text-[12px]">Only fill empty fields</span>} />
              </div>
              {!aiOn && <div className="border-t border-gold/15 px-4 py-2 text-[12px] text-ember">AI is offline: NVIDIA key not set (Settings → AI).</div>}
              <AnimatePresence>
                {aiInfo && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="border-t border-gold/15">
                    <div className="flex flex-wrap items-center gap-2 px-4 py-3 text-[12px]">
                      <span className="text-mute">Detected:</span>
                      {aiInfo.detected?.color && (
                        <Pill tone="lume" dot={false}>
                          {aiInfo.detected.hex && <span className="mr-1 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: aiInfo.detected.hex }} />}
                          {aiInfo.detected.color}
                        </Pill>
                      )}
                      {[...(aiInfo.detected?.type || []), ...(aiInfo.detected?.material || [])].map((s) => (
                        <Pill key={s} tone="info" dot={false}>
                          {nameOf[s] || s}
                        </Pill>
                      ))}
                      {aiInfo.meta?.style && (
                        <Pill tone="mute" dot={false}>
                          {aiInfo.meta.style}
                        </Pill>
                      )}
                      <Pill tone={(aiInfo.meta?.confidence || 0) >= 0.7 ? "lume" : (aiInfo.meta?.confidence || 0) >= 0.4 ? "gold" : "ember"}>
                        <span className="a-num">{Math.round((aiInfo.meta?.confidence || 0) * 100)}%</span> confidence
                      </Pill>
                      {detectedText && <span className="text-mute">Visible text: “{detectedText}”</span>}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {form.images.length > 0 && (
              <div className="mt-5 border-t border-line pt-4">
                <GroupLabel label="Card focus point" right={<Crosshair className="h-3.5 w-3.5 text-mute" />} hint="Click the spot that must stay visible when the photo is cropped for product cards.">
                  <FocusPicker src={form.images[0].url} value={form.focus} onChange={(v) => set("focus", v)} kind={form.kind} />
                </GroupLabel>
              </div>
            )}
          </Card>

          <Card title="Basics" icon={Type}>
            <div className="grid gap-4">
              <Field label="Saree name" counter={form.name.length} max={110} right={mark("name")}>
                <input
                  className={cn("a-input !h-10 !text-[14px]", glow("name"), typing.has("name") && "ai-caret")}
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder="e.g. Ruby Red Kanjivaram Silk Saree with Gold Zari Border"
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="URL slug" hint={`/product/${form.slug || "…"}`} right={mark("slug")}>
                  <div className="flex gap-1.5">
                    <input
                      className={cn("a-input font-mono !text-[12px]", glow("slug"))}
                      value={form.slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        set("slug", slugify(e.target.value));
                      }}
                    />
                    <button
                      type="button"
                      className="a-btn a-btn-sm a-btn-ghost !h-9"
                      onClick={() => {
                        setSlugTouched(false);
                        set("slug", slugify(`${form.name}`));
                      }}
                      title="Regenerate from name"
                    >
                      ↺
                    </button>
                  </div>
                </Field>
                <Field label="SKU" hint="Leave blank to auto-generate (VRM-SAR-###)">
                  <div className="flex gap-1.5">
                    <input className="a-input font-mono !text-[12.5px] uppercase" value={form.sku} onChange={(e) => set("sku", e.target.value.toUpperCase())} placeholder="VRM-SAR-001" />
                    <button type="button" className="a-btn a-btn-sm !h-9" onClick={genSku}>
                      Generate
                    </button>
                  </div>
                </Field>
                <Field label="Photo kind" right={mark("kind")}>
                  <select className={cn("a-input", glow("kind"))} value={form.kind} onChange={(e) => set("kind", e.target.value)}>
                    {KINDS.map((k) => (
                      <option key={k.value} value={k.value}>
                        {k.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Badge">
                  <select className="a-input" value={form.badge || ""} onChange={(e) => set("badge", e.target.value)}>
                    <option value="">No badge</option>
                    {form.badge && !BADGES.includes(form.badge) && <option value={form.badge}>{form.badge}</option>}
                    {BADGES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <Field label="Short description" counter={form.shortDescription.length} max={160} right={mark("shortDescription")} hint="Shown under the title and in product cards.">
                <textarea
                  rows={2}
                  className={cn("a-input !min-h-0", glow("shortDescription"), typing.has("shortDescription") && "ai-caret")}
                  value={form.shortDescription}
                  onChange={(e) => set("shortDescription", e.target.value)}
                />
              </Field>
            </div>
          </Card>

          <Card title="Categories" icon={Shapes}>
            <div className="grid gap-5">
              {["type", "material", "occasion", "collection"].map((k) => (
                <GroupLabel key={k} label={groups[k]?.plural || k} right={mark(k)}>
                  <div className={cn("rounded-xl", glow(k))}>
                    <ChipSelect options={cats(k)} value={form[k]} onChange={(v) => set(k, v)} />
                  </div>
                </GroupLabel>
              ))}
              <GroupLabel label={groups.colour?.label || "Colour"} right={mark("colour")} hint="One colour family — drives the colour filter and the default 3D fabric.">
                <div className={cn("rounded-xl", glow("colour"))}>
                  <ColourSelect options={cats("colour")} value={form.colour} onChange={(v) => set("colour", v)} />
                </div>
              </GroupLabel>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Primary category" right={mark("category")} hint="Used for breadcrumbs and the card eyebrow. Defaults to the first saree type.">
                  <select className={cn("a-input", glow("category"))} value={form.category} onChange={(e) => set("category", e.target.value)}>
                    <option value="">Automatic</option>
                    {form.category && !primaryChoices.includes(form.category) && <option value={form.category}>{nameOf[form.category] || form.category} (not selected above)</option>}
                    {primaryChoices.map((s) => (
                      <option key={s} value={s}>
                        {nameOf[s] || s}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Weave family" hint="Colourways of the same family are offered as swatches.">
                  <select className="a-input" value={form.family} onChange={(e) => set("family", e.target.value)}>
                    <option value="">None</option>
                    {FAMILIES.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            </div>
          </Card>

          <Card title="Details" icon={Palette}>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Shade name" right={mark("color")}>
                <input className={cn("a-input", glow("color"))} value={form.color} onChange={(e) => set("color", e.target.value)} placeholder="e.g. Ruby red" />
              </Field>
              <Field label="Shade hex" right={mark("hex")}>
                <div className="flex gap-1.5">
                  <input type="color" className="h-9 w-10 flex-none cursor-pointer rounded-lg border border-line bg-transparent" value={/^#[0-9a-f]{6}$/i.test(form.hex) ? form.hex : colourCat?.hex || "#7a1636"} onChange={(e) => set("hex", e.target.value)} aria-label="Pick shade" />
                  <input className={cn("a-input font-mono !text-[12px]", glow("hex"))} value={form.hex} onChange={(e) => set("hex", e.target.value.trim())} placeholder="#7a1636" maxLength={7} />
                </div>
              </Field>
              <Field label="Fabric (as worded)" right={mark("fabricType")}>
                <input className={cn("a-input", glow("fabricType"))} value={form.fabricType} onChange={(e) => set("fabricType", e.target.value)} placeholder="e.g. Art silk, Pure georgette" />
              </Field>
              <Field label="Zari" right={mark("zari")}>
                <input className={cn("a-input", glow("zari"))} value={form.zari} onChange={(e) => set("zari", e.target.value)} placeholder="e.g. Gold-tone zari" />
              </Field>
              <Field label="Weave" right={mark("weave")} className="sm:col-span-2">
                <input className={cn("a-input", glow("weave"))} value={form.weave} onChange={(e) => set("weave", e.target.value)} placeholder="e.g. Temple border with butta body and rich pallu" />
              </Field>
              {Object.keys(ATTR_LABEL).map((k) => {
                const opts = SAREE_ATTRS[k];
                const val = form[k] || "";
                return (
                  <Field key={k} label={ATTR_LABEL[k]} right={mark(k)}>
                    <select className={cn("a-input", glow(k))} value={val} onChange={(e) => set(k, e.target.value)}>
                      <option value="">—</option>
                      {val && !opts.includes(val) && <option value={val}>{val}</option>}
                      {opts.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </Field>
                );
              })}
              <Field label="Ships">
                <select className="a-input" value={form.ships} onChange={(e) => set("ships", e.target.value)}>
                  {form.ships && !SAREE_ATTRS.ships.includes(form.ships) && <option value={form.ships}>{form.ships}</option>}
                  {SAREE_ATTRS.ships.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Length">
                <input className="a-input" value={form.length} onChange={(e) => set("length", e.target.value)} placeholder="5.5 m + 0.8 m blouse" />
              </Field>
              <Field label="Weight">
                <input className="a-input" value={form.weight} onChange={(e) => set("weight", e.target.value)} placeholder="e.g. 650 g" />
              </Field>
              <Field label="Care" className="sm:col-span-2">
                <input className="a-input" value={form.care} onChange={(e) => set("care", e.target.value)} placeholder="Dry clean only" />
              </Field>
              <div className="flex items-end pb-1">
                <Toggle checked={form.blouse} onChange={(v) => set("blouse", v)} label="Blouse piece included" />
              </div>
            </div>
          </Card>

          <Card
            title="Description"
            icon={Wand}
            actions={
              <div className="flex flex-wrap items-center gap-1.5">
                <select className="a-input a-input-sm !w-28" value={tone} onChange={(e) => setTone(e.target.value)} aria-label="Tone">
                  <option value="premium">Premium</option>
                  <option value="heritage">Heritage</option>
                  <option value="festive">Festive</option>
                  <option value="minimal">Minimal</option>
                  <option value="playful">Playful</option>
                </select>
                <AiBtn ai={ai} task="description" extra={{ tone }} icon={Wand2}>
                  Rewrite
                </AiBtn>
                {LANGS.map(([lang, label]) => (
                  <AiBtn ai={ai} key={lang} task="translate" extra={{ lang }} icon={Languages} className="!hidden sm:!inline-flex">
                    {label}
                  </AiBtn>
                ))}
              </div>
            }
          >
            <div className="mb-2 flex items-center justify-between">
              <div className="flex gap-1 rounded-lg border border-line p-0.5">
                {["write", "preview"].map((t) => (
                  <button key={t} type="button" onClick={() => setDescTab(t)} className={cn("h-6 rounded-md px-2.5 text-[11.5px] capitalize", descTab === t ? "bg-ink-4 text-bone" : "text-mute")}>
                    {t === "write" ? "HTML" : "Preview"}
                  </button>
                ))}
              </div>
              <span className="flex items-center gap-2">
                {mark("description")}
                <span className="a-num text-[10.5px] text-mute">{(form.description || "").replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length} words</span>
              </span>
            </div>
            {descTab === "write" ? (
              <textarea
                rows={10}
                className={cn("a-input font-mono !text-[12px]", glow("description"), typing.has("description") && "ai-caret")}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder="<p>…</p><ul><li>…</li></ul>  — allowed tags: p, ul, li, strong, h3"
              />
            ) : (
              <div
                className={cn("prose-lux max-h-[420px] overflow-y-auto rounded-xl border border-line bg-ink p-4 !text-[13.5px]", glow("description"))}
                dangerouslySetInnerHTML={{ __html: form.description || "<p style='opacity:.5'>Nothing yet.</p>" }}
              />
            )}
            <div className="mt-5">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="a-label !mb-0">Highlights</span>
                <span className="flex items-center gap-2">
                  {mark("highlights")}
                  <AiBtn ai={ai} task="highlights">Generate</AiBtn>
                </span>
              </div>
              <div className={cn("rounded-xl p-0.5", glow("highlights"))}>
                <ListEditor value={form.highlights} onChange={(v) => set("highlights", v)} max={10} />
              </div>
            </div>
            <div className="mt-5">
              <GroupLabel label={`Tags (${form.tags.length})`} right={mark("tags")} hint="Used by on-site search and related sarees.">
                <div className={cn("rounded-xl", glow("tags"))}>
                  <TagInput value={form.tags} onChange={(v) => set("tags", v.map((t) => t.toLowerCase()))} placeholder="red silk saree, wedding saree…" max={30} />
                </div>
              </GroupLabel>
            </div>
          </Card>

          <Card
            title="Search engine listing"
            icon={Search}
            actions={
              <div className="flex gap-1.5">
                <AiBtn ai={ai} task="seo">Generate SEO</AiBtn>
                <AiBtn ai={ai} task="tags" icon={Tag}>
                  Tags
                </AiBtn>
              </div>
            }
          >
            <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
              <div className="space-y-4">
                <Field label="SEO title" counter={form.seoTitle.length} max={60} right={mark("seoTitle")}>
                  <input className={cn("a-input", glow("seoTitle"), typing.has("seoTitle") && "ai-caret")} value={form.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} placeholder={form.name} />
                </Field>
                <Field label="Meta description" counter={form.seoDesc.length} max={155} right={mark("seoDesc")}>
                  <textarea rows={3} className={cn("a-input !min-h-0", glow("seoDesc"), typing.has("seoDesc") && "ai-caret")} value={form.seoDesc} onChange={(e) => set("seoDesc", e.target.value)} />
                </Field>
              </div>
              <div>
                <span className="a-label">Google preview</span>
                <SerpPreview title={form.seoTitle || form.name} slug={form.slug} desc={form.seoDesc || form.shortDescription} storeName={storeName} />
              </div>
            </div>
          </Card>

          <Card title="3D Studio fabric" icon={Layers}>
            <p className="a-hint -mt-1 mb-3">How this saree drapes in the 3D Saree Studio on the product page.</p>
            <FabricEditor value={form.fabric} onChange={(v) => set("fabric", v)} colour={form.colour} />
          </Card>
        </div>

        {/* ══════════ SIDE ══════════ */}
        <div className="space-y-5 xl:sticky xl:top-[124px] xl:max-h-[calc(100dvh-140px)] xl:overflow-y-auto xl:pb-4 xl:pr-1">
          <Card title="Status" icon={Rocket}>
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-line bg-ink-2 p-1">
              {[
                ["DRAFT", "Draft", "bg-gold text-white"],
                ["ACTIVE", "Active", "bg-lume text-white"],
                ["ARCHIVED", "Archived", "bg-ink-4 text-bone"],
              ].map(([v, l, on]) => (
                <button key={v} type="button" onClick={() => set("status", v)} className={cn("h-8 rounded-lg text-[12px] font-semibold transition-colors", form.status === v ? on : "text-mute hover:text-bone")}>
                  {l}
                </button>
              ))}
            </div>
            <p className="a-hint mt-2">{form.status === "ACTIVE" ? "Visible in the store." : form.status === "DRAFT" ? "Hidden — only admins can see it." : "Hidden and removed from listings."}</p>
            <div className="mt-3 space-y-2.5 border-t border-line pt-3">
              <Toggle checked={form.isFeatured} onChange={(v) => set("isFeatured", v)} label="Featured" hint="Pinned on the homepage & top of listings" />
              <Toggle checked={form.codAvailable} onChange={(v) => set("codAvailable", v)} label="Cash on Delivery available" />
            </div>
            {!isNew && (
              <div className="mt-3 flex gap-1.5 border-t border-line pt-3">
                <button type="button" className="a-btn a-btn-ghost a-btn-sm" onClick={duplicate}>
                  <Copy /> Duplicate
                </button>
                {isAdmin && (
                  <ConfirmButton className="a-btn a-btn-ghost a-btn-sm hover:!text-danger" title="Delete this saree?" message="Sarees with orders are archived instead." confirmLabel="Delete" onConfirm={remove}>
                    Delete
                  </ConfirmButton>
                )}
              </div>
            )}
          </Card>

          <Card title="Pricing" icon={IndianRupee}>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Selling price ₹">
                <input type="number" min={1} className="a-input a-num !h-10 !text-[15px]" value={form.price} onChange={(e) => set("price", e.target.value)} />
              </Field>
              <Field label="MRP ₹">
                <input type="number" min={0} className="a-input a-num !h-10" value={form.mrp} onChange={(e) => set("mrp", e.target.value)} placeholder={form.price} />
              </Field>
              <Field label="Cost ₹" hint="Private — for margin">
                <input type="number" min={0} className="a-input a-num" value={form.costPrice} onChange={(e) => set("costPrice", e.target.value)} />
              </Field>
              <div className="rounded-xl border border-line bg-ink-2 p-2.5 text-[12px]">
                <div className="flex justify-between">
                  <span className="text-mute">Discount</span>
                  <span className={cn("a-num", discount ? "text-ember" : "text-mute")}>{discount}%</span>
                </div>
                <div className="mt-1 flex justify-between">
                  <span className="text-mute">Margin</span>
                  <span className={cn("a-num", margin === null ? "text-mute" : margin < 15 ? "text-ember" : "text-lume")}>{margin === null ? "—" : `${margin}%`}</span>
                </div>
                <div className="mt-1 flex justify-between">
                  <span className="text-mute">Profit</span>
                  <span className="a-num">{cost && price ? formatINR(price - cost) : "—"}</span>
                </div>
              </div>
            </div>
            {mrp > 0 && price > mrp && <p className="mt-2 text-[11.5px] text-ember">MRP is lower than price — it will be raised to the selling price on save.</p>}
            {aiInfo?.priceBand && (
              <div className="mt-3 rounded-xl border border-dashed border-gold/40 bg-gold/5 p-2.5 text-[12px]">
                <div className="flex items-center gap-1.5 text-gold-2">
                  <Sparkles className="h-3.5 w-3.5" /> AI price hint (not applied)
                </div>
                <div className="a-num mt-1 text-[14px]">
                  {formatINR(aiInfo.priceBand.min)} – {formatINR(aiInfo.priceBand.max)}
                </div>
                {aiInfo.priceBand.note && <div className="mt-0.5 text-mute">{aiInfo.priceBand.note}</div>}
                <div className="mt-2 flex gap-1.5">
                  <button type="button" className="a-btn a-btn-ghost a-btn-sm" onClick={() => set("price", aiInfo.priceBand.min)}>
                    Use low as price
                  </button>
                  <button type="button" className="a-btn a-btn-ghost a-btn-sm" onClick={() => set("mrp", aiInfo.priceBand.max)}>
                    Use high as MRP
                  </button>
                </div>
              </div>
            )}
          </Card>

          <Card title="Stock" icon={Boxes}>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Stock">
                <div className="flex">
                  <button type="button" className="a-btn a-btn-icon !rounded-r-none" onClick={() => set("stock", Math.max(0, Number(form.stock) - 1))} aria-label="Decrease stock">
                    −
                  </button>
                  <input type="number" min={0} className="a-input a-num !rounded-none text-center" value={form.stock} onChange={(e) => set("stock", e.target.value)} />
                  <button type="button" className="a-btn a-btn-icon !rounded-l-none" onClick={() => set("stock", Number(form.stock) + 1)} aria-label="Increase stock">
                    +
                  </button>
                </div>
              </Field>
              <Field label="Low-stock alert at">
                <input type="number" min={0} className="a-input a-num" value={form.lowStockAt} onChange={(e) => set("lowStockAt", e.target.value)} />
              </Field>
            </div>
          </Card>

          <div>
            <span className="a-label">Storefront preview</span>
            <div className="mx-auto max-w-[260px]">
              <ProductPreviewCard form={form} typeName={nameOf[form.category] || nameOf[form.type[0]] || ""} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
