import { after } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { handle, ok, fail, rateLimit, clientIp } from "@/lib/api";
import { getSettings } from "@/lib/settings";

const strip = (s) =>
  String(s || "")
    .replace(/<[^>]*>/g, "")
    .trim();

const schema = z.object({
  productId: z.string().min(1).max(40),
  name: z.string().transform(strip).pipe(z.string().min(2, "Please enter your name").max(60)),
  city: z
    .string()
    .optional()
    .nullable()
    .transform((v) => (v ? strip(v).slice(0, 60) : null)),
  phone: z
    .string()
    .optional()
    .nullable()
    .transform((v) => String(v || "").replace(/\D/g, "").slice(-10) || null),
  rating: z.coerce.number().int().min(1, "Choose a rating").max(5),
  title: z
    .string()
    .optional()
    .nullable()
    .transform((v) => (v ? strip(v).slice(0, 100) : null)),
  body: z.string().transform(strip).pipe(z.string().min(10, "Review must be at least 10 characters").max(2000)),
  website: z.string().optional().nullable(), // honeypot
});

/**
 * POST /api/reviews { productId, name, city?, phone?, rating, title?, body } → creates a PENDING review.
 * A phone that has a delivered order containing this saree marks the review "Verified buyer".
 */
export const POST = handle(async (req) => {
  const ip = clientIp(req);
  rateLimit(`review:${ip}`, 5, 10 * 60_000);
  const data = schema.parse(await req.json());
  if (data.website) return ok({ ok: true, status: "PENDING" }); // silently drop bots

  const product = await db.product.findFirst({ where: { id: data.productId, status: "ACTIVE" }, select: { id: true } });
  if (!product) return fail("Product not found", 404);

  let customerId = null;
  let verified = false;
  if (data.phone?.length === 10) {
    rateLimit(`review-phone:${data.phone}:${product.id}`, 2, 24 * 60 * 60_000);
    const bought = await db.orderItem.findFirst({
      where: { productId: product.id, order: { phone: data.phone, status: "DELIVERED" } },
      select: { order: { select: { customerId: true } } },
    });
    verified = !!bought;
    customerId = bought?.order.customerId || null;
  }

  const review = await db.review.create({
    data: { productId: product.id, customerId, name: data.name, city: data.city, rating: data.rating, title: data.title, body: data.body, status: "PENDING", verified },
    select: { id: true, status: true },
  });

  // optional AI moderation (Settings → AI): classifies and auto-approves clean reviews
  const settings = await getSettings();
  if (settings.ai?.autoReviewModeration) {
    after(async () => {
      try {
        const { classifyAndModerate } = await import("@/lib/admin-reviews");
        await classifyAndModerate({ ids: [review.id] });
      } catch (e) {
        console.error("[reviews] moderation", e?.message);
      }
    });
  }
  return ok({ ok: true, id: review.id, status: review.status }, { status: 201 });
});

/** GET /api/reviews?productId= → approved reviews (newest first) + rating distribution. */
export const GET = handle(async (req) => {
  const productId = new URL(req.url).searchParams.get("productId") || "";
  if (!productId || productId.length > 40) return fail("productId is required", 400);
  const where = { productId, status: "APPROVED" };
  const [reviews, dist] = await Promise.all([
    db.review.findMany({ where, orderBy: [{ verified: "desc" }, { createdAt: "desc" }], take: 30, select: { id: true, name: true, city: true, rating: true, title: true, body: true, verified: true, createdAt: true } }),
    db.review.groupBy({ by: ["rating"], where, _count: { _all: true } }),
  ]);
  const counts = Object.fromEntries([5, 4, 3, 2, 1].map((r) => [r, dist.find((d) => d.rating === r)?._count._all || 0]));
  return ok({ reviews, counts, total: Object.values(counts).reduce((a, b) => a + b, 0) }, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } });
});
