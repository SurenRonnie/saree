import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/admin-api";
import CustomerDetail from "@/components/admin/customers/CustomerDetail";

export const metadata = { title: "Customer" };

const EXCLUDED = ["CANCELLED", "RETURNED"];

export default async function CustomerPage({ params }) {
  const me = await requireAdminPage();
  const { id } = await params;

  const customer = await db.customer.findUnique({ where: { id }, include: { _count: { select: { orders: true, reviews: true } } } });
  if (!customer) {
    const staff = await db.user.findUnique({ where: { id }, select: { id: true, name: true, email: true, role: true, isBlocked: true, createdAt: true, lastLoginAt: true } });
    if (!staff) notFound();
    const data = { ...staff, phone: null, notes: null, createdAt: staff.createdAt.toISOString(), lastLoginAt: staff.lastLoginAt?.toISOString() || null, addresses: [], orders: [], stats: { orders: 0, spent: 0, aov: 0, lastOrderAt: null, reviews: 0 } };
    return <CustomerDetail user={data} me={{ id: me.id, role: me.role }} />;
  }

  const [orders, agg] = await Promise.all([
    db.order.findMany({
      where: { customerId: id },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true, orderNumber: true, createdAt: true, total: true, status: true, paymentMethod: true, paymentStatus: true, city: true,
        shippingName: true, phone: true, line1: true, line2: true, landmark: true, state: true, pincode: true, riskScore: true,
        _count: { select: { items: true } },
      },
    }),
    db.order.aggregate({ where: { customerId: id, status: { notIn: EXCLUDED } }, _sum: { total: true }, _count: { _all: true } }),
  ]);

  // distinct delivery addresses used across their orders
  const seen = new Set();
  const addresses = [];
  for (const o of orders) {
    const key = `${o.line1}|${o.pincode}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    addresses.push({ id: o.id, name: o.shippingName, phone: o.phone, line1: o.line1, line2: o.line2, landmark: o.landmark, city: o.city, state: o.state, pincode: o.pincode, isDefault: addresses.length === 0 });
  }

  const spent = agg._sum.total || 0;
  const valid = agg._count._all;
  const data = {
    id: customer.id,
    name: customer.name,
    email: customer.email || "",
    phone: customer.phone,
    notes: customer.notes || "",
    role: "CUSTOMER",
    isBlocked: customer.isBlocked,
    createdAt: customer.createdAt.toISOString(),
    addresses,
    orders: orders.map((o) => ({ id: o.id, orderNumber: o.orderNumber, createdAt: o.createdAt.toISOString(), total: o.total, status: o.status, paymentMethod: o.paymentMethod, paymentStatus: o.paymentStatus, city: o.city, riskScore: o.riskScore, itemCount: o._count.items })),
    stats: { orders: customer._count.orders, spent, aov: valid ? Math.round(spent / valid) : 0, lastOrderAt: orders[0]?.createdAt.toISOString() || null, reviews: customer._count.reviews },
  };
  return <CustomerDetail user={data} me={{ id: me.id, role: me.role }} />;
}
