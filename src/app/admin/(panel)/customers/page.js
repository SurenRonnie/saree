import { db } from "@/lib/db";
import { requireAdminPage, paging } from "@/lib/admin-api";
import CustomersList from "@/components/admin/customers/CustomersList";

export const metadata = { title: "Customers" };

const EXCLUDED = ["CANCELLED", "RETURNED"];

/** Shoppers (created at checkout, keyed by mobile) and the admin team, on two tabs. */
export default async function CustomersPage({ searchParams }) {
  const me = await requireAdminPage();
  const sp = await searchParams;
  const tab = sp.tab === "staff" ? "staff" : "customers";
  const { page, per, skip, take } = paging(sp, 30);
  const q = String(sp.q || "").trim();
  const blocked = sp.blocked === "1";
  const search = q
    ? {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
          ...(tab === "customers" ? [{ phone: { contains: q.replace(/\D/g, "") || q } }, { city: { contains: q, mode: "insensitive" } }] : []),
        ],
      }
    : {};
  const where = { ...(blocked ? { isBlocked: true } : {}), ...search };

  const [customerCount, staffCount] = await Promise.all([db.customer.count(), db.user.count()]);
  let rows = [];
  let total = 0;

  if (tab === "staff") {
    const [users, n] = await Promise.all([
      db.user.findMany({ where, orderBy: { createdAt: "desc" }, skip, take, select: { id: true, name: true, email: true, role: true, isBlocked: true, createdAt: true, lastLoginAt: true } }),
      db.user.count({ where }),
    ]);
    total = n;
    rows = users.map((u) => ({ ...u, phone: null, createdAt: u.createdAt.toISOString(), lastLoginAt: u.lastLoginAt?.toISOString() || null, orders: 0, spent: 0, lastOrderAt: null }));
  } else {
    const [customers, n] = await Promise.all([
      db.customer.findMany({ where, orderBy: { createdAt: "desc" }, skip, take, select: { id: true, name: true, email: true, phone: true, city: true, state: true, isBlocked: true, createdAt: true, _count: { select: { orders: true } } } }),
      db.customer.count({ where }),
    ]);
    total = n;
    const spent = customers.length
      ? await db.order.groupBy({ by: ["customerId"], where: { customerId: { in: customers.map((c) => c.id) }, status: { notIn: EXCLUDED } }, _sum: { total: true }, _max: { createdAt: true } })
      : [];
    const spentMap = new Map(spent.map((s) => [s.customerId, s]));
    rows = customers.map((c) => ({
      id: c.id,
      name: c.name,
      email: c.email || "",
      phone: c.phone,
      city: [c.city, c.state].filter(Boolean).join(", "),
      role: "CUSTOMER",
      isBlocked: c.isBlocked,
      createdAt: c.createdAt.toISOString(),
      orders: c._count.orders,
      spent: spentMap.get(c.id)?._sum.total || 0,
      lastOrderAt: spentMap.get(c.id)?._max.createdAt?.toISOString() || null,
    }));
  }

  return <CustomersList tab={tab} rows={rows} counts={{ customers: customerCount, staff: staffCount }} page={page} pages={Math.max(1, Math.ceil(total / per))} total={total} me={{ id: me.id, role: me.role }} />;
}
