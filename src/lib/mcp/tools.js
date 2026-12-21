import "server-only";
import { SignJWT } from "jose";
import { z } from "zod";
import { db } from "@/lib/db";
import { authKey, SESSION_COOKIE } from "@/lib/session-token";
import { dashboardStats, DEAD_STATUSES, istDayStart } from "@/lib/admin-metrics";
import { listProducts, PRODUCT_SORTS } from "@/lib/admin-product-query";
import { orderWhere, ORDER_STATUSES, BULK_STATUSES } from "@/lib/admin-orders";
import { getSettingsFresh, SETTINGS_GROUPS } from "@/lib/settings";
import { getEkomxConfig, tokenStatus } from "@/lib/ekomx";
import { assertImage } from "@/lib/admin-products";
import { saveImage } from "@/lib/storage";
import { siteUrl } from "@/lib/utils";

/* ───────────────────────── helpers ───────────────────────── */

const MAX_CHARS = 24_000;
const STORE = "Varnam Sarees";

function out(data) {
  let text = JSON.stringify(data, null, 1);
  if (text.length > MAX_CHARS) {
    text = text.slice(0, MAX_CHARS) + `\n… [truncated: ask for fewer rows with per/page or narrower filters]`;
  }
  return { content: [{ type: "text", text }] };
}
const fail = (message, extra) => ({ isError: true, content: [{ type: "text", text: JSON.stringify({ error: message, ...extra }) }] });

/** Absolute URL for /uploads/... paths so the model (and the user) can open images. */
const abs = (u) => (u && u.startsWith("/") ? siteUrl(u) : u || null);

const internalOrigin = () =>
  (process.env.MCP_INTERNAL_ORIGIN || `http://127.0.0.1:${process.env.PORT || (process.env.NODE_ENV === "production" ? 3100 : 3000)}`).replace(/\/+$/, "");

/**
 * Calls the admin REST API as the connected user, so every write goes through the exact same
 * validation, role checks, cache revalidation and side effects as the admin panel.
 */
async function api(user, method, path, body) {
  const jwt = await new SignJWT({ sub: user.id, role: user.role, name: user.name })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(authKey());
  const res = await fetch(`${internalOrigin()}/api/admin${path}`, {
    method,
    headers: { Cookie: `${SESSION_COOKIE}=${jwt}`, ...(body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(120_000),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {}
  if (!res.ok) {
    const err = new Error(data?.error || `Admin API ${method} ${path} failed (${res.status})`);
    err.status = res.status;
    err.issues = data?.issues;
    throw err;
  }
  return data;
}

/** Wraps a tool handler: turns thrown errors into readable tool errors. */
const run = (fn) => async (args) => {
  try {
    return out(await fn(args || {}));
  } catch (e) {
    const hint =
      e.status === 403 ? "This needs an ADMIN account." : e.status === 404 ? "Check the id / number (use a list or search tool first)." : undefined;
    return fail(e.message || "Failed", { ...(e.issues ? { issues: e.issues } : {}), ...(hint ? { hint } : {}) });
  }
};

class ToolError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

/** Product by id, slug or SKU. */
async function resolveProduct(ref) {
  const r = String(ref || "").trim();
  if (!r) throw new ToolError("product is required");
  const p = await db.product.findFirst({
    where: { OR: [{ id: r }, { slug: r.toLowerCase() }, { sku: r.toUpperCase() }] },
    select: { id: true, name: true, sku: true, slug: true },
  });
  if (!p) throw new ToolError(`No product found for "${r}" (use id, slug or SKU)`, 404);
  return p;
}

/** Order by id, order number (VRM-…), or S.No (#35 / 35). */
async function resolveOrder(ref) {
  const r = String(ref || "").trim();
  if (!r) throw new ToolError("order is required");
  const serial = /^#?\d{1,9}$/.test(r) ? Number(r.replace("#", "")) : null;
  const o = await db.order.findFirst({
    where: { OR: [{ id: r }, { orderNumber: { equals: r.replace(/^#/, ""), mode: "insensitive" } }, ...(serial ? [{ serialNo: serial }] : [])] },
    select: { id: true, orderNumber: true, serialNo: true, status: true },
  });
  if (!o) throw new ToolError(`No order found for "${r}" (use the order number, #S.No or id)`, 404);
  return o;
}

async function resolveCategory(ref) {
  const r = String(ref || "").trim();
  const c = await db.category.findFirst({ where: { OR: [{ id: r }, { slug: r.toLowerCase() }] } });
  if (!c) throw new ToolError(`No category "${r}" (use list_categories)`, 404);
  return c;
}

async function resolveCoupon(ref) {
  const r = String(ref || "").trim();
  const c = await db.coupon.findFirst({ where: { OR: [{ id: r }, { code: r.toUpperCase() }] } });
  if (!c) throw new ToolError(`No coupon "${r}"`, 404);
  return c;
}

const PRIVATE_HOST = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[?::1\]?$|\[?f[cd])/i;
/** Downloads public image URLs into store storage (same pipeline as the upload button). */
async function importImages(urls = [], folder = "products") {
  const saved = [];
  for (const u of urls.slice(0, 20)) {
    if (/^\/(uploads|images)\//.test(u)) {
      saved.push({ url: u });
      continue;
    }
    let url;
    try {
      url = new URL(u);
    } catch {
      throw new ToolError(`Invalid image URL: ${String(u).slice(0, 80)}`);
    }
    if (!["http:", "https:"].includes(url.protocol) || PRIVATE_HOST.test(url.hostname)) throw new ToolError(`Image URL not allowed: ${u.slice(0, 80)}`);
    const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new ToolError(`Image download failed (${res.status}): ${u.slice(0, 80)}`);
    const buf = Buffer.from(await res.arrayBuffer());
    await assertImage(buf, 10 * 1024 * 1024);
    saved.push(await saveImage(buf, { folder }));
  }
  return saved;
}

const orderRow = (o) => ({
  id: o.id,
  orderNumber: o.orderNumber,
  sNo: o.serialNo,
  date: o.createdAt,
  customer: o.shippingName,
  phone: o.phone,
  city: o.city,
  state: o.state,
  total: o.total,
  status: o.status,
  payment: `${o.paymentMethod}/${o.paymentStatus}`,
  items: o._count?.items,
  courier: o.courier || undefined,
  tracking: o.trackingNumber || undefined,
  ekomx: o.ekomxOrderId ? { id: o.ekomxOrderId, status: o.ekomxStatus } : o.ekomxPushError ? { error: o.ekomxPushError } : undefined,
  risk: o.riskScore ?? undefined,
});

/* ───────────────────────── schemas ───────────────────────── */

const page = z.number().int().min(1).optional().describe("Page number, default 1");
const per = (d = 20) => z.number().int().min(1).max(100).optional().describe(`Rows per page, default ${d}`);
const productRef = z.string().describe("Product id, slug or SKU (e.g. VRM-MAT-001)");
const orderRef = z.string().describe("Order number (e.g. VRN-24A7…), S.No like #35, or order id");
const ISO = z.string().describe("Date, YYYY-MM-DD");

const productFields = {
  name: z.string().optional(),
  slug: z.string().optional(),
  sku: z.string().optional(),
  price: z.number().int().optional().describe("Selling price in ₹ (whole rupees)"),
  mrp: z.number().int().optional().describe("MRP in ₹; shown struck-through when higher than price"),
  costPrice: z.number().int().optional(),
  stock: z.number().int().min(0).optional(),
  lowStockAt: z.number().int().min(0).optional(),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).optional(),
  type: z.array(z.string()).optional().describe("Category slugs of group 'type' (see list_categories)"),
  material: z.array(z.string()).optional().describe("Category slugs of group 'material'"),
  occasion: z.array(z.string()).optional().describe("Category slugs of group 'occasion'"),
  collection: z.array(z.string()).optional().describe("Category slugs of group 'collection'"),
  colour: z.string().optional().describe("Category slug of group 'colour'"),
  color: z.string().optional().describe("Free-text colour name shown to shoppers, e.g. 'Maroon with gold zari'"),
  hex: z.string().optional().describe("#rrggbb swatch"),
  pattern: z.string().optional(),
  border: z.string().optional(),
  weaving: z.string().optional(),
  embellishment: z.string().optional(),
  blouse: z.boolean().optional().describe("Comes with blouse piece"),
  ships: z.string().optional(),
  fabricType: z.string().optional(),
  zari: z.string().optional(),
  weave: z.string().optional(),
  length: z.string().optional(),
  weight: z.string().optional(),
  care: z.string().optional(),
  shortDescription: z.string().optional(),
  description: z.string().optional().describe("HTML allowed: <p>, <ul>, <li>, <strong>, <h3>"),
  highlights: z.array(z.string()).optional(),
  badge: z.string().nullable().optional(),
  isFeatured: z.boolean().optional(),
  codAvailable: z.boolean().optional(),
  tags: z.array(z.string()).optional(),
  seoTitle: z.string().optional().describe("Max 70 characters"),
  seoDesc: z.string().optional().describe("Max 170 characters"),
};

/* ───────────────────────── tools ───────────────────────── */

const R = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const W = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false };
const D = { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false };

/** Registers every tool on `server` for the authenticated admin `user`. */
export function registerTools(server, user) {
  const tool = (name, title, description, inputSchema, annotations, handler) =>
    server.registerTool(`varnam_${name}`, { title, description, inputSchema, annotations: { title, ...annotations } }, run(handler));

  /* ── overview ── */

  tool("whoami", "Who am I", `Shows the connected admin account and store. Use first if unsure which store this is (${STORE}).`, {}, R, async () => ({
    store: STORE,
    storefront: siteUrl("/"),
    user,
    note: user.role === "ADMIN" ? "Full access." : "STAFF: deletes, settings and EkomX sync need an ADMIN.",
  }));

  tool(
    "get_dashboard",
    "Dashboard",
    "Store overview: revenue and orders (today / 7 days / 30 days vs previous 30), orders by status, pending COD, recent orders, low stock, top sellers, pending reviews, unread messages. Amounts in ₹.",
    {},
    R,
    async () => {
      const s = await dashboardStats();
      return { ...s, series: undefined, lowStock: s.lowStock?.map((p) => ({ ...p, images: undefined, image: abs(p.image) })) };
    },
  );

  tool(
    "sales_report",
    "Sales report",
    "Sales between two dates (IST): revenue, order count, AOV, by status, by payment method, by day, top products and top cities. Cancelled/returned orders are excluded from revenue.",
    { from: ISO, to: ISO.describe("Inclusive end date, YYYY-MM-DD") },
    R,
    async ({ from, to }) => {
      const start = new Date(`${from}T00:00:00+05:30`);
      const end = new Date(new Date(`${to}T00:00:00+05:30`).getTime() + 86_400_000);
      if (isNaN(start) || isNaN(end) || end <= start) throw new ToolError("Use valid dates: from <= to, YYYY-MM-DD");
      const range = { createdAt: { gte: start, lt: end } };
      const live = { ...range, status: { notIn: DEAD_STATUSES } };
      const [agg, byStatus, byPay, orders, items, cities] = await Promise.all([
        db.order.aggregate({ where: live, _sum: { total: true, discount: true, shippingFee: true }, _count: true }),
        db.order.groupBy({ by: ["status"], where: range, _count: true, _sum: { total: true } }),
        db.order.groupBy({ by: ["paymentMethod"], where: live, _count: true, _sum: { total: true } }),
        db.order.findMany({ where: live, select: { createdAt: true, total: true } }),
        db.orderItem.groupBy({ by: ["sku", "name"], where: { order: live }, _sum: { quantity: true }, orderBy: { _sum: { quantity: "desc" } }, take: 10 }),
        db.order.groupBy({ by: ["city"], where: live, _count: true, _sum: { total: true }, orderBy: { _count: { city: "desc" } }, take: 10 }),
      ]);
      const days = {};
      for (const o of orders) {
        const k = new Date(o.createdAt.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);
        days[k] = days[k] || { orders: 0, revenue: 0 };
        days[k].orders++;
        days[k].revenue += o.total;
      }
      const revenue = agg._sum.total || 0;
      return {
        from,
        to,
        revenue,
        orders: agg._count,
        aov: agg._count ? Math.round(revenue / agg._count) : 0,
        discounts: agg._sum.discount || 0,
        shippingCollected: agg._sum.shippingFee || 0,
        byStatus: byStatus.map((s) => ({ status: s.status, orders: s._count, value: s._sum.total || 0 })),
        byPayment: byPay.map((s) => ({ method: s.paymentMethod, orders: s._count, revenue: s._sum.total || 0 })),
        byDay: days,
        topProducts: items.map((i) => ({ sku: i.sku, name: i.name, units: i._sum.quantity })),
        topCities: cities.map((c) => ({ city: c.city, orders: c._count, revenue: c._sum.total || 0 })),
      };
    },
  );

  tool(
    "search",
    "Search everything",
    "Quick search across orders (number, name, phone), products (name, SKU), customers (name, phone, email) and categories.",
    { q: z.string().min(1).describe("Search text") },
    R,
    async ({ q }) => {
      const ci = { contains: q, mode: "insensitive" };
      const [orders, products, customers, categories] = await Promise.all([
        db.order.findMany({ where: orderWhere({ q }), take: 8, orderBy: { createdAt: "desc" }, select: { id: true, orderNumber: true, serialNo: true, shippingName: true, total: true, status: true, createdAt: true } }),
        db.product.findMany({ where: { OR: [{ name: ci }, { sku: ci }, { slug: ci }] }, take: 8, select: { id: true, name: true, sku: true, slug: true, price: true, stock: true, status: true } }),
        db.customer.findMany({ where: { OR: [{ name: ci }, { phone: { contains: q.replace(/\D/g, "") || q } }, { email: ci }] }, take: 8, select: { id: true, name: true, phone: true, email: true, city: true } }),
        db.category.findMany({ where: { OR: [{ name: ci }, { slug: ci }] }, take: 8, select: { id: true, group: true, name: true, slug: true } }),
      ]);
      return { orders, products, customers, categories };
    },
  );

  /* ── orders ── */

  tool(
    "list_orders",
    "List orders",
    "Orders, newest first. Filter by status, payment method, date range or search text (order number, name, phone, email, S.No).",
    {
      status: z.enum(ORDER_STATUSES).optional(),
      payment: z.enum(["COD", "ONLINE"]).optional(),
      q: z.string().optional().describe("Order number, customer name, phone, email or S.No"),
      from: ISO.optional(),
      to: ISO.optional(),
      page,
      per: per(20),
    },
    R,
    async ({ status, payment, q, from, to, page: pg = 1, per: pp = 20 }) => {
      const where = orderWhere({ status, pm: payment, q });
      const range = {};
      if (from) range.gte = new Date(`${from}T00:00:00+05:30`);
      if (to) range.lt = new Date(new Date(`${to}T00:00:00+05:30`).getTime() + 86_400_000);
      if (from || to) where.AND = [...(where.AND || []), { createdAt: range }];
      const [rows, total] = await Promise.all([
        db.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (pg - 1) * pp, take: pp, include: { _count: { select: { items: true } } } }),
        db.order.count({ where }),
      ]);
      return { total, page: pg, pages: Math.max(1, Math.ceil(total / pp)), orders: rows.map(orderRow) };
    },
  );

  tool("get_order", "Get order", "Full order: customer, address, items, totals, payment, status timeline, shipment and EkomX state.", { order: orderRef }, R, async ({ order }) => {
    const { id } = await resolveOrder(order);
    const o = await db.order.findUnique({
      where: { id },
      include: {
        items: true,
        events: { orderBy: { createdAt: "asc" } },
        shipment: true,
        customer: { select: { id: true, name: true, phone: true, email: true, isBlocked: true, _count: { select: { orders: true } } } },
      },
    });
    return { ...o, items: o.items.map((i) => ({ ...i, image: abs(i.image) })) };
  });

  tool(
    "update_order",
    "Update order",
    "Change an order's status (PENDING→CONFIRMED→PACKED→SHIPPED→OUT_FOR_DELIVERY→DELIVERED, or CANCELLED / RETURN_REQUESTED / RETURNED), payment status, courier, tracking number or internal notes. Only valid status moves are allowed. Confirming may push the order to EkomX automatically if that is switched on.",
    {
      order: orderRef,
      status: z.enum(ORDER_STATUSES).optional(),
      note: z.string().max(500).optional().describe("Timeline note for the status change"),
      paymentStatus: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED"]).optional(),
      courier: z.string().max(60).optional(),
      trackingNumber: z.string().max(80).optional(),
      notes: z.string().max(2000).optional().describe("Internal notes (replaces existing)"),
    },
    W,
    async ({ order, ...body }) => {
      const o = await resolveOrder(order);
      const r = await api(user, "PATCH", `/orders/${o.id}`, body);
      return { updated: o.orderNumber, order: r.order ? orderRow(r.order) : r };
    },
  );

  tool(
    "bulk_update_orders",
    "Bulk update orders",
    `Set the same status on many orders at once (${BULK_STATUSES.join(", ")}). Orders that cannot move to that status are skipped and reported.`,
    { orders: z.array(z.string()).min(1).max(200).describe("Order numbers, #S.No or ids"), status: z.enum(BULK_STATUSES), note: z.string().max(500).optional() },
    W,
    async ({ orders, status, note }) => {
      const ids = [];
      for (const r of orders) ids.push((await resolveOrder(r)).id);
      return api(user, "POST", "/orders/bulk", { ids, status, note });
    },
  );

  /* ── EkomX (shipping / fulfilment) ── */

  tool("ekomx_status", "EkomX status", "EkomX connection and sync settings (auto-push, push trigger, last sync), plus orders failing to push.", {}, R, async () => {
    const [cfg, token, failing] = await Promise.all([
      getEkomxConfig(),
      tokenStatus().catch(() => null),
      db.order.findMany({ where: { ekomxPushError: { not: null }, ekomxOrderId: null }, take: 20, orderBy: { createdAt: "desc" }, select: { orderNumber: true, serialNo: true, status: true, ekomxPushError: true, ekomxPushAttempts: true } }),
    ]);
    return { connected: Boolean(token && !token.unreadable), tokenLast4: token?.last4, config: cfg, failingPushes: failing };
  });

  tool(
    "ekomx_order",
    "EkomX order action",
    "Send an order to EkomX now (push), cancel its EkomX order (cancel), link it to an existing EkomX order id (link) or remove the link (unlink).",
    { action: z.enum(["push", "cancel", "link", "unlink"]), order: orderRef, ekomxId: z.number().int().positive().optional().describe("Needed for link") },
    { ...W, openWorldHint: true },
    async ({ action, order, ekomxId }) => {
      const o = await resolveOrder(order);
      if (action === "link" && !ekomxId) throw new ToolError("ekomxId is required for link");
      return api(user, "POST", "/integrations/ekomx/orders", { action, order: o.id, ...(action === "link" ? { ekomxId } : {}) });
    },
  );

  tool(
    "ekomx_sync",
    "EkomX sync now",
    "Pull latest order/shipment statuses from EkomX (full=true re-reads 30 days). products=true also syncs stock/prices. ADMIN only.",
    { full: z.boolean().optional(), products: z.boolean().optional() },
    { ...W, openWorldHint: true },
    async (b) => api(user, "POST", "/integrations/ekomx/sync", b),
  );

  /* ── products ── */

  tool(
    "list_products",
    "List products",
    "Products with price, MRP, stock, status and categories. Filter by text, status, category slug, stock level or flags.",
    {
      q: z.string().optional().describe("Name, SKU, slug, colour or tag"),
      status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).optional(),
      category: z.string().optional().describe("Any category slug"),
      stock: z.enum(["out", "low", "in"]).optional(),
      flag: z.enum(["featured", "ai", "noimage", "noseo"]).optional(),
      sort: z.enum(Object.keys(PRODUCT_SORTS)).optional(),
      page,
      per: per(25),
    },
    R,
    async (a) => {
      const r = await listProducts(Object.fromEntries(Object.entries(a).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)])), { per: a.per || 25 });
      return { ...r, items: r.items.map((p) => ({ ...p, image: abs(p.image), url: siteUrl(`/product/${p.slug}`) })) };
    },
  );

  tool("get_product", "Get product", "Every field of one product, including description, images, categories, SEO and sales counters.", { product: productRef }, R, async ({ product }) => {
    const { id } = await resolveProduct(product);
    const p = await db.product.findUnique({ where: { id }, include: { images: { orderBy: { position: "asc" } }, _count: { select: { reviews: true, orderItems: true } } } });
    return { ...p, url: siteUrl(`/product/${p.slug}`), images: p.images.map((i) => ({ url: abs(i.url), alt: i.alt })) };
  });

  tool(
    "create_product",
    "Create product",
    "Create a saree. name and price are required. Categories must be existing slugs (list_categories). image_urls are downloaded into the store. New products are DRAFT unless status ACTIVE is given (publishing needs a photo).",
    { ...productFields, name: z.string().min(2), price: z.number().int().min(1), image_urls: z.array(z.string()).max(20).optional().describe("Public image URLs to download") },
    W,
    async ({ image_urls, ...fields }) => {
      const images = await importImages(image_urls);
      const r = await api(user, "POST", "/products", { ...fields, images });
      const p = r.product || r;
      return { created: { id: p.id, name: p.name, sku: p.sku, slug: p.slug, status: p.status, url: siteUrl(`/product/${p.slug}`) } };
    },
  );

  tool(
    "update_product",
    "Update product",
    "Change any product fields (only the fields you pass change). Use add_image_urls to append photos, remove_image_urls to drop some, or replace_images=true with add_image_urls to replace all.",
    {
      product: productRef,
      ...productFields,
      add_image_urls: z.array(z.string()).max(20).optional(),
      remove_image_urls: z.array(z.string()).max(20).optional(),
      replace_images: z.boolean().optional(),
    },
    W,
    async ({ product, add_image_urls, remove_image_urls, replace_images, ...patch }) => {
      const { id } = await resolveProduct(product);
      const cur = await db.product.findUnique({ where: { id }, include: { images: { orderBy: { position: "asc" } } } });
      const drop = new Set((remove_image_urls || []).map((u) => u.replace(siteUrl(""), "")));
      let images = replace_images ? [] : cur.images.filter((i) => !drop.has(i.url) && !drop.has(abs(i.url)));
      images = images.map(({ url, alt, width, height, blurData, aiImage }) => ({ url, alt, width, height, blurData, aiImage }));
      if (add_image_urls?.length) images.push(...(await importImages(add_image_urls)));
      const { id: _i, images: _im, createdAt, updatedAt, ratingAvg, ratingCount, soldCount, viewCount, ...base } = cur;
      const defined = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined));
      const r = await api(user, "PUT", `/products/${id}`, { ...base, ...defined, images });
      const p = r.product || r;
      return { updated: { id: p.id, name: p.name, sku: p.sku, slug: p.slug, price: p.price, mrp: p.mrp, stock: p.stock, status: p.status, images: images.length } };
    },
  );

  tool(
    "adjust_stock",
    "Adjust stock",
    "Set stock to an exact number, or add/subtract with delta (e.g. -1 after an offline sale). Can also set the low-stock alert level.",
    { product: productRef, stock: z.number().int().min(0).optional(), delta: z.number().int().optional(), lowStockAt: z.number().int().min(0).optional() },
    W,
    async ({ product, ...b }) => {
      const { id } = await resolveProduct(product);
      return api(user, "PATCH", "/inventory", { id, ...b });
    },
  );

  tool(
    "duplicate_product",
    "Duplicate product",
    "Copy a product as a new DRAFT (handy for colour variants), then edit it with update_product.",
    { product: productRef },
    W,
    async ({ product }) => {
      const { id } = await resolveProduct(product);
      return api(user, "POST", `/products/${id}/duplicate`, {});
    },
  );

  tool(
    "delete_product",
    "Delete product",
    "Delete a product. If it has orders it is archived instead (hidden from the shop). ADMIN only.",
    { product: productRef },
    D,
    async ({ product }) => {
      const p = await resolveProduct(product);
      return { product: p.name, ...(await api(user, "DELETE", `/products/${p.id}`)) };
    },
  );

  tool(
    "bulk_products",
    "Bulk product action",
    "Apply one action to many products: publish, draft, archive, delete, feature, unfeature, cod, nocod, addcat/removecat (collection slug in category), price (value = % change, e.g. -10 or 15, round 9/99/10/none), seo (AI SEO).",
    {
      products: z.array(z.string()).min(1).max(500).describe("Product ids, slugs or SKUs"),
      action: z.enum(["publish", "draft", "archive", "delete", "feature", "unfeature", "cod", "nocod", "addcat", "removecat", "price", "seo"]),
      value: z.number().optional(),
      category: z.string().optional(),
      round: z.enum(["none", "9", "99", "10"]).optional(),
    },
    D,
    async ({ products, ...b }) => {
      const ids = [];
      for (const r of products) ids.push((await resolveProduct(r)).id);
      return api(user, "POST", "/products/bulk", { ids, ...b });
    },
  );

  /* ── categories ── */

  tool(
    "list_categories",
    "List categories",
    "All categories grouped by group (type, material, occasion, colour, collection) with slug, active flag and product count.",
    { group: z.string().optional() },
    R,
    async ({ group }) => {
      const rows = await db.category.findMany({ where: group ? { group } : {}, orderBy: [{ group: "asc" }, { sortOrder: "asc" }] });
      const counts = {};
      await Promise.all(
        rows.map(async (c) => {
          const f = c.group === "colour" ? { colour: c.slug } : ["type", "material", "occasion", "collection"].includes(c.group) ? { [c.group]: { has: c.slug } } : null;
          counts[c.id] = f ? await db.product.count({ where: { ...f, status: "ACTIVE" } }) : null;
        }),
      );
      const out = {};
      for (const c of rows) (out[c.group] ||= []).push({ id: c.id, name: c.name, slug: c.slug, section: c.section, active: c.isActive, featured: c.featured, liveProducts: counts[c.id], image: abs(c.image) });
      return out;
    },
  );

  const catFields = {
    section: z.string().optional().describe("Menu section heading, e.g. 'Silk'"),
    name: z.string().optional(),
    slug: z.string().optional(),
    native: z.string().optional(),
    blurb: z.string().optional(),
    image_url: z.string().optional().describe("Public image URL to download"),
    hex: z.string().optional(),
    featured: z.boolean().optional(),
    isActive: z.boolean().optional(),
    sortOrder: z.number().int().optional(),
    seoTitle: z.string().optional(),
    seoDesc: z.string().optional(),
  };

  tool(
    "create_category",
    "Create category",
    "Add a category to a group (type, material, occasion, colour, collection).",
    { group: z.string(), ...catFields, name: z.string(), section: z.string() },
    W,
    async ({ image_url, ...b }) => {
      const image = image_url ? (await importImages([image_url], "categories"))[0].url : undefined;
      return api(user, "POST", "/categories", { ...b, ...(image ? { image } : {}) });
    },
  );

  tool("update_category", "Update category", "Change a category. Renaming the slug moves products to the new slug.", { category: z.string().describe("Category id or slug"), ...catFields }, W, async ({ category, image_url, ...b }) => {
    const c = await resolveCategory(category);
    const image = image_url ? (await importImages([image_url], "categories"))[0].url : undefined;
    const defined = Object.fromEntries(Object.entries(b).filter(([, v]) => v !== undefined));
    return api(user, "PATCH", `/categories/${c.id}`, { ...defined, ...(image ? { image } : {}) });
  });

  tool("delete_category", "Delete category", "Delete a category (removed from its products). ADMIN only.", { category: z.string() }, D, async ({ category }) => {
    const c = await resolveCategory(category);
    return api(user, "DELETE", `/categories/${c.id}`);
  });

  /* ── coupons ── */

  tool("list_coupons", "List coupons", "All coupon codes with type, value, limits, usage and dates.", {}, R, async () => db.coupon.findMany({ orderBy: { createdAt: "desc" } }));

  const couponFields = {
    description: z.string().optional(),
    type: z.enum(["PERCENT", "FLAT"]).optional(),
    value: z.number().int().min(1).optional().describe("Percent (1-90) or ₹ amount"),
    minOrder: z.number().int().min(0).optional(),
    maxDiscount: z.number().int().nullable().optional(),
    usageLimit: z.number().int().nullable().optional(),
    startsAt: z.string().nullable().optional().describe("ISO date/time"),
    endsAt: z.string().nullable().optional(),
    isActive: z.boolean().optional(),
  };

  tool("create_coupon", "Create coupon", "Create a coupon code.", { code: z.string().min(3), ...couponFields, type: z.enum(["PERCENT", "FLAT"]), value: z.number().int().min(1) }, W, async (b) =>
    api(user, "POST", "/coupons", { ...b, code: b.code.toUpperCase() }),
  );

  tool("update_coupon", "Update coupon", "Change a coupon (e.g. deactivate, extend end date).", { coupon: z.string().describe("Code or id"), code: z.string().optional(), ...couponFields }, W, async ({ coupon, ...b }) => {
    const c = await resolveCoupon(coupon);
    const defined = Object.fromEntries(Object.entries(b).filter(([, v]) => v !== undefined));
    if (defined.code) defined.code = defined.code.toUpperCase();
    return api(user, "PATCH", `/coupons/${c.id}`, defined);
  });

  tool("delete_coupon", "Delete coupon", "Delete a coupon code.", { coupon: z.string() }, D, async ({ coupon }) => {
    const c = await resolveCoupon(coupon);
    return api(user, "DELETE", `/coupons/${c.id}`);
  });

  /* ── customers & team ── */

  tool(
    "list_customers",
    "List customers",
    "Shoppers with order count and total spent. Search by name, phone, email or city.",
    { q: z.string().optional(), blocked: z.boolean().optional(), page, per: per(25) },
    R,
    async ({ q, blocked, page: pg = 1, per: pp = 25 }) => {
      const ci = q ? { contains: q, mode: "insensitive" } : null;
      const where = {
        ...(blocked !== undefined ? { isBlocked: blocked } : {}),
        ...(ci ? { OR: [{ name: ci }, { email: ci }, { city: ci }, ...(q.replace(/\D/g, "").length >= 4 ? [{ phone: { contains: q.replace(/\D/g, "").slice(-10) } }] : [])] } : {}),
      };
      const [rows, total] = await Promise.all([
        db.customer.findMany({ where, orderBy: { createdAt: "desc" }, skip: (pg - 1) * pp, take: pp, include: { _count: { select: { orders: true } } } }),
        db.customer.count({ where }),
      ]);
      const spent = await db.order.groupBy({ by: ["customerId"], where: { customerId: { in: rows.map((r) => r.id) }, status: { notIn: DEAD_STATUSES } }, _sum: { total: true } });
      const s = Object.fromEntries(spent.map((x) => [x.customerId, x._sum.total || 0]));
      return {
        total,
        page: pg,
        pages: Math.max(1, Math.ceil(total / pp)),
        customers: rows.map((c) => ({ id: c.id, name: c.name, phone: c.phone, email: c.email, city: c.city, state: c.state, orders: c._count.orders, spent: s[c.id] || 0, blocked: c.isBlocked, notes: c.notes, since: c.createdAt })),
      };
    },
  );

  tool("get_customer", "Get customer", "One shopper with all their orders and reviews.", { customer: z.string().describe("Customer id or phone") }, R, async ({ customer }) => {
    const digits = customer.replace(/\D/g, "");
    const c = await db.customer.findFirst({
      where: { OR: [{ id: customer }, ...(digits.length >= 10 ? [{ phone: { endsWith: digits.slice(-10) } }] : [])] },
      include: { orders: { orderBy: { createdAt: "desc" }, take: 50, include: { _count: { select: { items: true } } } }, reviews: { take: 20, orderBy: { createdAt: "desc" } } },
    });
    if (!c) throw new ToolError("Customer not found", 404);
    return { ...c, orders: c.orders.map(orderRow) };
  });

  tool(
    "update_customer",
    "Update customer / team member",
    "Block or unblock a shopper and edit their notes. For team members (ADMIN only): block or change role.",
    { id: z.string(), isBlocked: z.boolean().optional(), notes: z.string().max(2000).optional(), role: z.enum(["STAFF", "ADMIN"]).optional() },
    W,
    async ({ id, ...b }) => api(user, "PATCH", `/customers/${id}`, b),
  );

  tool("list_team", "List team", "Admin panel accounts (ADMIN / STAFF) with last sign-in.", {}, R, async () =>
    db.user.findMany({ orderBy: { createdAt: "asc" }, select: { id: true, name: true, email: true, role: true, isBlocked: true, lastLoginAt: true, createdAt: true } }),
  );

  /* ── reviews ── */

  tool(
    "list_reviews",
    "List reviews",
    "Product reviews, newest first. Filter by status or rating.",
    { status: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(), rating: z.number().int().min(1).max(5).optional(), product: productRef.optional(), page, per: per(25) },
    R,
    async ({ status, rating, product, page: pg = 1, per: pp = 25 }) => {
      const where = { ...(status ? { status } : {}), ...(rating ? { rating } : {}), ...(product ? { productId: (await resolveProduct(product)).id } : {}) };
      const [rows, total] = await Promise.all([
        db.review.findMany({ where, orderBy: { createdAt: "desc" }, skip: (pg - 1) * pp, take: pp, include: { product: { select: { name: true, sku: true } } } }),
        db.review.count({ where }),
      ]);
      return { total, page: pg, reviews: rows.map((r) => ({ id: r.id, product: r.product?.name, sku: r.product?.sku, name: r.name, city: r.city, rating: r.rating, title: r.title, body: r.body, status: r.status, featured: r.featured, verified: r.verified, sentiment: r.sentiment, date: r.createdAt })) };
    },
  );

  tool(
    "moderate_reviews",
    "Moderate reviews",
    "Approve, reject, set back to pending or delete one or more reviews. Use featured to pin a review on the product page.",
    { ids: z.array(z.string()).min(1).max(200), action: z.enum(["APPROVED", "REJECTED", "PENDING", "DELETE"]).optional(), featured: z.boolean().optional() },
    D,
    async ({ ids, action, featured }) => {
      if (!action && featured === undefined) throw new ToolError("Give action and/or featured");
      const res = {};
      if (action) res.bulk = await api(user, "POST", "/reviews/bulk", { ids, action });
      if (featured !== undefined && action !== "DELETE") for (const id of ids) await api(user, "PATCH", `/reviews/${id}`, { featured });
      return { ok: true, ...res };
    },
  );

  /* ── messages & newsletter ── */

  tool(
    "list_messages",
    "List contact messages",
    "Messages from the contact form.",
    { unread: z.boolean().optional(), q: z.string().optional(), page, per: per(25) },
    R,
    async ({ unread, q, page: pg = 1, per: pp = 25 }) => {
      const ci = q ? { contains: q, mode: "insensitive" } : null;
      const where = { ...(unread ? { isRead: false } : {}), ...(ci ? { OR: [{ name: ci }, { email: ci }, { phone: ci }, { message: ci }] } : {}) };
      const [rows, total, unreadCount] = await Promise.all([
        db.contactMessage.findMany({ where, orderBy: { createdAt: "desc" }, skip: (pg - 1) * pp, take: pp }),
        db.contactMessage.count({ where }),
        db.contactMessage.count({ where: { isRead: false } }),
      ]);
      return { total, unread: unreadCount, page: pg, messages: rows };
    },
  );

  tool("mark_message", "Mark message read/unread", "Mark a contact message read or unread.", { id: z.string(), isRead: z.boolean() }, W, async ({ id, isRead }) => api(user, "PATCH", `/messages/${id}`, { isRead }));

  tool("delete_message", "Delete message", "Delete a contact message.", { id: z.string() }, D, async ({ id }) => api(user, "DELETE", `/messages/${id}`));

  tool("list_newsletter", "Newsletter subscribers", "Newsletter sign-ups, newest first.", { page, per: per(50) }, R, async ({ page: pg = 1, per: pp = 50 }) => {
    const [rows, total] = await Promise.all([db.newsletter.findMany({ orderBy: { createdAt: "desc" }, skip: (pg - 1) * pp, take: pp }), db.newsletter.count()]);
    return { total, page: pg, subscribers: rows };
  });

  /* ── banners ── */

  tool("list_banners", "List banners", "Home page hero slides and banners with placement, schedule and status.", {}, R, async () => {
    const rows = await db.banner.findMany({ orderBy: [{ placement: "asc" }, { sortOrder: "asc" }] });
    return rows.map((b) => ({ ...b, image: abs(b.image) }));
  });

  const bannerFields = {
    title: z.string().optional(),
    subtitle: z.string().nullable().optional(),
    eyebrow: z.string().nullable().optional(),
    alt: z.string().nullable().optional(),
    image_url: z.string().optional().describe("Public image URL to download"),
    ctaLabel: z.string().nullable().optional(),
    ctaHref: z.string().nullable().optional().describe("Starts with / or https://"),
    badge: z.string().nullable().optional(),
    layout: z.string().optional(),
    theme: z.string().optional(),
    productId: z.string().nullable().optional(),
    placement: z.string().optional(),
    startsAt: z.string().nullable().optional(),
    endsAt: z.string().nullable().optional(),
    isActive: z.boolean().optional(),
    sortOrder: z.number().int().optional(),
  };

  tool("create_banner", "Create banner", "Add a hero slide / banner. Use list_banners to see valid layouts, themes and placements in use.", { ...bannerFields, title: z.string() }, W, async ({ image_url, ...b }) => {
    const image = image_url ? (await importImages([image_url], "banners"))[0].url : undefined;
    return api(user, "POST", "/banners", { ...b, ...(image ? { image } : {}) });
  });

  tool("update_banner", "Update banner", "Change a banner (text, image, link, schedule, active).", { id: z.string(), ...bannerFields }, W, async ({ id, image_url, ...b }) => {
    const image = image_url ? (await importImages([image_url], "banners"))[0].url : undefined;
    const defined = Object.fromEntries(Object.entries(b).filter(([, v]) => v !== undefined));
    return api(user, "PATCH", `/banners/${id}`, { ...defined, ...(image ? { image } : {}) });
  });

  tool("delete_banner", "Delete banner", "Delete a banner.", { id: z.string() }, D, async ({ id }) => api(user, "DELETE", `/banners/${id}`));

  /* ── settings ── */

  tool("get_settings", "Get settings", "Store settings: store (name, contact, socials), shipping, payment (COD), seo, home (announcements), ai.", {}, R, async () => {
    const s = await getSettingsFresh();
    return Object.fromEntries(SETTINGS_GROUPS.map((k) => [k, s[k]]));
  });

  tool(
    "update_settings",
    "Update settings",
    `Change fields in one settings group (${SETTINGS_GROUPS.join(", ")}). Only the fields given change. ADMIN only.`,
    { group: z.enum(SETTINGS_GROUPS), values: z.record(z.string(), z.any()).describe('e.g. {"phone":"+91 9…","facebook":"https://facebook.com/…"}') },
    W,
    async ({ group, values }) => api(user, "PUT", "/settings", { key: group, value: values }),
  );
}
