import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/admin-api";
import { getSettingsFresh } from "@/lib/settings";
import { withBannerProducts } from "@/lib/admin-banners";
import BannersManager from "@/components/admin/banners/BannersManager";

export const metadata = { title: "Hero & Banners" };

export default async function BannersPage() {
  const user = await requireAdminPage();
  const [rows, settings] = await Promise.all([db.banner.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] }), getSettingsFresh()]);
  const banners = await withBannerProducts(rows);
  return <BannersManager banners={banners} home={settings.home} isAdmin={user.role === "ADMIN"} />;
}
