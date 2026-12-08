import { z } from "zod";
import { handle, ok, HttpError, rateLimit, clientIp } from "@/lib/api";
import { cancelOrder, getOrderForViewer } from "@/lib/orders";
import { revalidateCatalog } from "@/lib/admin-api";

const schema = z.object({ token: z.string().min(10).max(64) });

/** POST /api/orders/{orderNumber}/cancel { token } — the shopper cancels while PENDING/CONFIRMED. */
export const POST = handle(async (req, { params }) => {
  rateLimit(`cancel:${clientIp(req)}`, 10, 60_000);
  const { orderNumber } = await params;
  const { token } = schema.parse(await req.json());
  const order = await getOrderForViewer(orderNumber, token);
  if (!order) throw new HttpError(404, "Order not found");
  await cancelOrder(order.id, "Cancelled by customer");
  revalidateCatalog();
  return ok({ ok: true, status: "CANCELLED" });
});
