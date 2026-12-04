"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { getProduct } from "@/lib/products";
import { SITE } from "@/lib/site";

const StoreContext = createContext(null);
const CART_KEY = "varnam.cart.v1";
const WISH_KEY = "varnam.wish.v1";
const ORDERS_KEY = "varnam.orders.v1";

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }) {
  const [cart, setCart] = useState([]); // [{ slug, qty, blouse }]
  const [wishlist, setWishlist] = useState([]);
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
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart, hydrated]);
  useEffect(() => {
    if (hydrated) localStorage.setItem(WISH_KEY, JSON.stringify(wishlist));
  }, [wishlist, hydrated]);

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
    const shipping = subtotal === 0 || subtotal >= SITE.freeShippingAbove ? 0 : SITE.shippingFee;
    return { subtotal, mrp, savings: mrp - subtotal, shipping, cod: SITE.codFee, total: subtotal + shipping + SITE.codFee, count };
  }, [lines]);

  const placeOrder = useCallback(
    (details) => {
      const id = "VN" + Date.now().toString().slice(-8);
      const order = {
        id,
        createdAt: new Date().toISOString(),
        payment: "Cash on Delivery",
        status: "Confirmed",
        items: lines.map((l) => ({ slug: l.slug, name: l.product.name, qty: l.qty, price: l.product.price, image: l.product.hanger, color: l.product.color })),
        totals,
        customer: details,
      };
      const orders = read(ORDERS_KEY, []);
      localStorage.setItem(ORDERS_KEY, JSON.stringify([order, ...orders].slice(0, 20)));
      localStorage.setItem("varnam.lastOrder", id);
      setCart([]);
      return order;
    },
    [lines, totals]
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
  };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
};

export function getOrders() {
  if (typeof window === "undefined") return [];
  return read(ORDERS_KEY, []);
}
