"use client";

import { ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { useCart, type CartItem } from "./cart";

export function AddToCart({ item, className = "" }: { item: Omit<CartItem, "quantity">; className?: string }) {
  const { add, items } = useCart();
  const inCart = items.find((i) => i.productId === item.productId && i.variantId === item.variantId)?.quantity ?? 0;
  const full = inCart >= Math.min(item.stock, 99);

  return (
    <button
      type="button"
      disabled={full}
      className={`btn-buy ${className}`}
      onClick={() => { add({ ...item, quantity: 1 }); toast.success(`${item.name} added to cart`); }}
    >
      <ShoppingCart size={16} aria-hidden />
      {full ? "All in cart" : inCart ? `Add more (${inCart})` : "Add to cart"}
    </button>
  );
}
