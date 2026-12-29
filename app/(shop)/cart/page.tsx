import { CartView } from "@/components/shop/CartView";

export const metadata = { title: "Your cart", robots: { index: false } };

export default function CartPage() {
  return <><h1 className="mb-4 text-2xl font-extrabold">Your cart</h1><CartView /></>;
}
