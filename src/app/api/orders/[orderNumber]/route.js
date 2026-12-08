import { handle, ok, HttpError, rateLimit, clientIp } from "@/lib/api";
import { CANCELLABLE, getOrderForViewer, timelineFromEvents } from "@/lib/orders";
import { ORDER_STATUS_LABEL } from "@/lib/utils";

/** GET /api/orders/{orderNumber}?token= — order confirmation / status for the shopper who placed it. */
export const GET = handle(async (req, { params }) => {
  rateLimit(`order-view:${clientIp(req)}`, 30, 60_000);
  const { orderNumber } = await params;
  const o = await getOrderForViewer(orderNumber, req.nextUrl.searchParams.get("token"));
  if (!o) throw new HttpError(404, "Order not found");
  return ok({
    orderNumber: o.orderNumber,
    status: o.status,
    statusLabel: ORDER_STATUS_LABEL[o.status],
    canCancel: CANCELLABLE.includes(o.status),
    placedAt: o.createdAt,
    name: o.shippingName,
    phone: o.phone,
    email: o.email,
    address: [o.line1, o.line2, o.landmark, `${o.city}, ${o.state} ${o.pincode}`].filter(Boolean).join(", "),
    city: o.city,
    pincode: o.pincode,
    items: o.items.map((i) => ({ name: i.name, slug: i.product?.slug || null, image: i.image, color: i.color, blouse: i.blouse, price: i.price, quantity: i.quantity })),
    totals: { subtotal: o.subtotal, discount: o.discount, shipping: o.shippingFee, cod: o.codFee, total: o.total, coupon: o.couponCode },
    payment: "Cash on Delivery",
    courier: o.courier,
    trackingNumber: o.trackingNumber,
    timeline: timelineFromEvents(o.events),
  });
});
