import { z } from "zod";
import { db } from "@/lib/db";
import { ok } from "@/lib/api";
import { adminRoute, assertAdminRole, readJson, HttpError } from "@/lib/admin-api";

const SAFE = { id: true, name: true, email: true, role: true, isBlocked: true, createdAt: true };

const schema = z.object({
  isBlocked: z.boolean().optional(),
  role: z.enum(["STAFF", "ADMIN"]).optional(),
  notes: z.string().max(2000).optional(),
});

/** PATCH a shopper (block / notes) or a team member (block / role). */
export const PATCH = adminRoute(async (req, { params, user }) => {
  const body = await readJson(req, schema);
  const customer = await db.customer.findUnique({ where: { id: params.id } });
  if (customer) {
    const data = {};
    if (body.isBlocked !== undefined) data.isBlocked = body.isBlocked;
    if (body.notes !== undefined) data.notes = body.notes.trim() || null;
    const updated = await db.customer.update({ where: { id: customer.id }, data });
    return ok({ user: { ...updated, role: "CUSTOMER" } });
  }
  const target = await db.user.findUnique({ where: { id: params.id }, select: SAFE });
  if (!target) throw new HttpError(404, "Not found");
  assertAdminRole(user);
  const data = {};
  if (body.isBlocked !== undefined && body.isBlocked !== target.isBlocked) {
    if (target.id === user.id) throw new HttpError(400, "You cannot block yourself");
    data.isBlocked = body.isBlocked;
  }
  if (body.role !== undefined && body.role !== target.role) {
    if (target.id === user.id) throw new HttpError(400, "You cannot change your own role");
    data.role = body.role;
  }
  if (!Object.keys(data).length) return ok({ user: target });
  return ok({ user: await db.user.update({ where: { id: target.id }, data, select: SAFE }) });
});

export const DELETE = adminRoute(
  async (req, { params, user }) => {
    if (params.id === user.id) throw new HttpError(400, "You cannot delete yourself");
    const customer = await db.customer.findUnique({ where: { id: params.id }, select: { id: true, _count: { select: { orders: true } } } });
    if (customer) {
      if (customer._count.orders > 0) throw new HttpError(409, "This customer has orders — block them instead of deleting");
      await db.customer.delete({ where: { id: customer.id } });
      return ok({ ok: true });
    }
    const target = await db.user.findUnique({ where: { id: params.id }, select: { id: true, role: true } });
    if (!target) throw new HttpError(404, "Not found");
    if (target.role === "ADMIN" && (await db.user.count({ where: { role: "ADMIN", isBlocked: false } })) <= 1) throw new HttpError(409, "Keep at least one active ADMIN");
    await db.user.delete({ where: { id: target.id } });
    return ok({ ok: true });
  },
  { role: "ADMIN" }
);
