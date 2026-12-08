"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { formatDate } from "@/lib/format";

function Stars({ value, size = 13 }) {
  return (
    <span className="relative inline-block leading-none tracking-[2px] text-gold/30" style={{ fontSize: size }} aria-label={`${value} out of 5`}>
      ★★★★★
      <span className="absolute inset-0 overflow-hidden text-gold" style={{ width: `${(value / 5) * 100}%` }}>
        ★★★★★
      </span>
    </span>
  );
}

function StarInput({ value, onChange }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Your rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(n)}
          className={`text-3xl leading-none transition ${(hover || value) >= n ? "text-gold" : "text-gold/25"}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

function ReviewForm({ productId, onDone }) {
  const [f, setF] = useState({ rating: 0, name: "", city: "", phone: "", title: "", body: "", website: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (p) => setF((s) => ({ ...s, ...p }));

  const submit = async (e) => {
    e.preventDefault();
    if (!f.rating) return setError("Please choose a star rating.");
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, productId }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.issues ? Object.values(data.issues)[0]?.[0] : data.error || "Could not send your review.");
      onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-2xl bg-white p-6 ring-1 ring-line sm:grid-cols-2">
      <div className="sm:col-span-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-60">Your rating</p>
        <StarInput value={f.rating} onChange={(rating) => set({ rating })} />
      </div>
      <input className="field" placeholder="Your name" value={f.name} maxLength={60} onChange={(e) => set({ name: e.target.value })} required />
      <input className="field" placeholder="City (optional)" value={f.city} maxLength={60} onChange={(e) => set({ city: e.target.value })} />
      <input className="field sm:col-span-2" placeholder="Headline (optional)" value={f.title} maxLength={100} onChange={(e) => set({ title: e.target.value })} />
      <textarea className="field min-h-28 sm:col-span-2" placeholder="How did the saree feel, drape and look in person?" value={f.body} maxLength={2000} onChange={(e) => set({ body: e.target.value })} required />
      <div className="sm:col-span-2">
        <input className="field w-full" inputMode="numeric" placeholder="Mobile number used to order (optional — earns a Verified buyer tag)" value={f.phone} onChange={(e) => set({ phone: e.target.value.replace(/\D/g, "").slice(0, 10) })} />
        <p className="mt-1 text-[11px] text-ink-60">Never shown publicly.</p>
      </div>
      <input className="hidden" tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => set({ website: e.target.value })} aria-hidden />
      {error ? <p className="text-sm text-maroon sm:col-span-2">{error}</p> : null}
      <button type="submit" disabled={busy} className="btn-primary sm:col-span-2 sm:justify-self-start">
        {busy ? "Sending…" : "Submit review"}
      </button>
    </form>
  );
}

/** Approved reviews for a saree, the rating breakdown and the "write a review" form. */
export default function ProductReviews({ product }) {
  const [data, setData] = useState(null);
  const [writing, setWriting] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    let live = true;
    fetch(`/api/reviews?productId=${encodeURIComponent(product.id)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => live && setData(d || { reviews: [], counts: {}, total: 0 }))
      .catch(() => live && setData({ reviews: [], counts: {}, total: 0 }));
    return () => {
      live = false;
    };
  }, [product.id]);

  const total = data?.total || 0;
  const avg = total ? [5, 4, 3, 2, 1].reduce((s, r) => s + r * (data.counts[r] || 0), 0) / total : 0;

  return (
    <section id="reviews" className="mx-auto mt-24 max-w-[1400px] scroll-mt-28 px-5 sm:px-10">
      <div className="grid gap-10 rounded-[28px] bg-ivory p-8 sm:p-12 lg:grid-cols-3">
        <div>
          <p className="eyebrow">{total ? `Loved by ${total} ${total === 1 ? "customer" : "customers"}` : "Reviews"}</p>
          {total ? (
            <>
              <p className="mt-3 font-display text-7xl text-maroon">{avg.toFixed(1)}</p>
              <Stars value={avg} />
              <div className="mt-5 space-y-1.5">
                {[5, 4, 3, 2, 1].map((s) => {
                  const pct = Math.round(((data.counts[s] || 0) / total) * 100);
                  return (
                    <div key={s} className="flex items-center gap-3 text-xs text-ink-60">
                      <span className="w-3">{s}</span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white">
                        <div className="h-full rounded-full bg-gold" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-8 text-right">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <p className="mt-3 font-display text-3xl leading-tight text-maroon">{data ? "Be the first to review this saree." : "Loading reviews…"}</p>
          )}
          {!writing && !sent ? (
            <button type="button" onClick={() => setWriting(true)} className="btn-ghost mt-8">
              Write a review
            </button>
          ) : null}
        </div>

        <div className="space-y-4 lg:col-span-2">
          <AnimatePresence initial={false}>
            {sent ? (
              <motion.p key="sent" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl bg-white p-6 text-sm text-ink-60 ring-1 ring-line">
                <span className="font-display text-2xl text-maroon">Thank you.</span>
                <br />
                Your review will appear here once our team has read it.
              </motion.p>
            ) : writing ? (
              <motion.div key="form" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <ReviewForm
                  productId={product.id}
                  onDone={() => {
                    setWriting(false);
                    setSent(true);
                  }}
                />
              </motion.div>
            ) : null}
          </AnimatePresence>
          <div className="grid gap-4 sm:grid-cols-2">
            {(data?.reviews || []).map((r) => (
              <figure key={r.id} className="rounded-2xl bg-white p-6 ring-1 ring-line">
                <Stars value={r.rating} />
                {r.title ? <p className="mt-3 font-semibold text-ink">{r.title}</p> : null}
                <blockquote className="mt-2 font-display text-xl leading-snug text-ink">“{r.body}”</blockquote>
                <figcaption className="mt-4 text-xs text-ink-60">
                  {[r.name, r.city, formatDate(r.createdAt)].filter(Boolean).join(" · ")}
                  {r.verified ? <span className="text-emerald"> · Verified buyer</span> : null}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
