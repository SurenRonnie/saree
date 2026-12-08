import { db } from "@/lib/db";
import { ok } from "@/lib/api";
import { adminRoute } from "@/lib/admin-api";
import { bannerProduct } from "@/lib/admin-banners";

/** GET ?q= → up to 12 products for the banner "featured saree" picker. */
export const GET = adminRoute(async (req) => {
  const q = (new URL(req.url).searchParams.get("q") || "").trim().slice(0, 80);
  const rows = await db.product.findMany({
    where: q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }, { color: { contains: q, mode: "insensitive" } }] } : { status: "ACTIVE" },
    orderBy: q ? { name: "asc" } : { soldCount: "desc" },
    take: 12,
    select: {
      id: true, name: true, slug: true, sku: true, price: true, mrp: true, status: true, color: true, fabricType: true,
      images: { take: 1, orderBy: { position: "asc" }, select: { url: true } },
    },
  });
  return ok({ products: rows.map(bannerProduct) });
});
