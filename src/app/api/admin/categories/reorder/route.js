import { z } from "zod";
import { db } from "@/lib/db";
import { ok } from "@/lib/api";
import { adminRoute, readJson, revalidateCatalog } from "@/lib/admin-api";

const schema = z.object({ ids: z.array(z.string().min(1)).min(1).max(500) });

/** POST { ids } — sets sortOrder to the given order (one group at a time). */
export const POST = adminRoute(async (req) => {
  const { ids } = await readJson(req, schema);
  await db.$transaction(ids.map((id, i) => db.category.update({ where: { id }, data: { sortOrder: i } })));
  revalidateCatalog();
  return ok({ ok: true });
});
