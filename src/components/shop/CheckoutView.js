"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useStore } from "@/components/providers/StoreProvider";
import { OrderSummary } from "@/components/shop/CartView";
import { formatINR } from "@/lib/format";
import { INDIAN_STATES } from "@/lib/utils";
import { CouponBox } from "@/components/shop/CartView";
import { useCatalog } from "@/components/providers/CatalogProvider";

const STATES = INDIAN_STATES;

const EMPTY = { name: "", phone: "", email: "", pincode: "", address: "", landmark: "", city: "", state: "", notes: "" };

function validate(f) {
  const e = {};
  if (f.name.trim().length < 2) e.name = "Please enter the recipient's full name";
  if (!/^[6-9]\d{9}$/.test(f.phone)) e.phone = "Enter a valid 10-digit mobile number";
  if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) e.email = "That email doesn't look right";
  if (!/^[1-9]\d{5}$/.test(f.pincode)) e.pincode = "Enter a valid 6-digit pincode";
  if (f.address.trim().length < 8) e.address = "Add house number, street and area";
  if (f.city.trim().length < 2) e.city = "Enter your city";
  if (!f.state) e.state = "Select your state";
  return e;
}

function Field({ label, error, className = "", children }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-60">{label}</span>
      {children}
      <AnimatePresence>
        {error ? (
          <motion.span initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-1.5 block text-xs text-maroon">
            {error}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </label>
  );
}

const PAYMENTS = [
  { id: "cod", title: "Cash on Delivery", text: "Pay in cash or UPI to the courier when your saree arrives.", available: true },
  { id: "upi", title: "UPI", text: "GPay, PhonePe, Paytm", available: false },
  { id: "card", title: "Cards & Netbanking", text: "Visa, Mastercard, RuPay", available: false },
];

export default function CheckoutView() {
  const router = useRouter();
  const { lines, totals, placeOrder, hydrated } = useStore();
  const { SITE } = useCatalog();
  const [serverError, setServerError] = useState("");
  const [f, setF] = useState(EMPTY);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [placing, setPlacing] = useState(false);
  const errors = validate(f);
  const show = (k) => (submitted || touched[k]) && errors[k];
  const bind = (k, transform = (v) => v) => ({
    value: f[k],
    onChange: (e) => setF((s) => ({ ...s, [k]: transform(e.target.value) })),
    onBlur: () => setTouched((t) => ({ ...t, [k]: true })),
    className: `field ${show(k) ? "!border-maroon" : ""}`,
  });

  const submit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length) {
      document.querySelector("[data-checkout-form] .\\!border-maroon")?.focus();
      return;
    }
    setPlacing(true);
    setServerError("");
    const started = Date.now();
    try {
      await placeOrder({
        name: f.name.trim(),
        phone: f.phone,
        email: f.email.trim() || null,
        pincode: f.pincode,
        city: f.city.trim(),
        state: f.state,
        line1: f.address.trim(),
        landmark: f.landmark.trim() || null,
        notes: f.notes.trim() || null,
      });
      // let the "folding your saree" moment breathe before navigating
      await new Promise((r) => setTimeout(r, Math.max(0, 1200 - (Date.now() - started))));
      router.push("/order-success");
    } catch (err) {
      setPlacing(false);
      setServerError(err.message);
    }
  };

  if (hydrated && !lines.length && !placing) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-5 pt-[var(--header-h)] text-center">
        <p className="font-display text-5xl italic text-maroon">Your bag is empty</p>
        <p className="mt-4 text-ink-60">Add a saree to your bag to check out.</p>
        <Link href="/collections" className="btn-primary mt-8">
          Explore sarees
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-24 pt-[calc(var(--header-h)+40px)] sm:px-10">
      {/* steps */}
      <ol className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em]">
        {["Bag", "Delivery", "Confirmation"].map((s, i) => (
          <li key={s} className="flex items-center gap-3">
            <span className={`flex h-7 w-7 items-center justify-center rounded-full ${i < 2 ? "bg-maroon text-ivory" : "bg-white text-ink-60 ring-1 ring-line"}`}>{i === 0 ? "✓" : i + 1}</span>
            <span className={i < 2 ? "text-maroon" : "text-ink-60"}>{s}</span>
            {i < 2 ? <span className="h-px w-8 bg-gold/60 sm:w-16" /> : null}
          </li>
        ))}
      </ol>
      <h1 className="mt-8 font-display text-5xl text-maroon sm:text-6xl">Where should we deliver?</h1>
      <p className="mt-3 max-w-xl text-ink-60">No payment needed now. Pay the courier in cash or UPI when your saree arrives.</p>

      <form onSubmit={submit} noValidate data-checkout-form className="mt-12 grid gap-10 lg:grid-cols-12">
        <div className="space-y-10 lg:col-span-7">
          <section className="rounded-[28px] bg-white p-6 ring-1 ring-line sm:p-8">
            <p className="eyebrow">01 · Contact</p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Field label="Full name" error={show("name")} className="sm:col-span-2">
                <input autoComplete="name" placeholder="As on ID, for the courier" {...bind("name")} />
              </Field>
              <Field label="Mobile number" error={show("phone")}>
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-ink-60">+91</span>
                  <input inputMode="numeric" autoComplete="tel-national" placeholder="98400 00000" {...bind("phone", (v) => v.replace(/\D/g, "").slice(0, 10))} className={`${bind("phone").className} !pl-12`} />
                </div>
              </Field>
              <Field label="Email (optional)" error={show("email")}>
                <input type="email" autoComplete="email" placeholder="For your order receipt" {...bind("email")} />
              </Field>
            </div>
          </section>

          <section className="rounded-[28px] bg-white p-6 ring-1 ring-line sm:p-8">
            <p className="eyebrow">02 · Delivery address</p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Field label="Pincode" error={show("pincode")}>
                <input inputMode="numeric" autoComplete="postal-code" placeholder="600004" {...bind("pincode", (v) => v.replace(/\D/g, "").slice(0, 6))} />
              </Field>
              <Field label="City" error={show("city")}>
                <input autoComplete="address-level2" placeholder="Chennai" {...bind("city")} />
              </Field>
              <Field label="House no., street, area" error={show("address")} className="sm:col-span-2">
                <textarea rows={3} autoComplete="street-address" placeholder="Flat 4B, Lotus Apartments, 12 TTK Road, Alwarpet" {...bind("address")} />
              </Field>
              <Field label="Landmark (optional)">
                <input placeholder="Near Sri Krishna Sweets" {...bind("landmark")} />
              </Field>
              <Field label="State" error={show("state")}>
                <select {...bind("state")}>
                  <option value="">Select state</option>
                  {STATES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
              <Field label="Note for us (optional)" className="sm:col-span-2">
                <input placeholder="Gift wrap, delivery timing, fall & pico requests…" {...bind("notes")} />
              </Field>
            </div>
          </section>

          <section className="rounded-[28px] bg-white p-6 ring-1 ring-line sm:p-8">
            <p className="eyebrow">03 · Payment</p>
            <div className="mt-6 space-y-3">
              {PAYMENTS.map((m) => (
                <div
                  key={m.id}
                  aria-disabled={!m.available}
                  className={`flex items-center gap-4 rounded-2xl p-5 transition ${m.available ? "bg-ivory ring-2 ring-maroon" : "cursor-not-allowed bg-paper opacity-60 ring-1 ring-line"}`}
                >
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full ring-2 ${m.available ? "ring-maroon" : "ring-line"}`}>
                    {m.available ? <span className="h-2.5 w-2.5 rounded-full bg-maroon" /> : null}
                  </span>
                  <div className="flex-1">
                    <p className="font-semibold text-ink">{m.title}</p>
                    <p className="text-xs text-ink-60">{m.text}</p>
                  </div>
                  {m.available ? (
                    <span className="rounded-full bg-emerald px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-ivory">Selected</span>
                  ) : (
                    <span className="rounded-full bg-gold-100 px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-gold-600">Coming soon</span>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="lg:col-span-5">
          <div className="space-y-5 lg:sticky lg:top-[calc(var(--header-h)+20px)]">
            <div className="rounded-[28px] bg-white p-6 ring-1 ring-line">
              <div className="flex items-center justify-between">
                <p className="eyebrow">In your bag</p>
                <Link href="/cart" className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-600 hover:text-maroon">
                  Edit
                </Link>
              </div>
              <ul className="mt-4 space-y-4">
                {lines.map((l) => (
                  <li key={l.slug} className="flex items-center gap-4">
                    <div className="relative h-20 w-14 shrink-0 overflow-hidden rounded-xl bg-ivory">
                      <Image src={l.product.hanger} alt="" fill sizes="56px" className="object-contain object-top p-1" />
                      <span className="absolute -right-0 -top-0 flex h-5 w-5 items-center justify-center rounded-full bg-maroon text-[10px] text-ivory">{l.qty}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-lg text-maroon">{l.product.name}</p>
                      <p className="text-xs text-ink-60">{l.product.color}</p>
                    </div>
                    <p className="text-sm tabular-nums">{formatINR(l.lineTotal)}</p>
                  </li>
                ))}
              </ul>
            </div>
            <CouponBox />
            <OrderSummary totals={totals} compact>
              <button type="submit" disabled={placing || !hydrated} className="btn-primary mt-6 w-full">
                {placing ? (
                  <span className="flex items-center gap-3">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    Placing your order…
                  </span>
                ) : (
                  <>Place order · {formatINR(totals.total)} on delivery</>
                )}
              </button>
              {serverError ? <p role="alert" className="mt-4 rounded-xl bg-maroon-50 p-3 text-center text-sm text-maroon">{serverError}</p> : null}
              <p className="mt-4 text-center text-[11px] leading-relaxed text-ink-60">
                By placing this order you agree to our delivery & {""}
                <span className="text-maroon">{SITE.returnDays}-day return</span> terms. We will call to confirm before dispatch.
              </p>
            </OrderSummary>
          </div>
        </aside>
      </form>

      <AnimatePresence>
        {placing ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[90] flex items-center justify-center bg-paper/85 backdrop-blur-md" data-lenis-prevent>
            <div className="text-center">
              <motion.div className="mx-auto h-px w-56 origin-left bg-gradient-to-r from-gold-600 via-[#f2dea6] to-gold-600" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.3, ease: [0.76, 0, 0.24, 1] }} />
              <p className="mt-6 font-display text-4xl italic text-maroon">Folding your saree with care…</p>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
