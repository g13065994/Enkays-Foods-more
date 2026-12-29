"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type CartItem = {
  productId: string;
  variantId: string | null;
  slug: string;
  name: string;
  option: string | null;
  image: string | null;
  /** kobo, or null when the price is confirmed on WhatsApp */
  price: number | null;
  stock: number;
  quantity: number;
};

type Cart = {
  items: CartItem[];
  ready: boolean;
  count: number;
  add: (item: CartItem) => void;
  setQuantity: (item: CartItem, quantity: number) => void;
  remove: (item: CartItem) => void;
  replace: (items: CartItem[]) => void;
  clear: () => void;
};

const KEY = "enkays_cart_v1";
const CartContext = createContext<Cart | null>(null);
const same = (a: CartItem, b: CartItem) => a.productId === b.productId && a.variantId === b.variantId;
const clamp = (quantity: number, stock: number) => Math.max(1, Math.min(quantity, stock || 1, 99));

function read(): CartItem[] {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((i) => typeof i?.productId === "string" && Number.isInteger(i.quantity)) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setItems(read());
    setReady(true);
    const sync = (event: StorageEvent) => event.key === KEY && setItems(read());
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const update = useCallback((change: (items: CartItem[]) => CartItem[]) => {
    setItems((current) => {
      const next = change(current);
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const value = useMemo<Cart>(() => ({
    items,
    ready,
    count: items.reduce((sum, i) => sum + i.quantity, 0),
    add: (item) => update((list) => {
      const found = list.find((i) => same(i, item));
      return found
        ? list.map((i) => (same(i, item) ? { ...item, quantity: clamp(i.quantity + item.quantity, item.stock) } : i))
        : [...list, { ...item, quantity: clamp(item.quantity, item.stock) }];
    }),
    setQuantity: (item, quantity) => update((list) => list.map((i) => (same(i, item) ? { ...i, quantity: clamp(quantity, i.stock) } : i))),
    remove: (item) => update((list) => list.filter((i) => !same(i, item))),
    replace: (next) => update(() => next),
    clear: () => update(() => []),
  }), [items, ready, update]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) throw new Error("useCart must be used inside CartProvider");
  return cart;
}
