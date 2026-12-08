"use client";

import { createContext, useContext, useMemo } from "react";
import { createCatalog } from "@/lib/catalog-core";

const CatalogContext = createContext(null);

/** Makes the live catalogue (products, categories, price bands, site settings) available to client components. */
export function CatalogProvider({ data, children }) {
  const value = useMemo(() => createCatalog(data), [data]);
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error("useCatalog must be used inside CatalogProvider");
  return ctx;
}
