"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageCircle, Phone, Minus, Plus } from "lucide-react";
import { discountPercent, formatPrice, whatsappLink } from "@/lib/utils";
import { useCart } from "./cart";

type Props = {
  product: { id: string; slug: string; name: string; price: number | null; compareAtPrice: number | null; stock: number; image: string | null; salesMethod: "WHATSAPP" | "PHONE" | "DISABLED"; sellable: boolean };
  variants: { id: string; name: string; value: string; price: number | null; stock: number }[];
  whatsapp: string | null;
  phone: string | null;
  url: string;
};

export function ProductBuy({ product, variants, whatsapp, phone, url }: Props) {
  const router = useRouter();
  const { add, items } = useCart();
  const [variantId, setVariantId] = useState(() => (variants.find((v) => v.stock > 0) ?? variants[0])?.id ?? null);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const variant = variants.find((v) => v.id === variantId);
  const price = product.price === null ? null : (variant?.price ?? product.price);
  const stock = variant ? variant.stock : product.stock;
  const inCart = items.find((i) => i.productId === product.id && i.variantId === (variant?.id ?? null))?.quantity ?? 0;
  const room = Math.max(0, Math.min(stock, 99) - inCart);
  const available = product.sellable && stock > 0;
  const off = price !== null && !variant?.price ? discountPercent(price, product.compareAtPrice) : null;
  const ask = whatsapp ? whatsappLink(whatsapp, `Hello Enkays, is ${product.name}${variant ? ` (${variant.value})` : ""} available?\n${url}`) : null;

  function addToCart() {
    add({ productId: product.id, variantId: variant?.id ?? null, slug: product.slug, name: product.name, option: variant ? `${variant.name}: ${variant.value}` : null, image: product.image, price, stock, quantity: Math.min(quantity, room) });
    setAdded(true);
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span className="font-display text-3xl font-extrabold">{price === null ? "Ask for price" : formatPrice(price)}</span>
          {off && <><s className="text-ink-400">{formatPrice(product.compareAtPrice!)}</s><span className="rounded bg-palm-50 px-1.5 py-0.5 text-sm font-extrabold text-palm-700">-{off}%</span></>}
        </p>
        <p className={`mt-1 text-sm ${!available ? "text-ink-500" : stock <= 5 ? "text-palm-700" : "text-enkays-600"}`}>
          {!available ? (product.sellable ? "Out of stock" : "Not available right now") : stock <= 5 ? `Only ${stock} left` : "In stock"}
        </p>
      </div>

      {variants.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-bold">{variants[0].name}</legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <label key={v.id} className={`cursor-pointer rounded-md border-2 px-3.5 py-2 text-sm font-semibold has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-palm-500 ${v.id === variantId ? "border-enkays-700 bg-enkays-50" : "border-ink-200"} ${v.stock <= 0 ? "text-ink-400 line-through" : ""}`}>
                <input type="radio" name="variant" className="sr-only" checked={v.id === variantId} onChange={() => { setVariantId(v.id); setQuantity(1); setAdded(false); }} />
                {v.value}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {product.salesMethod === "WHATSAPP" && available && (
        <>
          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-md border border-ink-200">
              <button type="button" className="p-3" aria-label="Decrease quantity" onClick={() => setQuantity((n) => Math.max(1, n - 1))}><Minus size={15} /></button>
              <span aria-live="polite" className="w-8 text-center text-sm font-bold">{quantity}</span>
              <button type="button" className="p-3" aria-label="Increase quantity" onClick={() => setQuantity((n) => Math.min(Math.max(room, 1), n + 1))}><Plus size={15} /></button>
            </div>
            <button type="button" onClick={addToCart} disabled={room === 0} className="btn-buy flex-1 py-3">{room === 0 ? "All available in cart" : "Add to cart"}</button>
          </div>
          {added ? (
            <div role="status" className="flex flex-wrap items-center gap-2 rounded-md bg-enkays-50 p-3 text-sm">
              <span className="mr-auto font-bold">Added to your cart</span>
              <Link href="/" className="btn-line">Keep shopping</Link>
              <Link href="/cart" className="btn-green">View cart</Link>
            </div>
          ) : (
            <button type="button" className="btn-green w-full" onClick={() => { if (inCart === 0) addToCart(); router.push("/checkout"); }}>Buy now</button>
          )}
        </>
      )}

      <div className="flex flex-wrap gap-2">
        {ask && product.salesMethod !== "DISABLED" && <a href={ask} target="_blank" rel="noopener noreferrer" className="btn-line flex-1"><MessageCircle size={16} aria-hidden />Ask on WhatsApp</a>}
        {phone && product.salesMethod === "PHONE" && <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="btn-buy flex-1"><Phone size={16} aria-hidden />Call to order</a>}
      </div>
    </div>
  );
}
