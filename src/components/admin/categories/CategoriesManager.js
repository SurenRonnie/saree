"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, ExternalLink, Eye, EyeOff, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { api } from "@/components/admin/fetcher";
import { ConfirmButton, Empty, Field, ImagePicker, Modal, PageHeader, Pill, Tabs, Toggle } from "@/components/admin/ui";
import { SeoPreview } from "@/components/admin/shared";
import { GROUP_META } from "@/lib/saree-attrs";
import { cn, slugify } from "@/lib/utils";

const TABS = [...GROUP_META.map((g) => ({ value: g.key, label: g.plural })), { value: "price", label: "Price bands" }];

const blank = (group, section = "") => ({
  group,
  section,
  name: "",
  slug: "",
  native: "",
  blurb: "",
  image: "",
  focus: "",
  hex: "",
  swatch: "",
  tone: [],
  featured: false,
  isActive: true,
  seoTitle: "",
  seoDesc: "",
});

function Swatch({ c }) {
  if (c.image) return <span className="h-10 w-10 shrink-0 rounded-lg bg-cover bg-center ring-1 ring-line" style={{ backgroundImage: `url(${c.image})`, backgroundPosition: c.focus || "50% 30%" }} />;
  const bg = c.swatch || (c.tone?.length === 2 ? `linear-gradient(135deg, ${c.tone[0]}, ${c.tone[1]})` : c.hex);
  return <span className="h-10 w-10 shrink-0 rounded-lg ring-1 ring-line" style={{ background: bg || "var(--color-ink-3)" }} />;
}

export default function CategoriesManager({ categories: initial, priceBands, canDelete }) {
  const router = useRouter();
  const [tab, setTab] = useState("type");
  const [items, setItems] = useState(initial);
  const [editing, setEditing] = useState(null); // form object (with id when editing)
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");

  const counts = useMemo(() => Object.fromEntries(GROUP_META.map((g) => [g.key, items.filter((c) => c.group === g.key).length])), [items]);
  const groupItems = useMemo(() => items.filter((c) => c.group === tab).sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)), [items, tab]);
  const sections = useMemo(() => {
    const out = [];
    for (const c of groupItems) {
      if (q && !`${c.name} ${c.slug} ${c.native || ""}`.toLowerCase().includes(q.toLowerCase())) continue;
      let s = out.find((x) => x.title === c.section);
      if (!s) out.push((s = { title: c.section, rows: [] }));
      s.rows.push(c);
    }
    return out;
  }, [groupItems, q]);
  const allSections = useMemo(() => [...new Set(groupItems.map((c) => c.section))], [groupItems]);

  const patch = async (c, body, msg) => {
    try {
      const { category } = await api(`/api/admin/categories/${c.id}`, { method: "PATCH", body });
      setItems((xs) => xs.map((x) => (x.id === c.id ? { ...x, ...category } : x)));
      if (msg) toast.success(msg);
    } catch (e) {
      toast.error(e.message);
    }
  };

  /** Move within its section; persists the whole group order. */
  const move = async (c, dir) => {
    const list = groupItems.filter((x) => x.section === c.section);
    const i = list.findIndex((x) => x.id === c.id);
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    const reordered = [...list];
    [reordered[i], reordered[j]] = [reordered[j], reordered[i]];
    const order = [];
    for (const s of allSections) order.push(...(s === c.section ? reordered : groupItems.filter((x) => x.section === s)));
    setItems((xs) => xs.map((x) => (x.group === tab ? { ...x, sortOrder: order.findIndex((o) => o.id === x.id) } : x)));
    try {
      await api("/api/admin/categories/reorder", { method: "POST", body: { ids: order.map((o) => o.id) } });
    } catch (e) {
      toast.error(e.message);
    }
  };

  const save = async () => {
    const f = editing;
    if (!f.name.trim()) return toast.error("Name is required");
    if (!f.section.trim()) return toast.error("Section is required");
    setBusy(true);
    const body = { ...f, slug: f.slug || slugify(f.name), tone: f.tone.filter(Boolean) };
    delete body.id;
    delete body.productCount;
    try {
      if (f.id) {
        const { category, renamed } = await api(`/api/admin/categories/${f.id}`, { method: "PATCH", body });
        setItems((xs) => xs.map((x) => (x.id === f.id ? { ...x, ...category } : x)));
        toast.success(renamed ? "Saved — products and links moved to the new URL" : "Category saved");
      } else {
        const { category } = await api("/api/admin/categories", { method: "POST", body });
        setItems((xs) => [...xs, { ...category, productCount: 0 }]);
        toast.success("Category created");
      }
      setEditing(null);
      router.refresh();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (c) => {
    try {
      const r = await api(`/api/admin/categories/${c.id}`, { method: "DELETE" });
      setItems((xs) => xs.filter((x) => x.id !== c.id));
      toast.success(r.detached ? `Deleted — removed from ${r.detached} product${r.detached === 1 ? "" : "s"}` : "Category deleted");
    } catch (e) {
      toast.error(e.message);
    }
  };

  const meta = GROUP_META.find((g) => g.key === tab);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Catalogue"
        title="Categories"
        description="Everything in the storefront mega-menu, filters and collection pages. Changes go live immediately."
        actions={
          tab !== "price" && (
            <button className="a-btn a-btn-gold" onClick={() => setEditing(blank(tab, allSections[0] || ""))}>
              <Plus /> New {meta?.label.toLowerCase()}
            </button>
          )
        }
      />
      <Tabs tabs={TABS.map((t) => ({ ...t, count: t.value === "price" ? priceBands.length : counts[t.value] }))} value={tab} onChange={setTab} className="overflow-x-auto" />

      {tab === "price" ? (
        <PriceBands initial={priceBands} canEdit={canDelete} />
      ) : (
        <>
          <input className="a-input max-w-sm" placeholder={`Search ${meta.plural.toLowerCase()}…`} value={q} onChange={(e) => setQ(e.target.value)} />
          {sections.length === 0 ? (
            <Empty title={`No ${meta.plural.toLowerCase()} yet`} action={<button className="a-btn a-btn-gold" onClick={() => setEditing(blank(tab))}><Plus /> Add one</button>} />
          ) : (
            sections.map((s) => (
              <div key={s.title} className="a-card">
                <div className="a-card-h">
                  <div className="a-card-t">{s.title}</div>
                  <button className="a-btn a-btn-sm a-btn-ghost" onClick={() => setEditing(blank(tab, s.title))}>
                    <Plus /> Add here
                  </button>
                </div>
                <ul className="divide-y divide-line">
                  {s.rows.map((c, i) => (
                    <li key={c.id} className={cn("flex items-center gap-3 px-4 py-2.5", !c.isActive && "opacity-55")}>
                      <Swatch c={c} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">
                          {c.name} {c.native && <span className="text-mute">· {c.native}</span>}
                        </p>
                        <p className="truncate font-mono text-[11px] text-mute">/collections/{c.slug}</p>
                      </div>
                      <span className="hidden text-xs text-mute sm:inline">{c.productCount} {c.productCount === 1 ? "product" : "products"}</span>
                      {c.featured && <Pill tone="gold">Featured</Pill>}
                      {!c.isActive && <Pill tone="mute">Hidden</Pill>}
                      <div className="flex items-center gap-0.5">
                        <button className="a-btn a-btn-ghost a-btn-sm a-btn-icon" disabled={i === 0} onClick={() => move(c, -1)} aria-label="Move up"><ArrowUp /></button>
                        <button className="a-btn a-btn-ghost a-btn-sm a-btn-icon" disabled={i === s.rows.length - 1} onClick={() => move(c, 1)} aria-label="Move down"><ArrowDown /></button>
                        <button className="a-btn a-btn-ghost a-btn-sm a-btn-icon" title={c.featured ? "Remove from home page" : "Feature on home page"} onClick={() => patch(c, { featured: !c.featured }, c.featured ? "Unfeatured" : "Featured on home page")}>
                          <Star className={c.featured ? "fill-current text-gold" : ""} />
                        </button>
                        <button className="a-btn a-btn-ghost a-btn-sm a-btn-icon" title={c.isActive ? "Hide from storefront" : "Show on storefront"} onClick={() => patch(c, { isActive: !c.isActive }, c.isActive ? "Hidden from storefront" : "Visible on storefront")}>
                          {c.isActive ? <Eye /> : <EyeOff />}
                        </button>
                        <a className="a-btn a-btn-ghost a-btn-sm a-btn-icon" href={`/collections/${c.slug}`} target="_blank" rel="noreferrer" aria-label="View"><ExternalLink /></a>
                        <button className="a-btn a-btn-ghost a-btn-sm a-btn-icon" onClick={() => setEditing({ ...blank(tab), ...Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v ?? ""])), tone: c.tone || [] })} aria-label="Edit"><Pencil /></button>
                        {canDelete && (
                          <ConfirmButton className="a-btn a-btn-ghost a-btn-sm a-btn-icon" ariaLabel="Delete" title={`Delete ${c.name}?`} message={c.productCount ? `It will be removed from ${c.productCount} product(s). Products themselves are kept.` : "This can't be undone."} confirmLabel="Delete" onConfirm={() => remove(c)}>
                            <Trash2 />
                          </ConfirmButton>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </>
      )}

      <Modal
        open={!!editing}
        onClose={() => !busy && setEditing(null)}
        title={editing?.id ? `Edit ${editing.name}` : `New ${meta?.label.toLowerCase() || "category"}`}
        width={680}
        footer={
          <>
            <button className="a-btn" onClick={() => setEditing(null)} disabled={busy}>Cancel</button>
            <button className="a-btn a-btn-gold" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save"}</button>
          </>
        }
      >
        {editing && <Editor f={editing} set={(p) => setEditing((e) => ({ ...e, ...p }))} sections={allSections} />}
      </Modal>
    </div>
  );
}

function Editor({ f, set, sections }) {
  const isColour = f.group === "colour";
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Name">
        <input className="a-input" value={f.name} onChange={(e) => set({ name: e.target.value })} autoFocus />
      </Field>
      <Field label="URL slug" hint={f.id ? "Renaming moves every product and banner link automatically" : "Leave blank to generate from the name"}>
        <input className="a-input font-mono" value={f.slug} placeholder={slugify(f.name)} onChange={(e) => set({ slug: e.target.value })} />
      </Field>
      <Field label="Section" hint="Heading it sits under in the menu">
        <input className="a-input" list="cat-sections" value={f.section} onChange={(e) => set({ section: e.target.value })} />
        <datalist id="cat-sections">{sections.map((s) => <option key={s} value={s} />)}</datalist>
      </Field>
      <Field label="Native name" hint="Optional, e.g. காஞ்சிபுரம்">
        <input className="a-input" value={f.native} onChange={(e) => set({ native: e.target.value })} />
      </Field>
      <Field label="Short description" className="sm:col-span-2" counter max={600}>
        <textarea className="a-input min-h-20" value={f.blurb} maxLength={600} onChange={(e) => set({ blurb: e.target.value })} />
      </Field>
      {isColour ? (
        <>
          <Field label="Colour">
            <div className="flex gap-2">
              <input type="color" className="h-9 w-12 cursor-pointer rounded border border-line bg-transparent" value={f.hex || "#7a1d3a"} onChange={(e) => set({ hex: e.target.value })} />
              <input className="a-input font-mono" value={f.hex} placeholder="#rrggbb" onChange={(e) => set({ hex: e.target.value })} />
            </div>
          </Field>
          <Field label="Swatch CSS (optional)" hint="e.g. a gradient for multicolour">
            <input className="a-input font-mono text-xs" value={f.swatch} onChange={(e) => set({ swatch: e.target.value })} />
          </Field>
        </>
      ) : (
        <Field label="Tile tones" hint="Two colours for the tile gradient when there is no image" className="sm:col-span-2">
          <div className="flex items-center gap-2">
            {[0, 1].map((i) => (
              <input key={i} type="color" className="h-9 w-12 cursor-pointer rounded border border-line bg-transparent" value={f.tone[i] || (i ? "#c5a059" : "#500f24")} onChange={(e) => { const t = [...(f.tone.length === 2 ? f.tone : ["#500f24", "#c5a059"])]; t[i] = e.target.value; set({ tone: t }); }} />
            ))}
            {f.tone.length > 0 && <button type="button" className="a-btn a-btn-sm a-btn-ghost" onClick={() => set({ tone: [] })}>Clear</button>}
          </div>
        </Field>
      )}
      <div className="sm:col-span-2">
        <ImagePicker value={f.image} onChange={(image) => set({ image: image || "" })} folder="categories" aspect="aspect-[4/3]" label="Category image" />
      </div>
      <Field label="Image focus" hint='CSS object-position, e.g. "50% 30%"'>
        <input className="a-input font-mono" value={f.focus} placeholder="50% 30%" onChange={(e) => set({ focus: e.target.value })} />
      </Field>
      <div className="flex flex-col justify-end gap-3">
        <Toggle checked={f.isActive} onChange={(v) => set({ isActive: v })} label="Visible on storefront" />
        <Toggle checked={f.featured} onChange={(v) => set({ featured: v })} label="Feature on home page" />
      </div>
      <Field label="SEO title" counter max={70}>
        <input className="a-input" value={f.seoTitle} maxLength={70} onChange={(e) => set({ seoTitle: e.target.value })} />
      </Field>
      <Field label="SEO description" counter max={170}>
        <input className="a-input" value={f.seoDesc} maxLength={170} onChange={(e) => set({ seoDesc: e.target.value })} />
      </Field>
      <div className="sm:col-span-2">
        <SeoPreview title={f.seoTitle || `${f.name} Sarees`} desc={f.seoDesc || f.blurb} path={`/collections/${f.slug || slugify(f.name)}`} />
      </div>
    </div>
  );
}

function PriceBands({ initial, canEdit }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial.map(({ count, ...b }) => ({ ...b, count })));
  const [busy, setBusy] = useState(false);
  const set = (i, p) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const save = async () => {
    setBusy(true);
    try {
      const { priceBands } = await api("/api/admin/price-bands", {
        method: "PUT",
        body: { priceBands: rows.map(({ count, ...r }) => ({ ...r, max: r.max === "" || r.max == null ? null : Number(r.max), min: Number(r.min) || 0 })) },
      });
      setRows(priceBands.map((b) => ({ ...b, count: rows.find((r) => r.slug === b.slug)?.count })));
      toast.success("Price bands saved");
      router.refresh();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="a-card">
      <div className="a-card-h">
        <div className="a-card-t">Shop by price</div>
        {canEdit && (
          <div className="flex gap-2">
            <button className="a-btn a-btn-sm" onClick={() => setRows((r) => [...r, { slug: "", label: "", short: "", min: 0, max: null, tone: ["#500f24", "#c5a059"] }])}><Plus /> Band</button>
            <button className="a-btn a-btn-sm a-btn-gold" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save bands"}</button>
          </div>
        )}
      </div>
      <div className="a-table-wrap">
        <table className="a-table">
          <thead>
            <tr><th>Label</th><th>Short</th><th>Min ₹</th><th>Max ₹</th><th>Tones</th><th>URL</th><th>Products</th><th /></tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td><input className="a-input a-input-sm" value={r.label} disabled={!canEdit} onChange={(e) => set(i, { label: e.target.value })} /></td>
                <td><input className="a-input a-input-sm w-24" value={r.short || ""} disabled={!canEdit} onChange={(e) => set(i, { short: e.target.value })} /></td>
                <td><input className="a-input a-input-sm w-24" type="number" min={0} value={r.min} disabled={!canEdit} onChange={(e) => set(i, { min: e.target.value })} /></td>
                <td><input className="a-input a-input-sm w-24" type="number" min={1} placeholder="No limit" value={r.max ?? ""} disabled={!canEdit} onChange={(e) => set(i, { max: e.target.value === "" ? null : e.target.value })} /></td>
                <td>
                  <div className="flex gap-1">
                    {[0, 1].map((k) => (
                      <input key={k} type="color" disabled={!canEdit} className="h-7 w-8 cursor-pointer rounded border border-line bg-transparent" value={r.tone?.[k] || "#500f24"} onChange={(e) => { const t = [...(r.tone || ["#500f24", "#c5a059"])]; t[k] = e.target.value; set(i, { tone: t }); }} />
                    ))}
                  </div>
                </td>
                <td><input className="a-input a-input-sm w-36 font-mono text-xs" value={r.slug || ""} disabled={!canEdit} placeholder="auto" onChange={(e) => set(i, { slug: e.target.value })} /></td>
                <td className="a-num text-mute">{r.count ?? "—"}</td>
                <td>{canEdit && <button className="a-btn a-btn-ghost a-btn-sm a-btn-icon" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))} aria-label="Remove band"><Trash2 /></button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="a-hint px-4 pb-4">Bands are sorted by minimum price on save. Each one gets its own page at /collections/&lt;url&gt; and shows in the price filter.</p>
    </div>
  );
}
