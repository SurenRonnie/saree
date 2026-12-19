import Image from "next/image";
import Link from "next/link";
import { getCatalog } from "@/lib/store-data";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "All Saree Categories — Shop by Type, Fabric, Occasion, Colour & Price",
  description: "Browse every saree category in Surat: Kanjivaram, Banarasi, Paithani, Patola, georgette, organza, tissue, bridal, festive, party wear, every colour and every budget.",
  path: "/categories",
});

function Tile({ slug, label, kind, cat }) {
  const { getCategory, categoryCount } = cat;
  const c = getCategory(slug);
  const n = categoryCount(slug);
  return (
    <Link href={`/collections/${slug}`} className={`group flex items-center gap-3 rounded-2xl p-2 pr-4 ring-1 transition ${n ? "bg-white ring-line hover:-translate-y-0.5 hover:ring-gold hover:shadow-[0_18px_40px_-28px_rgba(80,15,36,.6)]" : "bg-transparent ring-line/60"}`}>
      <span className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-ivory ${n ? "" : "opacity-50 grayscale"}`}>
        {kind === "colour" ? (
          <span className="absolute inset-0 rounded-xl" style={{ background: c.swatch || `radial-gradient(circle at 32% 28%, #ffffff55, transparent 45%), ${c.hex}` }} />
        ) : (
          <Image src={c.image} alt="" fill sizes="56px" className={`transition-transform duration-700 group-hover:scale-110 ${c.imageKind === "hanger" ? "object-contain p-1" : "object-cover"}`} style={{ objectPosition: c.focus }} />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-[14px] ${n ? "text-ink group-hover:text-maroon" : "text-ink/45"}`}>{label}</span>
        <span className="text-[11px] text-ink-60">{n ? `${n} saree${n === 1 ? "" : "s"}` : "Coming soon"}</span>
      </span>
      <span className="text-gold-600 opacity-0 transition group-hover:translate-x-1 group-hover:opacity-100">→</span>
    </Link>
  );
}

export default async function CategoriesPage() {
  const cat = await getCatalog();
  const { GROUPS, PRICE_BANDS, PRODUCTS, categoryCount, SITE } = cat;
  return (
    <div className="pt-[var(--header-h)]">
      <section className="mx-auto max-w-[1500px] px-5 pb-6 pt-10 sm:px-10">
        <nav className="text-[11px] uppercase tracking-[0.2em] text-ink-60">
          <Link href="/" className="hover:text-maroon">
            Home
          </Link>
          <span className="mx-2 text-gold">/</span>
          <span className="text-maroon">All categories</span>
        </nav>
        <p className="eyebrow mt-8">{PRODUCTS.length} sarees · one house in Surat · {SITE.name}</p>
        <h1 className="mt-2 font-display text-5xl leading-[0.95] text-maroon sm:text-7xl">Find your saree</h1>
        <p className="mt-4 max-w-2xl text-ink-60">Every saree belongs to many categories — pick the way you like to shop: by weave, fabric, the occasion, a colour you love, or your budget.</p>
        <div className="mt-7 flex flex-wrap gap-2">
          {[...GROUPS.map((g) => [g.key, g.label]), ["price", "Price"]].map(([k, l]) => (
            <a key={k} href={`#${k}`} className="rounded-full bg-white px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-maroon ring-1 ring-line hover:ring-gold">
              {l}
            </a>
          ))}
        </div>
      </section>

      {GROUPS.map((g) => (
        <section key={g.key} id={g.key} className="mx-auto max-w-[1500px] scroll-mt-[calc(var(--header-h)+16px)] px-5 py-10 sm:px-10">
          <div className="flex items-end justify-between border-t border-line pt-10">
            <h2 className="font-display text-4xl text-maroon sm:text-5xl">Shop by {g.label.toLowerCase()}</h2>
            <p className="hidden text-[11px] uppercase tracking-[0.2em] text-ink-60 sm:block">{g.sections.reduce((n, s) => n + s.values.length, 0)} categories</p>
          </div>
          {g.sections.map((s) => (
            <div key={s.title} className="mt-8">
              {g.sections.length > 1 ? <p className="eyebrow mb-4">{s.title}</p> : null}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
                {s.values.map((v) => (
                  <Tile key={v.slug} slug={v.slug} label={v.label} kind={g.key} cat={cat} />
                ))}
              </div>
            </div>
          ))}
        </section>
      ))}

      <section id="price" className="mx-auto max-w-[1500px] scroll-mt-[calc(var(--header-h)+16px)] px-5 pb-20 pt-10 sm:px-10">
        <div className="border-t border-line pt-10">
          <h2 className="font-display text-4xl text-maroon sm:text-5xl">Shop by price</h2>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-5">
          {PRICE_BANDS.map((b) => (
            <Link key={b.slug} href={`/collections/${b.slug}`} className="group rounded-2xl p-6 text-ivory transition hover:-translate-y-1" style={{ background: `linear-gradient(140deg, ${b.tone[0]}, ${b.tone[1]})` }}>
              <p className="text-[10px] uppercase tracking-[0.24em] text-ivory/70">Sarees</p>
              <p className="mt-1 font-display text-3xl leading-none">{b.label}</p>
              <p className="mt-3 text-xs text-ivory/75">{categoryCount(b.slug)} styles →</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
