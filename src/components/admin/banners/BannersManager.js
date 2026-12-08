"use client";

/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight, CalendarClock, GalleryHorizontalEnd, ImageOff, Megaphone, Package, Plus, Search, Sparkles, Trash2, Type, X } from "lucide-react";
import { api } from "@/components/admin/fetcher";
import { Card, ConfirmButton, Empty, Field, ImagePicker, PageHeader, Pill, Spinner, Tabs, Toggle } from "@/components/admin/ui";
import { ReorderButtons, SplitEditor, moveItem, useEscape, useIsDesktop } from "@/components/admin/shared";
import { PROMO_THEME } from "@/lib/banner-meta";
import { cn, formatINR } from "@/lib/utils";

const PLACEMENTS = {
  home_hero: { label: "Home · Hero slides", hint: "Full-screen slides at the very top of the homepage" },
  home_promo: { label: "Home · Promo bands", hint: "Wide offer bands between the homepage rails" },
};
const LAYOUTS = {
  pedestal: { label: "Full-bleed photo", hint: "Photo fills the screen, copy on the left" },
  framed: { label: "Arch frame", hint: "Photo sits in a temple-arch frame on a silk wall" },
};
const THEME_LABEL = { maroon: "Maroon", emerald: "Emerald", gold: "Gold", ivory: "Ivory", ink: "Ink" };

const FIELDS = ["title", "subtitle", "eyebrow", "alt", "image", "focus", "ctaLabel", "ctaHref", "badge", "layout", "theme", "productId", "startsAt", "endsAt", "placement", "isActive", "sortOrder"];

/** ISO → value for <input type="datetime-local"> (local time). */
const toLocalInput = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const fromLocalInput = (v) => (v ? new Date(v).toISOString() : null);

const toForm = (b, placement) => ({
  title: b?.title || "",
  subtitle: b?.subtitle || "",
  eyebrow: b?.eyebrow || "",
  alt: b?.alt || "",
  image: b?.image || "",
  focus: b?.focus || "",
  ctaLabel: b?.ctaLabel || "",
  ctaHref: b?.ctaHref || "",
  badge: b?.badge || "",
  layout: LAYOUTS[b?.layout] ? b.layout : "pedestal",
  theme: PROMO_THEME[b?.theme] ? b.theme : "maroon",
  productId: b?.productId || "",
  product: b?.product || null,
  startsAt: toLocalInput(b?.startsAt),
  endsAt: toLocalInput(b?.endsAt),
  placement: b?.placement || placement || "home_hero",
  isActive: b?.isActive ?? true,
  sortOrder: b?.sortOrder ?? "",
});

/** live | scheduled | expired | off */
function scheduleState(b, now = Date.now()) {
  if (!b.isActive) return "off";
  if (b.startsAt && Date.parse(b.startsAt) > now) return "scheduled";
  if (b.endsAt && Date.parse(b.endsAt) < now) return "expired";
  return "live";
}
const fmtWhen = (iso) => (iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "");

function SchedulePill({ b }) {
  const s = scheduleState(b);
  if (s === "scheduled") return <Pill tone="info" title={`Starts ${fmtWhen(b.startsAt)}`}>Starts {fmtWhen(b.startsAt)}</Pill>;
  if (s === "expired") return <Pill tone="mute" title={`Ended ${fmtWhen(b.endsAt)}`}>Ended</Pill>;
  if (s === "live") return <Pill tone="lume">{b.endsAt ? `Live · ends ${fmtWhen(b.endsAt)}` : "Live"}</Pill>;
  return <Pill tone="mute">Hidden</Pill>;
}

export default function BannersManager({ banners, home, isAdmin }) {
  const router = useRouter();
  const isDesktop = useIsDesktop();
  const [items, setItems] = useState(banners);
  const [tab, setTab] = useState("home_hero");
  const [selected, setSelected] = useState(null); // null | "new" | id
  // eslint-disable-next-line react-hooks/set-state-in-effect -- resync after router.refresh()
  useEffect(() => setItems(banners), [banners]);

  const close = useCallback(() => setSelected(null), []);
  useEscape(isDesktop && !!selected, close);

  const counts = useMemo(() => {
    const m = {};
    for (const b of items) m[b.placement] = (m[b.placement] || 0) + 1;
    return m;
  }, [items]);
  const visible = items.filter((b) => b.placement === tab);
  const current = selected && selected !== "new" ? items.find((b) => b.id === selected) : null;

  const patch = async (b, data, msg) => {
    setItems((xs) => xs.map((x) => (x.id === b.id ? { ...x, ...data } : x)));
    try {
      await api(`/api/admin/banners/${b.id}`, { method: "PATCH", body: data });
      toast.success(msg);
      router.refresh();
    } catch (e) {
      setItems((xs) => xs.map((x) => (x.id === b.id ? b : x)));
      toast.error(e.message);
    }
  };

  const move = async (b, dir) => {
    const group = items.filter((x) => x.placement === b.placement);
    const i = group.indexOf(b);
    const nextGroup = moveItem(group, i, i + dir);
    if (nextGroup === group) return;
    const prev = items;
    const order = new Map(nextGroup.map((x, k) => [x.id, k]));
    setItems((xs) => xs.map((x) => (order.has(x.id) ? { ...x, sortOrder: order.get(x.id) } : x)).sort((a, z) => a.sortOrder - z.sortOrder));
    try {
      await api("/api/admin/banners/reorder", { method: "POST", body: { ids: nextGroup.map((x) => x.id) } });
      router.refresh();
    } catch (e) {
      setItems(prev);
      toast.error(e.message);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Storefront"
        title="Hero & Banners"
        description="Homepage hero slides, offer bands, the announcement bar and the weave marquee."
        actions={
          <button className="a-btn a-btn-gold" onClick={() => setSelected("new")}>
            <Plus /> New {tab === "home_hero" ? "hero slide" : "promo band"}
          </button>
        }
      />

      <Tabs
        className="mb-4"
        value={tab}
        onChange={(t) => {
          setTab(t);
          setSelected(null);
        }}
        tabs={Object.entries(PLACEMENTS).map(([k, v]) => ({ value: k, label: v.label, count: counts[k] || 0 }))}
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_480px]">
        <div className="min-w-0">
          {visible.length === 0 ? (
            <Empty icon={GalleryHorizontalEnd} title="Nothing here yet" action={<button className="a-btn a-btn-gold" onClick={() => setSelected("new")}><Plus /> Create one</button>}>
              {tab === "home_hero" ? "Without any live slide the hero section is hidden." : "Promo bands appear between the homepage rails."}
            </Empty>
          ) : (
            <ul className="grid grid-cols-1 gap-2 [&>li]:min-w-0">
              {visible.map((b, gi) => {
                const thumb = b.image || b.product?.image;
                const th = PROMO_THEME[b.theme] || PROMO_THEME.maroon;
                return (
                  <li
                    key={b.id}
                    onClick={() => setSelected(b.id)}
                    className={cn(
                      "a-card flex cursor-pointer items-center gap-3 p-2.5 transition-colors hover:border-line-2",
                      selected === b.id && "!border-gold/60 ring-2 ring-gold/15",
                      scheduleState(b) !== "live" && "opacity-70"
                    )}
                  >
                    <div onClick={(e) => e.stopPropagation()}>
                      <ReorderButtons label={b.title} disableUp={gi === 0} disableDown={gi === visible.length - 1} onUp={() => move(b, -1)} onDown={() => move(b, 1)} />
                    </div>
                    <div className="relative aspect-[16/9] w-28 flex-none overflow-hidden rounded-lg sm:w-36" style={{ background: th.bg }}>
                      {thumb ? (
                        <img src={thumb} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: b.focus || "50% 25%" }} />
                      ) : (
                        <ImageOff className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 text-white/70" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold">{b.title.replace(/\n/g, " ")}</div>
                      {b.subtitle && <div className="truncate text-[12px] text-mute">{b.subtitle}</div>}
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <SchedulePill b={b} />
                        {b.placement === "home_hero" && (
                          <Pill tone="info" dot={false}>
                            {LAYOUTS[b.layout]?.label || b.layout}
                          </Pill>
                        )}
                        {b.product && (
                          <span className="inline-flex max-w-[180px] items-center gap-1 truncate text-[11px] text-mute">
                            <Package className="h-3 w-3 flex-none" /> {b.product.name}
                          </span>
                        )}
                      </div>
                    </div>
                    <div onClick={(e) => e.stopPropagation()}>
                      <Toggle checked={b.isActive} onChange={(v) => patch(b, { isActive: v }, v ? "Banner live" : "Banner hidden")} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <BannerEditor
          key={selected || "none"}
          banner={current}
          defaultPlacement={tab}
          open={selected === "new" || !!current}
          isDesktop={isDesktop}
          canDelete={isAdmin}
          onClose={close}
          onSaved={(b) => {
            setItems((xs) => (xs.some((x) => x.id === b.id) ? xs.map((x) => (x.id === b.id ? b : x)) : [...xs, b]));
            setSelected(b.id);
            router.refresh();
          }}
          onDeleted={(id) => {
            setItems((xs) => xs.filter((x) => x.id !== id));
            setSelected(null);
            router.refresh();
          }}
        />
      </div>

      <HomepageCopy home={home} isAdmin={isAdmin} />
    </div>
  );
}

/** Mirrors the storefront hero (pedestal / framed) and promo band. */
function BannerPreview({ b }) {
  const p = b.product;
  const visual = b.image || p?.image;
  const lines = (b.title || "Your headline\nhere").split("\n").slice(0, 2);
  if (b.placement === "home_promo") {
    const th = PROMO_THEME[b.theme] || PROMO_THEME.maroon;
    return (
      <div className="relative grid aspect-[21/8] grid-cols-[1.3fr_1fr] overflow-hidden rounded-xl" style={{ background: th.bg, color: th.fg }}>
        <div className="flex flex-col justify-center gap-1 p-[5%]">
          {b.eyebrow && (
            <span className="text-[8px] font-semibold uppercase tracking-[0.25em]" style={{ color: th.accent }}>
              {b.eyebrow}
            </span>
          )}
          {b.badge && (
            <span className="font-display text-[22px] leading-none" style={{ color: th.accent }}>
              {b.badge}
            </span>
          )}
          <span className="font-display text-[18px] leading-tight">{lines.join(" ")}</span>
          {b.subtitle && <span className="line-clamp-2 text-[9.5px] opacity-80">{b.subtitle}</span>}
          <span className="mt-1 inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-[8.5px] font-bold uppercase tracking-[0.18em]" style={{ background: th.fg, color: th.bg }}>
            {b.ctaLabel || "Shop now"} <ArrowRight className="h-2.5 w-2.5" />
          </span>
        </div>
        <div className="relative">{visual ? <img src={visual} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: b.focus || "50% 25%" }} /> : null}</div>
      </div>
    );
  }
  const framed = b.layout === "framed";
  return (
    <div className={cn("relative aspect-[16/9] overflow-hidden rounded-xl", framed ? "bg-[#f1e8d6]" : "bg-[#500f24]")}>
      {visual &&
        (framed ? (
          <div className="absolute bottom-[6%] right-[7%] top-[8%] w-[34%] overflow-hidden rounded-t-full border-[3px] border-[#c5a059] bg-white shadow-xl">
            <img src={visual} alt="" className="h-full w-full object-cover" style={{ objectPosition: b.focus || "50% 22%" }} />
          </div>
        ) : (
          <>
            <img src={visual} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: b.focus || "50% 22%" }} />
            <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/20 to-transparent" />
          </>
        ))}
      <div className={cn("relative flex h-full max-w-[60%] flex-col justify-center gap-1 p-[5%]", framed ? "text-[#500f24]" : "text-[#f8f2e6]")}>
        {b.eyebrow && <span className="text-[7.5px] font-semibold uppercase tracking-[0.28em] text-[#c5a059]">{b.eyebrow}</span>}
        <span className="font-display text-[24px] leading-[0.95]">
          {lines[0]}
          {lines[1] && <em className="block italic text-[#c5a059]">{lines[1]}</em>}
        </span>
        {b.subtitle && <span className="line-clamp-2 text-[9px] opacity-85">{b.subtitle}</span>}
        {b.ctaLabel && (
          <span className={cn("mt-1 inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-[8px] font-bold uppercase tracking-[0.2em]", framed ? "bg-[#500f24] text-[#f8f2e6]" : "bg-[#f8f2e6] text-[#500f24]")}>
            {b.ctaLabel} <ArrowRight className="h-2.5 w-2.5" />
          </span>
        )}
        {b.badge && <span className="mt-1 text-[8px] font-semibold uppercase tracking-[0.2em] opacity-75">{b.badge}</span>}
      </div>
      {!visual && <div className="absolute bottom-3 right-3 rounded-md border border-dashed border-white/40 px-2 py-1 text-[9px] text-white/70">Upload an image or pick a saree</div>}
    </div>
  );
}

function ThemePicker({ value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Band colour">
      {Object.entries(PROMO_THEME).map(([k, t]) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={value === k}
          onClick={() => onChange(k)}
          className={cn("flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-2.5 text-[11.5px] font-medium transition-colors", value === k ? "border-gold bg-gold-3 text-bone" : "border-line-2 bg-ink text-bone-2 hover:border-bone/30")}
        >
          <span className="h-5 w-5 rounded-full ring-1 ring-black/10" style={{ background: t.bg }} />
          {THEME_LABEL[k]}
        </button>
      ))}
    </div>
  );
}

function ProductPicker({ product, onChange }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const r = await api(`/api/admin/banners/products-search?q=${encodeURIComponent(q.trim())}`, { signal: ctrl.signal });
        setResults(r.products || []);
      } catch (e) {
        if (e.name !== "AbortError") toast.error(e.message);
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => boxRef.current && !boxRef.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  if (product) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-line-2 bg-ink p-2">
        <div className="h-14 w-10 flex-none overflow-hidden rounded-lg border border-line bg-ink-2">{product.image ? <img src={product.image} alt="" className="h-full w-full object-cover" /> : null}</div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-medium">{product.name}</div>
          <div className="flex items-center gap-1.5 text-[12px]">
            <span className="a-num font-semibold">{formatINR(product.price)}</span>
            {product.mrp > product.price && <span className="a-num text-mute line-through">{formatINR(product.mrp)}</span>}
            {product.off > 0 && <span className="font-semibold text-lume">{product.off}% off</span>}
            {product.status && product.status !== "ACTIVE" && (
              <Pill tone="ember" dot={false}>
                {product.status.toLowerCase()}
              </Pill>
            )}
          </div>
        </div>
        <button type="button" className="a-btn a-btn-ghost a-btn-sm a-btn-icon" onClick={() => onChange(null)} aria-label="Remove featured saree">
          <X />
        </button>
      </div>
    );
  }

  return (
    <div ref={boxRef} className="relative">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
      <input
        className="a-input !pl-8"
        value={q}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        placeholder="Search a saree to feature (name, SKU, colour)…"
      />
      {loading && <Spinner className="absolute right-2.5 top-1/2 -translate-y-1/2 text-mute" />}
      {open && (
        <ul className="absolute inset-x-0 top-[calc(100%+4px)] z-30 max-h-[280px] divide-y divide-line overflow-y-auto rounded-xl border border-line-2 bg-ink shadow-[0_16px_40px_-16px_rgba(17,24,39,.35)]">
          {results.length === 0 && !loading && <li className="px-3 py-3 text-[12px] text-mute">No sarees found</li>}
          {results.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className="flex w-full items-center gap-2.5 px-2.5 py-2 text-left hover:bg-ink-2"
                onClick={() => {
                  onChange(p);
                  setOpen(false);
                  setQ("");
                }}
              >
                <div className="h-10 w-8 flex-none overflow-hidden rounded-md border border-line bg-ink-2">{p.image && <img src={p.image} alt="" className="h-full w-full object-cover" />}</div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12.5px]">{p.name}</div>
                  <div className="truncate font-mono text-[10.5px] text-mute">{[p.color, p.sku].filter(Boolean).join(" · ")}</div>
                </div>
                <div className="a-num text-[12px] font-semibold">{formatINR(p.price)}</div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function BannerEditor({ banner, defaultPlacement, open, isDesktop, canDelete, onClose, onSaved, onDeleted }) {
  const initial = useMemo(() => toForm(banner, defaultPlacement), [banner, defaultPlacement]);
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [offer, setOffer] = useState("");
  const set = (p) => setF((s) => ({ ...s, ...p }));
  const dirty = FIELDS.some((k) => String(f[k] ?? "") !== String(initial[k] ?? ""));
  const isHero = f.placement === "home_hero";

  const save = async () => {
    if (!f.title.trim()) return toast.error("Title is required");
    if (f.ctaHref && !/^(\/|https?:\/\/)/.test(f.ctaHref.trim())) return toast.error("Button link must start with / or https://");
    if (f.startsAt && f.endsAt && new Date(f.endsAt) <= new Date(f.startsAt)) return toast.error("End time must be after the start time");
    setBusy(true);
    try {
      const { product: _p, ...rest } = f;
      const body = {
        ...rest,
        ctaHref: f.ctaHref || (f.product?.slug && f.ctaLabel ? `/product/${f.product.slug}` : ""),
        productId: f.productId || null,
        startsAt: fromLocalInput(f.startsAt),
        endsAt: fromLocalInput(f.endsAt),
        sortOrder: f.sortOrder === "" ? undefined : Number(f.sortOrder),
      };
      const r = banner ? await api(`/api/admin/banners/${banner.id}`, { method: "PUT", body }) : await api("/api/admin/banners", { method: "POST", body });
      toast.success(banner ? "Saved — live on the storefront" : "Created");
      onSaved(r.banner);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const writeCopy = async () => {
    setAiBusy(true);
    try {
      const r = await api("/api/admin/ai/banner-copy", {
        method: "POST",
        body: { productId: f.productId || null, discount: offer || null, placement: f.placement, current: { title: f.title, subtitle: f.subtitle, badge: f.badge } },
      });
      set({ title: r.title || f.title, subtitle: r.subtitle || f.subtitle, badge: r.badge || f.badge, ctaLabel: r.ctaLabel || f.ctaLabel, ...(r.eyebrow ? { eyebrow: r.eyebrow } : {}) });
      toast.success("Fresh copy written — review and save");
    } catch (e) {
      toast.error(e.message);
    } finally {
      setAiBusy(false);
    }
  };

  const footer = (
    <>
      {banner && canDelete && (
        <ConfirmButton
          className="a-btn a-btn-ghost a-btn-sm mr-auto"
          title="Delete banner?"
          message={`“${banner.title.replace(/\n/g, " ")}” will be removed.`}
          confirmLabel="Delete"
          onConfirm={async () => {
            await api(`/api/admin/banners/${banner.id}`, { method: "DELETE" });
            toast.success("Banner deleted");
            onDeleted(banner.id);
          }}
        >
          <Trash2 /> Delete
        </ConfirmButton>
      )}
      {dirty && <Pill tone="gold">Unsaved</Pill>}
      <button className="a-btn a-btn-gold" onClick={save} disabled={busy || (!dirty && !!banner)}>
        {busy && <Spinner />} {banner ? "Save" : "Create"}
      </button>
    </>
  );

  return (
    <SplitEditor open={open} isDesktop={isDesktop} onClose={onClose} title={banner ? "Edit banner" : isHero ? "New hero slide" : "New promo band"} subtitle={PLACEMENTS[f.placement]?.hint} footer={footer} emptyText="Select a slide to edit">
      <form
        method="post"
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div>
          <span className="a-label">Live preview</span>
          <BannerPreview b={f} />
        </div>

        <Field label="Placement">
          <select className="a-input" value={f.placement} onChange={(e) => set({ placement: e.target.value })}>
            {Object.entries(PLACEMENTS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </Field>

        {isHero ? (
          <div>
            <span className="a-label">Layout</span>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(LAYOUTS).map(([k, v]) => (
                <button key={k} type="button" onClick={() => set({ layout: k })} className={cn("rounded-xl border p-2.5 text-left", f.layout === k ? "border-gold bg-gold-3" : "border-line-2 hover:border-bone/30")}>
                  <div className="text-[12.5px] font-semibold">{v.label}</div>
                  <div className="text-[11px] text-mute">{v.hint}</div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div>
            <span className="a-label">Colour</span>
            <ThemePicker value={f.theme} onChange={(theme) => set({ theme })} />
          </div>
        )}

        <div>
          <span className="a-label">Image</span>
          <ImagePicker value={f.image} onChange={(url) => set({ image: url || "" })} folder="banners" aspect="aspect-[16/9]" label="Upload image (min 1800px wide)" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Image focus" hint='Part that stays in view, e.g. "50% 20%"'>
            <input className="a-input font-mono text-[12px]" value={f.focus} onChange={(e) => set({ focus: e.target.value })} placeholder="50% 22%" />
          </Field>
          <Field label="Alt text" hint="Describes the photo for screen readers & Google">
            <input className="a-input" value={f.alt} maxLength={200} onChange={(e) => set({ alt: e.target.value })} />
          </Field>
        </div>

        <div>
          <span className="a-label">Featured saree (optional)</span>
          <ProductPicker product={f.product} onChange={(p) => set({ product: p, productId: p?.id || "" })} />
          <p className="a-hint">Used when no image is uploaded, links the button to the saree, and feeds the AI copywriter.</p>
        </div>

        <div className="rounded-xl border border-gold/25 bg-gold-3/60 p-3">
          <div className="flex flex-wrap items-end gap-2">
            <Field label="Offer / brief for AI (optional)" className="min-w-[160px] flex-1">
              <input className="a-input" value={offer} maxLength={80} onChange={(e) => setOffer(e.target.value)} placeholder={f.product?.off ? `${f.product.off}% off` : "e.g. Wedding season edit, Diwali 15% off"} />
            </Field>
            <button type="button" className="a-btn a-btn-ai" onClick={writeCopy} disabled={aiBusy}>
              {aiBusy ? <Spinner /> : <Sparkles />} Write copy
            </button>
          </div>
        </div>

        <Field label="Eyebrow" hint="Small caps line above the title" counter={f.eyebrow.length} max={80}>
          <input className="a-input" value={f.eyebrow} maxLength={80} onChange={(e) => set({ eyebrow: e.target.value })} placeholder="The bridal edit · 2026" />
        </Field>
        <Field label="Title" hint={isHero ? "Two lines: press Enter between them — the second line is set in gold italics." : undefined} counter={f.title.length} max={140}>
          <textarea className="a-input min-h-[60px] py-2 font-display text-[16px]" rows={2} value={f.title} maxLength={140} onChange={(e) => set({ title: e.target.value })} placeholder={"Woven for\nthe wedding"} />
        </Field>
        <Field label="Copy" counter={f.subtitle.length} max={300}>
          <textarea className="a-input min-h-[60px] py-2" rows={2} value={f.subtitle} maxLength={300} onChange={(e) => set({ subtitle: e.target.value })} />
        </Field>
        <Field label={isHero ? "Small print" : "Offer callout"} hint={isHero ? "Shown under the button, e.g. “Silk Mark certified”" : "Large text, e.g. “Up to 30% off”"} counter={f.badge.length} max={60}>
          <input className="a-input" value={f.badge} maxLength={60} onChange={(e) => set({ badge: e.target.value })} />
        </Field>
        <div className="grid grid-cols-[minmax(0,140px)_minmax(0,1fr)] gap-3">
          <Field label="Button label" hint="Empty = no button">
            <input className="a-input" value={f.ctaLabel} maxLength={40} onChange={(e) => set({ ctaLabel: e.target.value })} placeholder="Shop the edit" />
          </Field>
          <Field label="Button link" hint={f.product && !f.ctaHref ? "Empty → the featured saree" : undefined}>
            <input className="a-input font-mono text-[12px]" value={f.ctaHref} onChange={(e) => set({ ctaHref: e.target.value })} placeholder={f.product?.slug ? `/product/${f.product.slug}` : "/collections/bridal"} />
          </Field>
        </div>

        <div>
          <span className="a-label flex items-center gap-1.5">
            <CalendarClock className="h-3.5 w-3.5" /> Schedule
          </span>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Starts" hint="Empty = immediately">
              <input type="datetime-local" className="a-input text-[12.5px]" value={f.startsAt} onChange={(e) => set({ startsAt: e.target.value })} />
            </Field>
            <Field label="Ends" hint="Empty = no end">
              <input type="datetime-local" className="a-input text-[12.5px]" value={f.endsAt} min={f.startsAt || undefined} onChange={(e) => set({ endsAt: e.target.value })} />
            </Field>
          </div>
          <p className="a-hint">Scheduled slides switch on and off within the hour.</p>
        </div>

        <Toggle checked={f.isActive} onChange={(v) => set({ isActive: v })} label="Active" hint="Inactive banners are kept but not shown." />
        <button type="submit" className="hidden" />
      </form>
    </SplitEditor>
  );
}

const toLines = (s) =>
  String(s || "")
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);

function HomepageCopy({ home, isAdmin }) {
  const router = useRouter();
  const [saved, setSaved] = useState(home);
  const [f, setF] = useState(home);
  const [busy, setBusy] = useState(false);
  const dirty = ["announcements", "marquee"].some((k) => (f[k] || "") !== (saved[k] || ""));
  const set = (p) => setF((s) => ({ ...s, ...p }));
  const ann = toLines(f.announcements);

  const save = async () => {
    setBusy(true);
    try {
      const r = await api("/api/admin/settings", { method: "PUT", body: { key: "home", value: { announcements: f.announcements, marquee: f.marquee } } });
      setSaved(r.value);
      setF(r.value);
      toast.success("Saved — live on the storefront");
      router.refresh();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      className="mt-6"
      title="Announcement bar & weave marquee"
      icon={Type}
      actions={
        <Link href="/admin/ai-studio?tab=copywriter" className="a-btn a-btn-ai a-btn-sm">
          <Sparkles /> Write with AI <ArrowRight />
        </Link>
      }
    >
      <div className="grid gap-5 lg:grid-cols-2">
        <fieldset disabled={!isAdmin} className="grid content-start gap-4">
          <Field label="Announcement messages" hint="One per line — they rotate in the bar above the header. Empty hides the bar.">
            <textarea className="a-input min-h-[110px] py-2" rows={4} value={f.announcements || ""} onChange={(e) => set({ announcements: e.target.value })} />
          </Field>
          <Field label="Weave marquee words" hint="One per line — the scrolling band of weave names on the homepage.">
            <textarea className="a-input min-h-[110px] py-2" rows={4} value={f.marquee || ""} onChange={(e) => set({ marquee: e.target.value })} />
          </Field>
          <div className="flex items-center justify-end gap-2">
            {!isAdmin && <span className="mr-auto text-[11.5px] text-mute">Only an ADMIN can change this.</span>}
            {dirty && <Pill tone="gold">Unsaved</Pill>}
            {dirty && (
              <button type="button" className="a-btn a-btn-ghost" onClick={() => setF(saved)}>
                Reset
              </button>
            )}
            <button type="button" className="a-btn a-btn-gold" onClick={save} disabled={busy || !dirty}>
              {busy && <Spinner />} Save
            </button>
          </div>
        </fieldset>
        <div>
          <span className="a-label">Preview</span>
          <div className="overflow-hidden rounded-xl border border-line">
            {ann[0] && (
              <div className="flex items-center justify-center gap-2 bg-[#500f24] px-3 py-1.5 text-center text-[10.5px] tracking-wide text-[#f8f2e6]">
                <Megaphone className="h-3 w-3 flex-none" /> <span className="truncate">{ann[0]}</span>
                {ann.length > 1 && <span className="opacity-60">+{ann.length - 1}</span>}
              </div>
            )}
            <div className="overflow-hidden whitespace-nowrap bg-[#f8f2e6] px-3 py-4 font-display text-[18px] italic text-[#500f24]">{toLines(f.marquee).join("  ✦  ") || "Marquee words"}</div>
          </div>
        </div>
      </div>
    </Card>
  );
}
