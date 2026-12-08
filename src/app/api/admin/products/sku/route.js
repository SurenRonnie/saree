import { ok } from "@/lib/api";
import { adminRoute } from "@/lib/admin-api";
import { generateSku } from "@/lib/admin-products";

/** GET → { sku: "VRM-SAR-014" } — the next free SKU. */
export const GET = adminRoute(async () => ok({ sku: await generateSku() }));
