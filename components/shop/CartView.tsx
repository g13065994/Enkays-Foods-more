"use client";

import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { useCart } from "./cart";
import { ProductImage } from "./ProductImage";
import { useQuote } from "./useQuote";

export function CartView() {
  const { items, ready, count, setQuantity, remove } = useCart();
  const { problems, checking, total, hasUnpriced, blocked } = useQuote();

  if (!ready) return <p className="text-ink-500">Loading your cart…</p>;
  if (!items.length) {
    return (
      <div className="panel mx-auto max-w-lg p-10 text-center">
        <p className="font-display text-xl font-extrabold">Your cart is empty</p>
        <p className="mt-1 text-sm text-ink-500">Items you add will wait here.</p>
        <Link href="/" className="btn-buy mt-5">Start shopping</Link>
      </div>
    );
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_300px]">
      <ul className="panel divide-y divide-ink-100">
        {items.map((item) => {
          const problem = problems[`${item.productId}:${item.variantId}`];
          return (
            <li key={`${item.productId}:${item.variantId}`} className="flex gap-3 p-3 sm:p-4">
              <Link href={`/products/${item.slug}`} className="h-20 w-20 shrink-0 overflow-hidden rounded-md sm:h-24 sm:w-24"><ProductImage src={item.image} alt="" className="h-full w-full" /></Link>
              <div className="min-w-0 flex-1">
                <Link href={`/products/${item.slug}`} className="font-semibold hover:underline">{item.name}</Link>
                {item.option && <p className="text-sm text-ink-500">{item.option}</p>}
                <p className="font-display font-extrabold">{item.price === null ? "Price to confirm" : formatPrice(item.price)}</p>
                {problem && <p role="alert" className="text-sm font-semibold text-red-700">{problem}</p>}
                <div className="mt-2 flex items-center justify-between gap-2">
                  <button type="button" onClick={() => remove(item)} className="flex items-center gap-1 py-2 text-sm font-bold text-palm-700"><Trash2 size={15} aria-hidden />Remove</button>
                  <div className="flex items-center rounded-md border border-ink-200">
                    <button type="button" className="p-2.5 disabled:opacity-30" disabled={item.quantity <= 1} aria-label={`Decrease ${item.name}`} onClick={() => setQuantity(item, item.quantity - 1)}><Minus size={14} /></button>
                    <span className="w-8 text-center text-sm font-bold">{item.quantity}</span>
                    <button type="button" className="p-2.5 disabled:opacity-30" disabled={item.quantity >= Math.min(item.stock, 99)} aria-label={`Increase ${item.name}`} onClick={() => setQuantity(item, item.quantity + 1)}><Plus size={14} /></button>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <aside className="panel p-4">
        <h2 className="font-extrabold">Cart summary</h2>
        <p className="mt-3 flex justify-between border-b border-ink-100 pb-3"><span>Subtotal ({count} {count === 1 ? "item" : "items"})</span><b className="font-display text-lg">{formatPrice(total)}</b></p>
        <p className="mt-2 text-xs text-ink-500">{hasUnpriced ? "Some prices are confirmed on WhatsApp. " : ""}Delivery fee, if any, is confirmed on WhatsApp.</p>
        {blocked ? <p className="mt-3 text-sm font-semibold text-red-700">Fix or remove the marked items to continue.</p> : null}
        {blocked || checking
          ? <button disabled className="btn-buy mt-3 w-full py-3">{checking ? "Checking stock…" : "Checkout"}</button>
          : <Link href="/checkout" className="btn-buy mt-3 w-full py-3">Checkout</Link>}
        <Link href="/" className="btn-line mt-2 w-full">Keep shopping</Link>
      </aside>
    </div>
  );
}
