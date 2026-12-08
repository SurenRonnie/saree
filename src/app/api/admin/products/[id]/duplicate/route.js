import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { ok, HttpError } from "@/lib/api";
import { adminRoute, revalidateCatalog } from "@/lib/admin-api";
import { uniqueSlug, generateSku } from "@/lib/admin-products";

export const POST = adminRoute(async (req, { params }) => {
  const src = await db.product.findUnique({ where: { id: params.id }, include: { images: { orderBy: { position: "asc" } } } });
  if (!src) throw new HttpError(404, "Product not found");
  // strip identity, counters and relations from the copy
  const { id, createdAt, updatedAt, images, slug, sku, ratingAvg, ratingCount, soldCount, viewCount, fabric, ...rest } = src;
  const name = `${src.name} (Copy)`;
  const product = await db.product.create({
    data: {
      ...rest,
      name,
      slug: await uniqueSlug(name),
      sku: await generateSku(),
      status: "DRAFT",
      isFeatured: false,
      fabric: fabric ?? Prisma.DbNull,
      images: { create: images.map(({ url, alt, width, height, blurData, position }) => ({ url, alt, width, height, blurData, position })) },
    },
    select: { id: true, slug: true },
  });
  revalidateCatalog();
  return ok({ product }, { status: 201 });
});
