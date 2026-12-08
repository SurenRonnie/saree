import { requireAdminPage } from "@/lib/admin-api";
import { db } from "@/lib/db";
import { getSettings, splitLines } from "@/lib/settings";
import { aiEnabled } from "@/lib/ai";
import AiStudio from "@/components/admin/ai-studio/AiStudio";

export const metadata = { title: "AI Studio" };

const TABS = ["photos", "seo", "reviews", "copy", "ask"];

export default async function AiStudioPage({ searchParams }) {
  await requireAdminPage();
  const sp = await searchParams;
  const tab = TABS.includes(sp?.tab) ? sp.tab : "photos";

  const [settings, hero, pending, unclassified, latest] = await Promise.all([
    getSettings(),
    db.banner.findFirst({ where: { placement: "home_hero" }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { title: true, subtitle: true } }),
    db.review.count({ where: { status: "PENDING" } }),
    db.review.count({ where: { sentiment: null } }),
    db.review.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { id: true, name: true, rating: true, title: true, body: true, sentiment: true, verified: true, createdAt: true, product: { select: { id: true, name: true } } },
    }),
  ]);

  return (
    <AiStudio
      initialTab={tab}
      aiOn={await aiEnabled()}
      home={{ heroTitle: hero?.title || "", heroSubtitle: hero?.subtitle || "", announcement: splitLines(settings.home?.announcements)[0] || "" }}
      autoModeration={Boolean(settings.ai?.autoReviewModeration)}
      reviews={{
        pending,
        unclassified,
        latest: latest.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
      }}
    />
  );
}
