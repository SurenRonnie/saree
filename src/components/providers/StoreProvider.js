"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useCatalog } from "@/components/providers/CatalogProvider";
import { couponDiscount } from "@/lib/pricing";
const StoreContext = createContext(null);
const CART_KEY = "varnam.cart.v1";
const WISH_KEY = "varnam.wish.v1";
const ORDERS_KEY = "varnam.orders.v2";
const COUPON_KEY = "varnam.coupon.v1";

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }) {
  const { getProduct, SITE } = useCatalog();
  const [cart, setCart] = useState([]); // [{ slug, qty, blouse }]
  const [wishlist, setWishlist] = useState([]);
  const [coupon, setCoupon] = useState(null); // { code, type, value, minOrder, maxDiscount, description }
  const [hydrated, setHydrated] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [quickView, setQuickView] = useState(null);
  const [toast, setToast] = useState(null);
  const [cartBump, setCartBump] = useState(0);
  const cartIconRef = useRef(null);
  const toastTimer = useRef(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate persisted state once on mount
    setCart(read(CART_KEY, []));
    setWishlist(read(WISH_KEY, []));
    setCoupon(read(COUPON_KEY, null));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart, hydrated]);
  useEffect(() => {
    if (hydrated) localStorage.setItem(WISH_KEY, JSON.stringify(wishlist));
  }, [wishlist, hydrated]);
  useEffect(() => {
    if (hydrated) localStorage.setItem(COUPON_KEY, JSON.stringify(coupon));
  }, [coupon, hydrated]);

  const showToast = useCallback((t) => {
    clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), ...t });
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  /** Fly a product image from `fromEl` to the bag icon, then bump the badge. */
  const flyToCart = useCallback((fromEl, src) => {
    const target = cartIconRef.current;
    if (!fromEl || !target || typeof window === "undefined") return;
    const a = fromEl.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    const ghost = document.createElement("img");
    ghost.src = src;
    ghost.alt = "";
    Object.assign(ghost.style, {
      position: "fixed",
      left: `${a.left + a.width / 2 - 60}px`,
      top: `${a.top + a.height / 2 - 90}px`,
      width: "120px",
      height: "180px",
      objectFit: "contain",
      zIndex: 9999,
      pointerEvents: "none",
      filter: "drop-shadow(0 18px 30px rgba(80,15,36,.35))",
      transition: "none",
    });
    document.body.appendChild(ghost);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const anim = ghost.animate(
      [
        { transform: "translate(0,0) scale(1) rotate(0deg)", opacity: 1 },
        { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 140}px) scale(.75) rotate(-8deg)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) scale(.12) rotate(12deg)`, opacity: 0.2 },
      ],
      { duration: 950, easing: "cubic-bezier(.6,.05,.3,1)" }
    );
    anim.onfinish = () => {
      ghost.remove();
      setCartBump((n) => n + 1);
    };
  }, []);

  const addToCart = useCallback(
    (slug, qty = 1, opts = {}) => {
      const p = getProduct(slug);
      if (!p) return;
      setCart((c) => {
        const i = c.findIndex((x) => x.slug === slug);
        if (i >= 0) {
          const next = [...c];
          next[i] = { ...next[i], qty: Math.min(5, next[i].qty + qty) };
          return next;
        }
        return [...c, { slug, qty, blouse: opts.blouse ?? "unstitched" }];
      });
      if (opts.fromEl) flyToCart(opts.fromEl, p.hanger);
      else setCartBump((n) => n + 1);
      if (opts.toast !== false) showToast({ title: "Added to your bag", text: p.name, image: p.hanger });
    },
    [flyToCart, showToast]
  );

  const updateQty = useCallback((slug, qty) => {
    setCart((c) => (qty <= 0 ? c.filter((x) => x.slug !== slug) : c.map((x) => (x.slug === slug ? { ...x, qty: Math.min(5, qty) } : x))));
  }, []);
  const removeFromCart = useCallback((slug) => setCart((c) => c.filter((x) => x.slug !== slug)), []);
  const clearCart = useCallback(() => setCart([]), []);

  const toggleWish = useCallback(
    (slug) => {
      setWishlist((w) => {
        const has = w.includes(slug);
        const p = getProduct(slug);
        if (!has && p) showToast({ title: "Saved to wishlist", text: p.name, image: p.hanger });
        return has ? w.filter((s) => s !== slug) : [...w, slug];
      });
    },
    [showToast]
  );

  const lines = useMemo(
    () =>
      cart
        .map((l) => ({ ...l, product: getProduct(l.slug) }))
        .filter((l) => l.product)
        .map((l) => ({ ...l, lineTotal: l.product.price * l.qty, lineMrp: l.product.mrp * l.qty })),
    [cart]
  );

  const totals = useMemo(() => {
    const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
    const mrp = lines.reduce((s, l) => s + l.lineMrp, 0);
    const count = lines.reduce((s, l) => s + l.qty, 0);
    const discount = couponDiscount(coupon, subtotal);
    const after = subtotal - discount;
    const shipping = subtotal === 0 || after >= SITE.freeShippingAbove ? 0 : SITE.shippingFee;
    const cod = subtotal === 0 ? 0 : SITE.codFee || 0;
    return { subtotal, mrp, savings: mrp - subtotal + discount, discount, coupon: discount ? coupon?.code : null, shipping, cod, total: after + shipping + cod, count };
  }, [lines, coupon, SITE]);

  /** Validate a coupon against the current bag (server checks dates, limits and minimum order). */
  const applyCoupon = useCallback(
    async (code) => {
      const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
      const res = await fetch("/api/coupons/validate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, subtotal }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "This code isn't valid");
      setCoupon(data.coupon);
      return data;
    },
    [lines]
  );
  const removeCoupon = useCallback(() => setCoupon(null), []);

  /** Places a Cash-on-Delivery order through the API. Throws an Error with a customer-friendly message. */
  const placeOrder = useCallback(
    async (details) => {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...details,
          couponCode: coupon?.code || null,
          items: lines.map((l) => ({ slug: l.slug, quantity: l.qty, blouse: l.blouse || null })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const first = data.issues && Object.values(data.issues)[0]?.[0];
        throw new Error(first || data.error || "We couldn't place your order. Please try again.");
      }
      const ref = { orderNumber: data.orderNumber, token: data.token, phone: details.phone, at: new Date().toISOString() };
      const orders = read(ORDERS_KEY, []);
      localStorage.setItem(ORDERS_KEY, JSON.stringify([ref, ...orders].slice(0, 20)));
      localStorage.setItem("varnam.lastOrder", JSON.stringify(ref));
      setCart([]);
      setCoupon(null);
      return data;
    },
    [lines, coupon]
  );

  const value = {
    hydrated,
    cart,
    lines,
    totals,
    wishlist,
    addToCart,
    updateQty,
    removeFromCart,
    clearCart,
    toggleWish,
    drawerOpen,
    setDrawerOpen,
    quickView,
    setQuickView,
    toast,
    setToast,
    cartBump,
    cartIconRef,
    placeOrder,
    coupon,
    applyCoupon,
    removeCoupon,
  };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
};

