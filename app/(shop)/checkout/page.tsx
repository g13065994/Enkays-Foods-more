import { CheckoutForm } from "@/components/shop/CheckoutForm";

export const metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return <><h1 className="mb-4 text-2xl font-extrabold">Checkout</h1><CheckoutForm /></>;
}
