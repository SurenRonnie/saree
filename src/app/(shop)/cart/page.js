import CartView from "@/components/shop/CartView";
import { privateMeta } from "@/lib/seo";
export const metadata = privateMeta("Your Bag");
export default function CartPage() {
  return <CartView />;
}
