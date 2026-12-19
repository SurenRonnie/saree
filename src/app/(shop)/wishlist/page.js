import WishlistView from "@/components/shop/WishlistView";
import { privateMeta } from "@/lib/seo";
export const metadata = privateMeta("Wishlist");
export default function WishlistPage() {
  return <WishlistView />;
}
