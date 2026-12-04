"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { getOrders } from "@/components/providers/StoreProvider";
import { addBusinessDays, formatDate, formatINR } from "@/lib/format";

const STEPS = [
  { t: "Order confirmed", d: "We've received your order", day: 0 },
  { t: "Quality checked", d: "Silk Mark verified, fall & pico done", day: 1 },
  { t: "Packed & dispatched", d: "Insured, tamper-proof box", day: 2 },
  { t: "Out for delivery", d: "Keep cash or UPI ready", day: 4 },
  { t: "Delivered", d: "Wear it in good health", day: 4 },
];

function stageOf(order, nowMs) {
  const hours = (nowMs - new Date(order.createdAt).getTime()) / 36e5;
  if (hours < 6) return 0;
  if (hours < 24) return 1;
  if (hours < 72) return 2;
  if (hours < 96) return 3;
  return 4;
}

export default function TrackOrder() {
  const [orders, setOrders] = useState([]);
  const [now, setNow] = useState(0);
  const [q, setQ] = useState({ id: "", phone: "" });
  const [found, setFound] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const list = getOrders();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- orders live in localStorage, readable only after mount
    setOrders(list);
    setNow(Date.now());
    if (list[0]) {
      setFound(list[0]);
      setQ({ id: list[0].id, phone: list[0].customer.phone });
    }
  }, []);

  const lookup = (e) => {
    e.preventDefault();
    const o = orders.find((x) => x.id.toUpperCase() === q.id.trim().toUpperCase() && x.customer.phone === q.phone.trim());
    setFound(o || null);
    setError(o ? "" : "We couldn't find that order. Check the order ID and the mobile number used at checkout.");
  };

  const stage = found ? stageOf(found, now) : 0;

  return (
    <div className="mx-auto max-w-5xl px-5 pb-24 pt-[calc(var(--header-h)+48px)] sm:px-10">
      <p className="eyebrow">Order status</p>
      <h1 className="mt-3 font-display text-5xl text-maroon sm:text-7xl">Track your saree</h1>
      <form onSubmit={lookup} className="mt-10 grid gap-4 rounded-[28px] bg-white p-6 ring-1 ring-line sm:grid-cols-[1fr_1fr_auto] sm:p-8">
        <input className="field" placeholder="Order ID, e.g. VN12345678" value={q.id} onChange={(e) => setQ({ ...q, id: e.target.value })} aria-label="Order ID" />
        <input className="field" inputMode="numeric" placeholder="Mobile number" value={q.phone} onChange={(e) => setQ({ ...q, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })} aria-label="Mobile number" />
        <button type="submit" className="btn-primary">
          Track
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
          <motion.div key={found.id} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} className="mt-12 grid gap-8 md:grid-cols-5">
            <div className="rounded-[28px] bg-white p-8 ring-1 ring-line md:col-span-3">
              <div className="flex items-baseline justify-between">
                <p className="font-display text-3xl text-maroon">{found.id}</p>
                <p className="text-xs text-ink-60">Placed {formatDate(found.createdAt)}</p>
              </div>
              <ol className="relative mt-8">
                <div className="absolute bottom-3 left-[11px] top-3 w-px bg-line" />
                <motion.div className="absolute left-[11px] top-3 w-px origin-top bg-gold" initial={{ height: 0 }} animate={{ height: `calc(${(stage / (STEPS.length - 1)) * 100}% - 24px)` }} transition={{ duration: 1.4, delay: 0.3, ease: [0.22, 1, 0.36, 1] }} />
                {STEPS.map((s, i) => {
                  const done = i <= stage;
                  return (
                    <motion.li key={s.t} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.12 }} className="relative flex gap-5 pb-7 last:pb-0">
                      <span className={`relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] ${done ? "bg-maroon text-ivory" : "bg-white text-ink-60 ring-1 ring-line"}`}>
                        {done ? "✓" : i + 1}
                        {i === stage ? <span className="absolute inset-0 animate-ping rounded-full bg-gold/40" /> : null}
                      </span>
                      <div className="-mt-0.5">
                        <p className={`font-semibold ${done ? "text-maroon" : "text-ink-60"}`}>{s.t}</p>
                        <p className="text-xs text-ink-60">
                          {s.d} · {formatDate(addBusinessDays(found.createdAt, s.day))}
                        </p>
                      </div>
                    </motion.li>
                  );
                })}
              </ol>
            </div>
            <div className="space-y-6 md:col-span-2">
              <div className="rounded-[28px] bg-ivory p-7">
                <p className="eyebrow">Items</p>
                <ul className="mt-4 space-y-3">
                  {found.items.map((it) => (
                    <li key={it.slug} className="flex items-center gap-3">
                      <div className="relative h-16 w-11 shrink-0 overflow-hidden rounded-lg bg-white">
                        <Image src={it.image} alt="" fill sizes="44px" className="object-contain object-top" />
                      </div>
                      <p className="flex-1 font-display text-lg leading-tight text-maroon">{it.name}</p>
                      <span className="text-xs text-ink-60">×{it.qty}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-[28px] bg-maroon p-7 text-ivory">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold">Cash on Delivery</p>
                <p className="mt-2 font-display text-4xl tabular-nums">{formatINR(found.totals.total)}</p>
              </div>
            </div>
          </motion.div>
        ) : !orders.length && !error ? (
          <p className="mt-10 text-ink-60">
            Orders placed on this device will appear here automatically.{" "}
            <Link href="/collections" className="link-underline text-maroon">
              Start shopping
            </Link>
          </p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
