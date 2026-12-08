import { z } from "zod";
import { db } from "@/lib/db";
import { ok } from "@/lib/api";
import { adminRoute, readJson, revalidateCatalog, HttpError } from "@/lib/admin-api";
import { recomputeRating } from "@/lib/admin-reviews";

const schema = z
  .object({ status: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(), featured: z.boolean().optional() })
  .refine((b) => b.status !== undefined || b.featured !== undefined, "Nothing to update");

export const PATCH = adminRoute(async (req, { params }) => {
  const { status, featured } = await readJson(req, schema);
  const data = { ...(status && { status }), ...(featured !== undefined && { featured }) };
  if (status && status !== "APPROVED") data.featured = false; // only approved reviews can be on the homepage
  const review = await db.review.update({ where: { id: params.id }, data, select: { id: true, status: true, featured: true, productId: true } });
  if (status) await recomputeRating([review.productId]);
  else revalidateCatalog();
  return ok({ review });
});

export const DELETE = adminRoute(
  async (req, { params }) => {
    const review = await db.review.findUnique({ where: { id: params.id }, select: { id: true, productId: true } });
    if (!review) throw new HttpError(404, "Review not found");
    await db.review.delete({ where: { id: review.id } });
    await recomputeRating([review.productId]);
    return ok({ ok: true });
  },
  { role: "ADMIN" }
);
