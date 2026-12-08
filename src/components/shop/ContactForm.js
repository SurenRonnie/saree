"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useCatalog } from "@/components/providers/CatalogProvider";

export default function ContactForm() {
  const { SITE } = useCatalog();
  const [f, setF] = useState({ name: "", phone: "", email: "", message: "", website: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const set = (p) => setF((s) => ({ ...s, ...p }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.issues ? Object.values(data.issues)[0]?.[0] : data.error || "Could not send. Please WhatsApp us instead.");
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-[calc(var(--header-h)+48px)] sm:px-10">
      <p className="eyebrow">We&apos;re here to help</p>
      <h1 className="mt-3 font-display text-5xl text-maroon sm:text-7xl">Contact us</h1>
      <div className="mt-12 grid gap-10 md:grid-cols-5">
        <div className="space-y-6 md:col-span-2">
          <div className="rounded-[28px] bg-maroon p-8 text-ivory">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold">Talk to a stylist</p>
            <a href={`https://wa.me/${SITE.whatsapp}`} target="_blank" rel="noreferrer" className="mt-3 block font-display text-3xl hover:text-gold">
              WhatsApp us →
            </a>
            <a href={`tel:${String(SITE.phone || "").replace(/\s/g, "")}`} className="mt-2 block text-ivory/80 hover:text-ivory">
              {SITE.phone}
            </a>
            {SITE.email ? (
              <a href={`mailto:${SITE.email}`} className="mt-1 block text-ivory/80 hover:text-ivory">
                {SITE.email}
              </a>
            ) : null}
          </div>
          <div className="rounded-[28px] bg-ivory p-8">
            <p className="eyebrow">Visit us</p>
            <p className="mt-3 leading-relaxed text-ink-60">{SITE.address}</p>
          </div>
        </div>
        <div className="md:col-span-3">
          <AnimatePresence mode="wait">
            {sent ? (
              <motion.div key="sent" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-[28px] bg-white p-10 ring-1 ring-line">
                <p className="font-display text-4xl text-maroon">Thank you, {f.name.split(" ")[0]}.</p>
                <p className="mt-3 text-ink-60">Your message is with our team. We usually reply within a working day.</p>
              </motion.div>
            ) : (
              <motion.form key="form" onSubmit={submit} exit={{ opacity: 0 }} className="grid gap-4 rounded-[28px] bg-white p-6 ring-1 ring-line sm:grid-cols-2 sm:p-8">
                <input className="field sm:col-span-2" placeholder="Your name" value={f.name} maxLength={80} onChange={(e) => set({ name: e.target.value })} required />
                <input className="field" inputMode="numeric" placeholder="Mobile number" value={f.phone} onChange={(e) => set({ phone: e.target.value.replace(/[^\d+]/g, "").slice(0, 13) })} />
                <input className="field" type="email" placeholder="Email (optional)" value={f.email} maxLength={160} onChange={(e) => set({ email: e.target.value })} />
                <textarea className="field min-h-40 sm:col-span-2" placeholder="How can we help? Share the saree name or order ID if you have one." value={f.message} maxLength={2000} onChange={(e) => set({ message: e.target.value })} required />
                <input className="hidden" tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => set({ website: e.target.value })} aria-hidden />
                {error ? <p className="text-sm text-maroon sm:col-span-2">{error}</p> : null}
                <button type="submit" disabled={busy} className="btn-primary sm:col-span-2 sm:justify-self-start">
                  {busy ? "Sending…" : "Send message"}
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
