import TrackOrder from "@/components/shop/TrackOrder";
import { privateMeta } from "@/lib/seo";
export const metadata = privateMeta("Track your order");
export default function TrackOrderPage() {
  return <TrackOrder />;
}
