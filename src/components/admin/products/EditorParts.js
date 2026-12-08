"use client";

import { ArrowDown, ArrowUp, Check, Plus, Sparkles, Trash2, Undo2 } from "lucide-react";
import { cn, formatINR, discountPct } from "@/lib/utils";
import { FABRIC_BASES, resolveFabric } from "@/lib/saree-attrs";

/** Inline "AI changed this" control shown beside a field label. */
export function AiMark({ active, onAccept, onUndo }) {
  if (!active) return null;
  return (
    <span className="inline-flex items-center gap-1">
      <span className="inline-flex items-center gap-1 font-mono text-[9.5px] uppercase tracking-widest text-gold-2">
        <Sparkles className="h-3 w-3" /> AI
      </span>
      <button type="button" onClick={onAccept} className="rounded p-0.5 text-lume hover:bg-lume/10" title="Accept" aria-label="Accept AI value">
        <Check className="h-3.5 w-3.5" />
      </button>
      <button type="button" onClick={onUndo} className="rounded p-0.5 text-mute hover:bg-ink-4 hover:text-bone" title="Undo" aria-label="Undo AI value">
        <Undo2 className="h-3.5 w-3.5" />
      </button>
    </span>
  );
}

/** Label row used for groups of buttons (a <label> would forward clicks to the first button). */
export function GroupLabel({ label, right, hint, children, className }) {
  return (
    <div className={cn("block", className)}>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="a-label !mb-0">{label}</span>
        {right ? <span className="flex items-center gap-2">{right}</span> : null}
      </div>
      {children}
      {hint && <span className="a-hint block">{hint}</span>}
    </div>
  );
}

/** Ordered list of short strings (highlights). */
export function ListEditor({ value = [], onChange, placeholder = "Add a highlight", max = 8, className }) {
  const set = (i, v) => onChange(value.map((x, j) => (j === i ? v : x)));
  const move = (i, d) => {
    const n = [...value];
    const [x] = n.splice(i, 1);
    n.splice(i + d, 0, x);
    onChange(n);
  };
  return (
    <div className={cn("space-y-1.5", className)}>
      {value.map((h, i) => (
        <div key={i} className="flex items-center gap-1.5">
          <span className="a-num w-5 text-center text-[11px] text-mute">{i + 1}</span>
          <input className="a-input a-input-sm flex-1" value={h} maxLength={160} onChange={(e) => set(i, e.target.value)} />
          <button type="button" className="a-btn a-btn-ghost a-btn-sm a-btn-icon" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">
            <ArrowUp />
          </button>
          <button type="button" className="a-btn a-btn-ghost a-btn-sm a-btn-icon" disabled={i === value.length - 1} onClick={() => move(i, 1)} aria-label="Move down">
            <ArrowDown />
          </button>
          <button type="button" className="a-btn a-btn-ghost a-btn-sm a-btn-icon hover:!text-danger" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label="Remove">
            <Trash2 />
          </button>
        </div>
      ))}
      {value.length < max && (
        <button type="button" className="a-btn a-btn-ghost a-btn-sm" onClick={() => onChange([...value, ""])}>
          <Plus /> {placeholder}
        </button>
      )}
    </div>
  );
}

/** Multi-select chips for one category group. `options` = [{slug, name}]. */
export function ChipSelect({ options = [], value = [], onChange, empty = "No categories yet — add them under Categories." }) {
  if (!options.length) return <p className="a-hint">{empty}</p>;
  const known = new Set(options.map((o) => o.slug));
  const orphans = value.filter((v) => !known.has(v));
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((c) => {
        const on = value.includes(c.slug);
        return (
          <button key={c.slug} type="button" className="chip !h-7" data-active={on} aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== c.slug) : [...value, c.slug])}>
            {c.name}
          </button>
        );
      })}
      {orphans.map((s) => (
        <button key={s} type="button" className="chip !h-7 line-through opacity-60" data-active title="This category no longer exists — click to remove" onClick={() => onChange(value.filter((x) => x !== s))}>
          {s}
        </button>
      ))}
    </div>
  );
}

/** Single colour-family select shown as swatches. `options` = [{slug, name, hex}]. */
export function ColourSelect({ options = [], value, onChange }) {
  if (!options.length) return <p className="a-hint">No colour categories yet — add them under Categories.</p>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((c) => {
        const on = value === c.slug;
        return (
          <button
            key={c.slug}
            type="button"
            onClick={() => onChange(on ? "" : c.slug)}
            aria-pressed={on}
            title={c.hex ? `${c.name} · ${c.hex}` : c.name}
            className={cn("flex h-8 items-center gap-1.5 rounded-full border pl-1 pr-2.5 text-[12px] transition-colors", on ? "border-gold bg-gold/10 text-bone" : "border-line text-bone-2 hover:border-line-2")}
          >
            <span className="h-6 w-6 rounded-full border border-black/10" style={{ background: c.hex || "linear-gradient(135deg,#c33,#3a3,#33c)" }} />
            {c.name}
            {on && c.hex ? <span className="font-mono text-[10px] text-mute">{c.hex}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

/** Click on the photo to set its CSS object-position focus ("x% y%"). */
export function FocusPicker({ src, value = "50% 25%", onChange, kind = "photo" }) {
  const [x, y] = String(value || "50% 25%")
    .split(" ")
    .map((v) => parseInt(v, 10) || 0);
  if (!src) return <p className="a-hint">Upload a photo to set its focus point.</p>;
  const pick = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = Math.round(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)));
    const py = Math.round(Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100)));
    onChange(`${px}% ${py}%`);
  };
  return (
    <div className="grid grid-cols-[1fr_auto] gap-3">
      <button type="button" onClick={pick} className="relative aspect-[4/5] w-full cursor-crosshair overflow-hidden rounded-xl border border-line bg-ink-3" aria-label="Click to set the focus point">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className="h-full w-full object-contain" draggable={false} />
        <span className="pointer-events-none absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_2px_rgba(0,0,0,.45)]" style={{ left: `${x}%`, top: `${y}%` }} />
      </button>
      <div className="w-[96px] space-y-2">
        <div className="a-label !mb-0 !text-[9.5px]">Card crop</div>
        <div className="aspect-[3/4] overflow-hidden rounded-lg border border-line bg-ink-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" className={cn("h-full w-full", kind === "hanger" ? "object-contain" : "object-cover")} style={{ objectPosition: value }} />
        </div>
        <div className="font-mono text-[11px] text-mute">{value}</div>
        <button type="button" className="a-btn a-btn-ghost a-btn-sm" onClick={() => onChange("50% 25%")}>
          Reset
        </button>
      </div>
    </div>
  );
}

/** Flat preview of the 3D Studio material: woven body texture, tint, zari border. */
export function FabricTile({ fabric, colour, className }) {
  const f = resolveFabric(fabric, colour);
  const zari = f.zari === "silver" ? "linear-gradient(180deg,#f4f4f4,#9aa0a6 50%,#e8e8e8)" : "linear-gradient(180deg,#f5d77a,#b8862b 50%,#f1cf6b)";
  return (
    <div className={cn("relative overflow-hidden rounded-xl border border-line", className)} style={{ opacity: f.sheer ? 0.78 : 1 }}>
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `url(${f.body})`,
          backgroundSize: `${Math.round(180 * (f.tile || 0.5))}px`,
          filter: `saturate(${0.9 + (f.sheen || 0) * 0.3}) contrast(${1.25 - (f.roughness || 0.5) * 0.3})`,
        }}
      />
      {f.tint ? <div className="absolute inset-0" style={{ background: f.tint, mixBlendMode: "multiply", opacity: 0.85 }} /> : null}
      <div className="absolute inset-x-0 bottom-0 h-[26%]" style={{ backgroundImage: `url(${f.border})`, backgroundSize: "auto 100%" }} />
      <div className="absolute inset-x-0 bottom-[26%] h-1.5" style={{ background: zari }} />
      <div className="absolute inset-x-0 bottom-0 h-1" style={{ background: zari }} />
      <div className="absolute inset-0" style={{ background: `linear-gradient(115deg,transparent 30%,rgba(255,255,255,${0.25 * (f.sheen || 0)}) 48%,transparent 62%)` }} />
    </div>
  );
}

/** 3D Studio fabric controls. value = stored fabric json ({base, tint, zari, sheer, sheen, roughness}) or null. */
export function FabricEditor({ value, onChange, colour }) {
  const v = value || {};
  const r = resolveFabric(v, colour);
  const set = (k, x) => onChange({ ...v, [k]: x });
  return (
    <div className="grid gap-4 md:grid-cols-[1fr_180px]">
      <div className="space-y-4">
        <GroupLabel label="Base fabric" hint="Real woven swatch used by the 3D drape. Defaults from the colour family.">
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
            {Object.entries(FABRIC_BASES).map(([key, b]) => (
              <button
                key={key}
                type="button"
                onClick={() => set("base", key)}
                title={b.label}
                aria-pressed={r.base === key}
                className={cn("overflow-hidden rounded-lg border text-left transition-colors", r.base === key ? "border-gold ring-1 ring-gold" : "border-line hover:border-line-2")}
              >
                <span className="block aspect-square bg-cover" style={{ backgroundImage: `url(${b.body})` }} />
                <span className="block truncate px-1 py-0.5 text-[9.5px] text-mute">{b.label}</span>
              </button>
            ))}
          </div>
        </GroupLabel>
        <div className="grid gap-3 sm:grid-cols-3">
          <GroupLabel label="Tint">
            <div className="flex items-center gap-1.5">
              <input type="color" className="h-9 w-10 cursor-pointer rounded-lg border border-line bg-transparent" value={v.tint || "#ffffff"} onChange={(e) => set("tint", e.target.value)} aria-label="Tint colour" />
              <span className="font-mono text-[11px] text-mute">{v.tint || "none"}</span>
              {v.tint ? (
                <button type="button" className="a-btn a-btn-ghost a-btn-sm" onClick={() => set("tint", null)}>
                  Clear
                </button>
              ) : null}
            </div>
          </GroupLabel>
          <GroupLabel label="Zari">
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-ink-2 p-1">
              {["gold", "silver"].map((z) => (
                <button key={z} type="button" onClick={() => set("zari", z)} className={cn("h-7 rounded-lg text-[12px] capitalize", r.zari === z ? "bg-bone text-white" : "text-bone-2 hover:bg-ink-4")}>
                  {z}
                </button>
              ))}
            </div>
          </GroupLabel>
          <GroupLabel label="Sheer drape">
            <button type="button" onClick={() => set("sheer", !v.sheer)} className={cn("h-9 w-full rounded-xl border text-[12px]", v.sheer ? "border-gold bg-gold/10 text-bone" : "border-line text-bone-2")}>
              {v.sheer ? "Sheer (organza / georgette)" : "Opaque"}
            </button>
          </GroupLabel>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            ["sheen", "Sheen", 0, 1],
            ["roughness", "Roughness", 0.1, 1],
          ].map(([k, label, min, max]) => (
            <GroupLabel key={k} label={`${label} · ${Number(r[k] ?? 0).toFixed(2)}`}>
              <input type="range" min={min} max={max} step={0.05} value={r[k] ?? min} onChange={(e) => set(k, Number(e.target.value))} className="w-full accent-[var(--color-gold)]" aria-label={label} />
            </GroupLabel>
          ))}
        </div>
        {value ? (
          <button type="button" className="a-btn a-btn-ghost a-btn-sm" onClick={() => onChange(null)}>
            <Undo2 /> Reset to colour default
          </button>
        ) : null}
      </div>
      <div>
        <span className="a-label">Preview</span>
        <FabricTile fabric={v} colour={colour} className="aspect-[3/4] w-full" />
      </div>
    </div>
  );
}

/** Google search result preview. */
export function SerpPreview({ title, slug, desc, storeName = "Varnam" }) {
  const t = title || "Saree title";
  const host = (process.env.NEXT_PUBLIC_SITE_URL || "https://varnam.in").replace(/^https?:\/\//, "").replace(/\/$/, "");
  return (
    <div className="rounded-xl bg-white p-3.5 text-left font-[arial,sans-serif]">
      <div className="flex items-center gap-2">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-[#f1f3f4] text-[11px] font-bold text-[#202124]">{storeName[0]}</span>
        <div className="min-w-0 leading-tight">
          <div className="truncate text-[12.5px] text-[#202124]">{storeName}</div>
          <div className="truncate text-[11.5px] text-[#4d5156]">
            https://{host} › product › {slug || "…"}
          </div>
        </div>
      </div>
      <div className="mt-1.5 line-clamp-1 text-[17px] leading-snug text-[#1a0dab]">{t.length > 60 ? t.slice(0, 58) + " …" : t}</div>
      <div className="mt-0.5 line-clamp-2 text-[12.5px] leading-snug text-[#4d5156]">{desc || "Add a meta description so shoppers know why to click."}</div>
    </div>
  );
}

/** Storefront card preview (mirrors the shop card: tall image, badge, discount, shade). */
export function ProductPreviewCard({ form, typeName }) {
  const img = form.images?.[0]?.url;
  const img2 = form.images?.[1]?.url;
  const off = discountPct(Number(form.price) || 0, Number(form.mrp) || 0);
  const hanger = form.kind === "hanger";
  return (
    <div className="group overflow-hidden rounded-2xl border border-line bg-ink">
      <div className={cn("relative aspect-[3/4] overflow-hidden", hanger ? "bg-[#f4ede1]" : "bg-gradient-to-b from-ink-3 to-ink")}>
        {img ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={img}
              alt=""
              className={cn("absolute inset-0 h-full w-full transition-opacity duration-500", hanger ? "object-contain p-3" : "object-cover", img2 && "group-hover:opacity-0")}
              style={hanger ? undefined : { objectPosition: form.focus }}
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {img2 && <img src={img2} alt="" className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />}
          </>
        ) : (
          <div className="absolute inset-0 grid place-items-center text-xs text-mute">No photo</div>
        )}
        <div className="absolute left-2 top-2 flex flex-col gap-1">
          {form.badge && <span className="rounded-full bg-bone px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-white">{form.badge}</span>}
          {off > 0 && <span className="rounded-full bg-ember px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-white">−{off}%</span>}
        </div>
        {form.hex && <span className="absolute bottom-2 right-2 h-4 w-4 rounded-full border-2 border-white shadow" style={{ background: form.hex }} title={form.color || form.hex} />}
      </div>
      <div className="p-3">
        <div className="eyebrow !text-[9px]">{typeName || "Saree"}</div>
        <div className="mt-1 line-clamp-2 text-[13px] leading-snug">{form.name || "Saree name"}</div>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="a-num text-[14px]">{formatINR(form.price)}</span>
          {off > 0 && <span className="a-num text-[11.5px] text-mute line-through">{formatINR(form.mrp)}</span>}
        </div>
        <div className="mt-1 text-[11px] text-mute">{[form.color, form.ships, form.codAvailable && "COD"].filter(Boolean).join(" · ")}</div>
      </div>
    </div>
  );
}
