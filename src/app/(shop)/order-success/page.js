import OrderSuccess from "@/components/shop/OrderSuccess";
import { privateMeta } from "@/lib/seo";
export const metadata = privateMeta("Order Confirmed");
export default function OrderSuccessPage() {
  return <OrderSuccess />;
}
