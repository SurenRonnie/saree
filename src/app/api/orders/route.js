import { after } from "next/server";
import { db } from "@/lib/db";
import { handle, ok, HttpError, rateLimit, clientIp } from "@/lib/api";
import { checkoutSchema } from "@/lib/validators";
import { getSettingsFresh } from "@/lib/settings";
import { computeTotals } from "@/lib/pricing";
import { generateOrderNumber, formatINR } from "@/lib/utils";
import { orderToken } from "@/lib/order-token";
import { findValidCoupon, isServiceable, scoreCodRisk } from "@/lib/orders";
import { revalidateCatalog } from "@/lib/admin-api";

/**
 * POST /api/orders — Cash on Delivery checkout.
 * body: { name, phone, email?, line1, line2?, landmark?, pincode, city, state, couponCode?, notes?, items:[{slug, quantity, blouse?}] }
 * → 201 { orderNumber, token, total }
 * Prices, stock, coupon and fees are always recomputed here from the database.
 */
export const POST = handle(async (req) => {
  rateLimit(`orders:${clientIp(req)}`, 5, 60_000);
  const input = checkoutSchema.parse(await req.json());
  const settings = await getSettingsFresh();
  const { payment, shipping } = settings;

  if (!payment.codEnabled) throw new HttpError(400, "Cash on Delivery is temporarily unavailable. Please call or WhatsApp us to order.");
  if (!isServiceable(input.pincode, shipping)) throw new HttpError(400, "We don't deliver to this pincode yet. Please try another address.");

  const blocked = await db.customer.findUnique({ where: { phone: input.phone }, select: { isBlocked: true } });
  if (blocked?.isBlocked) throw new HttpError(403, "We couldn't place this order. Please contact customer care.");

  // merge duplicate lines, then load authoritative product data
  const want = new Map();
  for (const it of input.items) {
    const cur = want.get(it.slug) || { quantity: 0, blouse: it.blouse || null };
    want.set(it.slug, { ...cur, quantity: Math.min(5, cur.quantity + it.quantity) });
  }
  const products = await db.product.findMany({
    where: { slug: { in: [...want.keys()] } },
    select: {
      id: true, slug: true, name: true, sku: true, price: true, mrp: true, stock: true, status: true, codAvailable: true, color: true,
      images: { select: { url: true }, orderBy: { position: "asc" }, take: 1 },
    },
  });
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const lines = [];
  for (const [slug, { quantity, blouse }] of want) {
    const p = bySlug.get(slug);
    if (!p || p.status !== "ACTIVE") throw new HttpError(409, "A saree in your bag is no longer available. Please review your bag.");
    if (p.stock < quantity) throw new HttpError(409, p.stock > 0 ? `Only ${p.stock} left of ${p.name}. Please update the quantity.` : `${p.name} just sold out.`);
    if (!p.codAvailable) throw new HttpError(400, `${p.name} isn't eligible for Cash on Delivery.`);
    lines.push({ product: p, quantity, blouse, price: p.price, mrp: p.mrp });
  }

  const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
  const coupon = input.couponCode ? await findValidCoupon(input.couponCode, subtotal) : null;
  const totals = computeTotals({ items: lines, coupon, shipping, payment, method: "COD" });
  if (payment.codMaxOrder && totals.total > payment.codMaxOrder)
    throw new HttpError(400, `Cash on Delivery is available on orders up to ${formatINR(payment.codMaxOrder)}. Please call us to complete this order.`);

  let order;
  for (let attempt = 0; attempt < 3 && !order; attempt++) {
    const orderNumber = generateOrderNumber();
    try {
      order = await db.$transaction(async (tx) => {
        for (const l of lines) {
          const r = await tx.product.updateMany({
            where: { id: l.product.id, status: "ACTIVE", stock: { gte: l.quantity } },
            data: { stock: { decrement: l.quantity }, soldCount: { increment: l.quantity } },
          });
          if (r.count === 0) throw new HttpError(409, `${l.product.name} just sold out or has limited stock. Please review your bag.`);
        }
        if (coupon) {
          const r = await tx.coupon.updateMany({
            where: { id: coupon.id, isActive: true, ...(coupon.usageLimit != null && { usedCount: { lt: coupon.usageLimit } }) },
            data: { usedCount: { increment: 1 } },
          });
          if (r.count === 0) throw new HttpError(409, "This coupon was just used up. Please remove it and try again.");
        }
        const customer = await tx.customer.upsert({
          where: { phone: input.phone },
          update: { name: input.name, email: input.email ?? undefined, city: input.city, state: input.state },
          create: { phone: input.phone, name: input.name, email: input.email, city: input.city, state: input.state },
          select: { id: true },
        });
        return tx.order.create({
          data: {
            orderNumber,
            customerId: customer.id,
            email: input.email,
            phone: input.phone,
            shippingName: input.name,
            line1: input.line1,
            line2: input.line2,
            landmark: input.landmark,
            city: input.city,
            state: input.state,
            pincode: input.pincode,
            subtotal: totals.subtotal,
            discount: totals.discount,
            shippingFee: totals.shippingFee,
            codFee: totals.codFee,
            total: totals.total,
            couponCode: coupon?.code ?? null,
            paymentMethod: "COD",
            paymentStatus: "PENDING",
            notes: input.notes,
            items: {
              create: lines.map((l) => ({
                productId: l.product.id,
                name: l.product.name,
                sku: l.product.sku,
                color: l.product.color,
                blouse: l.blouse,
                image: l.product.images[0]?.url ?? null,
                price: l.price,
                quantity: l.quantity,
              })),
            },
            events: { create: { status: "PENDING", note: "Order placed · Cash on Delivery" } },
          },
          select: { id: true, orderNumber: true, total: true },
        });
      });
    } catch (e) {
      if (e?.code === "P2002" && String(e?.meta?.target || "").includes("orderNumber")) continue; // retry on number collision
      throw e;
    }
  }
  if (!order) throw new HttpError(500, "Could not place the order. Please try again.");

  revalidateCatalog(); // stock and best-seller counts changed
  if (settings.ai?.codRiskScoring) after(() => scoreCodRisk(order.id));

  return ok({ orderNumber: order.orderNumber, token: orderToken(order.orderNumber), total: order.total }, { status: 201 });
});
