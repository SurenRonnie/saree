import CheckoutView from "@/components/shop/CheckoutView";
import { privateMeta } from "@/lib/seo";
export const metadata = privateMeta("Checkout · Cash on Delivery");
export default function CheckoutPage() {
  return <CheckoutView />;
}
