"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { formatDate, formatINR } from "@/lib/format";

const STEPS = [
  { status: "PENDING", t: "Order placed", d: "We've received your order" },
  { status: "CONFIRMED", t: "Confirmed", d: "We called and confirmed your order" },
  { status: "PACKED", t: "Quality checked & packed", d: "Silk Mark verified, fall & pico done" },
  { status: "SHIPPED", t: "Dispatched", d: "Insured, tamper-proof box with our courier" },
  { status: "OUT_FOR_DELIVERY", t: "Out for delivery", d: "Keep cash or UPI ready" },
  { status: "DELIVERED", t: "Delivered", d: "Wear it in good health" },
];
const ENDED = { CANCELLED: "This order was cancelled.", RETURN_REQUESTED: "A return has been requested for this order.", RETURNED: "This order was returned." };

function lastOrderRef() {
  try {
    return JSON.parse(localStorage.getItem("varnam.lastOrder") || "null");
  } catch {
    return null;
  }
}

export default function TrackOrder() {
  const [q, setQ] = useState({ id: "", phone: "" });
  const [found, setFound] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const lookup = useCallback(async (id, phone) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/orders/track?orderNumber=${encodeURIComponent(id.trim())}&phone=${encodeURIComponent(phone.trim())}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFound(null);
        setError(data.issues ? Object.values(data.issues)[0]?.[0] : data.error || "We couldn't find that order.");
      } else setFound(data);
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const ref = lastOrderRef();
    const id = sp.get("order") || ref?.orderNumber || "";
    const phone = ref?.phone && (!sp.get("order") || sp.get("order") === ref.orderNumber) ? ref.phone : "";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- prefill from the URL / last order on this device after mount
    setQ({ id, phone });
    if (id && phone) lookup(id, phone);
  }, [lookup]);

  const submit = (e) => {
    e.preventDefault();
    lookup(q.id, q.phone);
  };

  const stage = found ? Math.max(0, STEPS.findIndex((s) => s.status === found.status)) : 0;
  const at = (status) => found?.timeline.find((e) => e.status === status)?.at;

  return (
    <div className="mx-auto max-w-5xl px-5 pb-24 pt-[calc(var(--header-h)+48px)] sm:px-10">
      <p className="eyebrow">Order status</p>
      <h1 className="mt-3 font-display text-5xl text-maroon sm:text-7xl">Track your saree</h1>
      <form onSubmit={submit} className="mt-10 grid gap-4 rounded-[28px] bg-white p-6 ring-1 ring-line sm:grid-cols-[1fr_1fr_auto] sm:p-8">
        <input className="field" placeholder="Order ID, e.g. VN261204AB12C" value={q.id} onChange={(e) => setQ({ ...q, id: e.target.value.toUpperCase() })} aria-label="Order ID" />
        <input className="field" inputMode="numeric" placeholder="Mobile number used at checkout" value={q.phone} onChange={(e) => setQ({ ...q, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })} aria-label="Mobile number" />
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? "Finding…" : "Track"}
        </button>
      </form>
      <AnimatePresence>
        {error ? (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-4 text-sm text-maroon">
            {error}
          </motion.p>
        ) : null}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {found ? (
          <motion.div key={found.orderNumber} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} className="mt-12 grid gap-8 md:grid-cols-5">
            <div className="rounded-[28px] bg-white p-8 ring-1 ring-line md:col-span-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-display text-3xl text-maroon">{found.orderNumber}</p>
                <p className="text-xs text-ink-60">Placed {formatDate(found.placedAt)}</p>
              </div>
              {ENDED[found.status] ? (
                <p className="mt-6 rounded-2xl bg-maroon-50 p-5 text-sm text-maroon">{ENDED[found.status]}</p>
              ) : (
                <ol className="relative mt-8">
                  <div className="absolute bottom-3 left-[11px] top-3 w-px bg-line" />
                  <motion.div className="absolute left-[11px] top-3 w-px origin-top bg-gold" initial={{ height: 0 }} animate={{ height: `calc(${(stage / (STEPS.length - 1)) * 100}% - 24px)` }} transition={{ duration: 1.4, delay: 0.3, ease: [0.22, 1, 0.36, 1] }} />
                  {STEPS.map((s, i) => {
                    const done = i <= stage;
                    const when = at(s.status);
                    return (
                      <motion.li key={s.status} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.12 }} className="relative flex gap-5 pb-7 last:pb-0">
                        <span className={`relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] ${done ? "bg-maroon text-ivory" : "bg-white text-ink-60 ring-1 ring-line"}`}>
                          {done ? "✓" : i + 1}
                          {i === stage ? <span className="absolute inset-0 animate-ping rounded-full bg-gold/40" /> : null}
                        </span>
                        <div className="-mt-0.5">
                          <p className={`font-semibold ${done ? "text-maroon" : "text-ink-60"}`}>{s.t}</p>
                          <p className="text-xs text-ink-60">
                            {s.d}
                            {when ? ` · ${formatDate(when)}` : ""}
                          </p>
                        </div>
                      </motion.li>
                    );
                  })}
                </ol>
              )}
              {found.trackingNumber ? (
                <p className="mt-6 text-sm text-ink-60">
                  {found.courier || "Courier"} tracking number: <span className="font-semibold text-maroon">{found.trackingNumber}</span>
                  {found.trackingUrl ? (
                    <>
                      {" · "}
                      <a href={found.trackingUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-maroon underline underline-offset-2">
                        Track shipment
                      </a>
                    </>
                  ) : null}
                </p>
              ) : null}
            </div>
            <div className="space-y-6 md:col-span-2">
              <div className="rounded-[28px] bg-ivory p-7">
                <p className="eyebrow">Items</p>
                <ul className="mt-4 space-y-3">
                  {found.items.map((it, i) => (
                    <li key={i} className="flex items-center gap-3">
                      <div className="relative h-16 w-11 shrink-0 overflow-hidden rounded-lg bg-white">{it.image ? <Image src={it.image} alt="" fill sizes="44px" className="object-contain object-top" /> : null}</div>
                      <p className="flex-1 font-display text-lg leading-tight text-maroon">{it.name}</p>
                      <span className="text-xs text-ink-60">×{it.quantity}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-[28px] bg-maroon p-7 text-ivory">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold">Cash on Delivery</p>
                <p className="mt-2 font-display text-4xl tabular-nums">{formatINR(found.total)}</p>
              </div>
            </div>
          </motion.div>
        ) : !error ? (
          <p className="mt-10 text-ink-60">
            Enter the order ID from your confirmation and the mobile number you used at checkout.{" "}
            <Link href="/collections" className="link-underline text-maroon">
              Continue shopping
            </Link>
          </p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
