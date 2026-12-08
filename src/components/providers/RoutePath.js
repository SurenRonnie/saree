"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

/*
 * Current pathname for layout-level client components (header, drawer, smooth scroll, concierge).
 *
 * With Cache Components, calling usePathname() in the shop layout outside <Suspense> blocks
 * prerendering of dynamic routes such as /product/[slug]. Instead, one <PathnameSync/> rendered inside
 * <Suspense> reads it and publishes it here; consumers get null in the static shell and the real path
 * once the page hydrates or navigates.
 */
let current = null;
const subscribers = new Set();

function publish(path) {
  if (path === current) return;
  current = path;
  for (const fn of subscribers) fn();
}

const subscribe = (fn) => {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
};

export function PathnameSync() {
  const pathname = usePathname();
  useEffect(() => publish(pathname), [pathname]);
  return null;
}

/** Pathname of the current page, or null before hydration. */
export function useRoutePath() {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null
  );
}
