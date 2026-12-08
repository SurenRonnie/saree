"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { addBusinessDays, formatDate, formatINR } from "@/lib/format";
import { useCatalog } from "@/components/providers/CatalogProvider";

function readLast() {
  try {
    return JSON.parse(localStorage.getItem("varnam.lastOrder") || "null");
  } catch {
    return null;
  }
}

/** The order placed on this device, loaded from the server with its signed token. */
function useLastOrder() {
  const [state, setState] = useState({ ready: false, order: null, ref: null });
  useEffect(() => {
    const ref = readLast();
    if (!ref?.orderNumber || !ref?.token) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the order reference lives in localStorage, readable only after mount
      setState({ ready: true, order: null, ref: null });
      return;
    }
    let live = true;
    fetch(`/api/orders/${ref.orderNumber}?token=${encodeURIComponent(ref.token)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((order) => live && setState({ ready: true, order, ref }))
      .catch(() => live && setState({ ready: true, order: null, ref }));
    return () => {
      live = false;
    };
  }, []);
  return [state, setState];
}

export default function OrderSuccess() {
  const { SITE } = useCatalog();
  const [{ ready, order, ref }, setState] = useLastOrder();
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState("");

  if (!ready) return <div className="min-h-screen" />;
  if (!order)
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-5 pt-[var(--header-h)] text-center">
        <p className="font-display text-5xl italic text-maroon">No recent order found</p>
        <Link href="/track-order" className="btn-primary mt-8">
          Track an order
        </Link>
      </div>
    );

  const eta = addBusinessDays(order.placedAt, 4);
  const cancelled = order.status === "CANCELLED";

  const cancel = async () => {
    if (!confirm("Cancel this order?")) return;
    setCancelling(true);
    setError("");
    const res = await fetch(`/api/orders/${order.orderNumber}/cancel`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: ref.token }) });
    const data = await res.json().catch(() => ({}));
    setCancelling(false);
    if (!res.ok) return setError(data.error || "Could not cancel. Please call us.");
    setState((s) => ({ ...s, order: { ...s.order, status: "CANCELLED", statusLabel: "Cancelled", canCancel: false } }));
  };

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-gradient-to-b from-ivory to-transparent" />
      <div className="relative mx-auto max-w-5xl px-5 pb-24 pt-[calc(var(--header-h)+56px)] sm:px-10">
        <div className="text-center">
          <motion.svg width="96" height="96" viewBox="0 0 96 96" className="mx-auto" initial="a" animate="b">
            <motion.circle cx="48" cy="48" r="44" fill="none" stroke="#C5A059" strokeWidth="1.5" variants={{ a: { pathLength: 0 }, b: { pathLength: 1, transition: { duration: 1.2, ease: [0.76, 0, 0.24, 1] } } }} />
            <motion.path d="M30 49 l12 12 l24 -26" fill="none" stroke="#500F24" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" variants={{ a: { pathLength: 0 }, b: { pathLength: 1, transition: { duration: 0.7, delay: 1, ease: "easeOut" } } }} />
          </motion.svg>
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2 }} className="eyebrow mt-8">
            Order {order.orderNumber} · {order.statusLabel}
          </motion.p>
          <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.35, duration: 1, ease: [0.22, 1, 0.36, 1] }} className="mt-4 font-display text-5xl text-maroon sm:text-7xl">
            {cancelled ? "Order cancelled." : `Thank you, ${order.name.split(" ")[0]}.`}
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6 }} className="mx-auto mt-5 max-w-lg text-ink-60">
            {cancelled ? (
              "Your order has been cancelled. Nothing is due."
            ) : (
              <>
                Your order is placed. Our team will call <span className="text-maroon">+91 {order.phone}</span> before dispatch. Pay {formatINR(order.totals.total)} in cash or UPI when it arrives.
              </>
            )}
          </motion.p>
        </div>

        <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.8, duration: 1, ease: [0.22, 1, 0.36, 1] }} className="mt-14 grid gap-6 md:grid-cols-5">
          <div className="rounded-[28px] bg-white p-7 ring-1 ring-line md:col-span-3">
            <p className="eyebrow">Your sarees</p>
            <ul className="mt-5 space-y-4">
              {order.items.map((it, i) => (
                <li key={i} className="flex items-center gap-4">
                  <div className="relative h-24 w-16 shrink-0 overflow-hidden rounded-xl bg-ivory">
                    {it.image ? <Image src={it.image} alt="" fill sizes="64px" className="object-contain object-top p-1" /> : null}
                  </div>
                  <div className="flex-1">
                    <p className="font-display text-xl text-maroon">{it.name}</p>
                    <p className="text-xs text-ink-60">
                      {[it.color, it.blouse && `Blouse: ${it.blouse}`, `Qty ${it.quantity}`].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <p className="tabular-nums">{formatINR(it.price * it.quantity)}</p>
                </li>
              ))}
            </ul>
            <div className="zari-rule my-5" />
            <dl className="space-y-2 text-sm">
              {order.totals.discount ? (
                <div className="flex justify-between text-emerald">
                  <dt>Coupon {order.totals.coupon}</dt>
                  <dd className="tabular-nums">− {formatINR(order.totals.discount)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between text-ink-60">
                <dt>Shipping</dt>
                <dd className="tabular-nums">{order.totals.shipping ? formatINR(order.totals.shipping) : "Free"}</dd>
              </div>
            </dl>
            <div className="mt-3 flex justify-between font-display text-2xl text-maroon">
              <span>To pay on delivery</span>
              <span className="tabular-nums">{formatINR(order.totals.total)}</span>
            </div>
          </div>
          <div className="space-y-6 md:col-span-2">
            {!cancelled ? (
              <div className="rounded-[28px] bg-maroon p-7 text-ivory">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold">Expected delivery</p>
                <p className="mt-2 font-display text-4xl">{formatDate(eta)}</p>
                <p className="mt-2 text-xs text-ivory/70">Insured, tamper-proof packaging. Silk Mark tag inside.</p>
              </div>
            ) : null}
            <div className="rounded-[28px] bg-white p-7 ring-1 ring-line">
              <p className="eyebrow">Delivering to</p>
              <p className="mt-3 font-semibold">{order.name}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-60">{order.address}</p>
            </div>
          </div>
        </motion.div>

        {error ? <p className="mt-6 text-center text-sm text-maroon">{error}</p> : null}
        <div className="mt-12 flex flex-wrap justify-center gap-3">
          <Link href={`/track-order?order=${order.orderNumber}`} className="btn-primary">
            Track this order
          </Link>
          <Link href="/collections" className="btn-ghost">
            Continue shopping
          </Link>
          <a href={`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(`Hi ${SITE.name}, about my order ${order.orderNumber}`)}`} target="_blank" rel="noreferrer" className="btn-ghost">
            WhatsApp us
          </a>
          {order.canCancel ? (
            <button type="button" onClick={cancel} disabled={cancelling} className="btn-ghost !text-maroon">
              {cancelling ? "Cancelling…" : "Cancel order"}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
