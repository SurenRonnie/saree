import ContactForm from "@/components/shop/ContactForm";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Contact us",
  description: "Questions about a saree, an order or a custom request? Write to us, call, or WhatsApp a stylist.",
  path: "/contact",
});

export default function ContactPage() {
  return <ContactForm />;
}
