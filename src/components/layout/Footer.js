"use client";

import Link from "next/link";
import { useState } from "react";
import { useCatalog } from "@/components/providers/CatalogProvider";

export default function Footer() {
  const { SITE, CATEGORIES, categoryCount, PRICE_BANDS, valuesOf } = useCatalog();
  const SHOP_BY = [
    ["Saree type", valuesOf("type")],
    ["Fabric", valuesOf("material")],
    ["Occasion", valuesOf("occasion")],
    ["Colour", valuesOf("colour")],
    ["Price", PRICE_BANDS],
  ];
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const subscribe = async (e) => {
    e.preventDefault();
    if (!/\S+@\S+\.\S+/.test(email)) return setErr("Please enter a valid email");
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Please try again");
      setDone(true);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <footer className="relative mt-10 overflow-hidden bg-maroon text-ivory">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-3 bg-[url('/textures/border-temple.jpg')] bg-[length:auto_100%] bg-repeat-x opacity-90" />
      <div className="mx-auto max-w-[1400px] px-6 pb-10 pt-20 sm:px-10">
        <div className="mb-16 grid gap-8 border-b border-ivory/15 pb-14 sm:grid-cols-2 lg:grid-cols-5">
          {SHOP_BY.map(([title, values]) => (
            <div key={title}>
              <p className="eyebrow !text-gold">Shop by {title.toLowerCase()}</p>
              <ul className="mt-4 flex flex-wrap gap-x-3 gap-y-1.5 text-[13px] text-ivory/70 lg:block lg:space-y-1.5">
                {values
                  .filter((v) => categoryCount(v.slug))
                  .slice(0, 12)
                  .map((v) => (
                    <li key={v.slug}>
                      <Link className="hover:text-ivory hover:underline" href={`/collections/${v.slug}`}>
                        {title === "Price" ? v.label : `${v.label} sarees`}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            {/* eslint-disable-next-line @next/next/no-img-element -- static SVG, nothing to optimise */}
            <img src="/brand/varnam-logo-horizontal-light.svg" alt="Varnam Sarees" width={895} height={200} loading="lazy" className="h-auto w-[260px] sm:w-[320px]" />
            <p className="mt-4 text-[10px] uppercase tracking-[0.4em] text-ivory/60">{SITE.established}</p>
            <p className="mt-6 max-w-md font-display text-2xl italic leading-snug text-ivory/90">
              Six yards of memory, woven by hands that learned from their mothers.
            </p>
            <form
              className="mt-8 flex max-w-md items-center gap-2 rounded-full border border-ivory/20 bg-white/5 p-1.5 pl-5"
              onSubmit={subscribe}
            >
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={done ? "Welcome to the house ✦" : "Your email for new weaves"}
                className="flex-1 bg-transparent text-sm text-ivory outline-none placeholder:text-ivory/45"
                disabled={done}
              />
              <button type="submit" disabled={busy || done} className="rounded-full bg-gold px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-ink transition hover:bg-ivory">
                {done ? "Joined" : busy ? "…" : "Join"}
              </button>
            </form>
            {err ? <p className="mt-2 text-xs text-gold">{err}</p> : null}
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:col-span-7">
            <div>
              <p className="eyebrow !text-gold">Featured</p>
              <ul className="mt-5 space-y-3 text-sm text-ivory/75">
                {CATEGORIES.map((c) => (
                  <li key={c.slug}>
                    <Link className="link-underline hover:text-ivory" href={`/collections/${c.slug}`}>
                      {c.name}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link className="link-underline hover:text-ivory" href="/categories">
                    All categories
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="eyebrow !text-gold">Care</p>
              <ul className="mt-5 space-y-3 text-sm text-ivory/75">
                <li>
                  <Link className="link-underline hover:text-ivory" href="/track-order">
                    Track your order
                  </Link>
                </li>
                <li>
                  <Link className="link-underline hover:text-ivory" href="/cart">
                    Your bag
                  </Link>
                </li>
                <li>
                  <Link className="link-underline hover:text-ivory" href="/wishlist">
                    Wishlist
                  </Link>
                </li>
                <li>
                  <Link className="link-underline hover:text-ivory" href="/contact">
                    Contact us
                  </Link>
                </li>
                <li>Shipping in {SITE.etaDays || "3–7"} days</li>
                <li>{SITE.returnDays}-day easy returns</li>
              </ul>
            </div>
            <div>
              <p className="eyebrow !text-gold">Visit us</p>
              <ul className="mt-5 space-y-3 text-sm text-ivory/75">
                <li>{SITE.address}</li>
                <li>
                  <a className="link-underline hover:text-ivory" href={`tel:${SITE.phone.replace(/\s/g, "")}`}>
                    {SITE.phone}
                  </a>
                </li>
                <li>
                  <a className="link-underline hover:text-ivory" href={`https://wa.me/${SITE.whatsapp}`} target="_blank" rel="noreferrer">
                    WhatsApp a stylist
                  </a>
                </li>
                <li>{SITE.email}</li>
                {[["Instagram", SITE.instagram], ["Facebook", SITE.facebook], ["YouTube", SITE.youtube]]
                  .filter(([, href]) => href)
                  .map(([label, href]) => (
                    <li key={label} className="inline-block pr-4">
                      <a className="link-underline hover:text-ivory" href={href} target="_blank" rel="noreferrer">
                        {label}
                      </a>
                    </li>
                  ))}
              </ul>
            </div>
          </div>
        </div>
        <div className="mt-16 flex flex-col gap-6 border-t border-ivory/15 pt-8 text-[11px] uppercase tracking-[0.22em] text-ivory/55 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {SITE.year} {SITE.name}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-gold/60 px-3 py-1.5 text-gold">Cash on Delivery</span>
            <span className="rounded-full border border-ivory/20 px-3 py-1.5">UPI · Cards — coming soon</span>
            <span className="rounded-full border border-ivory/20 px-3 py-1.5">Silk Mark certified</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
