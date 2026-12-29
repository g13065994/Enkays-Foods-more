"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatPrice } from "@/lib/utils";
import { useCart } from "./cart";
import { useQuote } from "./useQuote";

export const LAST_ORDER_KEY = "enkays_last_order";
const DETAILS_KEY = "enkays_details";

export function CheckoutForm() {
  const router = useRouter();
  const { items, ready, clear } = useCart();
  const { total, hasUnpriced, blocked, checking } = useQuote();
  const [fulfilment, setFulfilment] = useState<"delivery" | "pickup">("delivery");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [placed, setPlaced] = useState(false);

  if (!ready || placed) return <p className="text-ink-500">Loading…</p>;
  if (!items.length) return <div className="panel p-8 text-center"><p>Your cart is empty.</p><Link href="/" className="btn-buy mt-4">Start shopping</Link></div>;

  // Details are remembered on this device only, to save retyping next time.
  let saved: Record<string, string> = {};
  try { saved = JSON.parse(localStorage.getItem(DETAILS_KEY) ?? "{}"); } catch {}

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/v1/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, fulfilment, items: items.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity })) }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error?.message);
      try {
        localStorage.setItem(DETAILS_KEY, JSON.stringify({ name: data.name, phone: data.phone, email: data.email, address: data.address ?? saved.address }));
        sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(json.data));
      } catch {}
      setPlaced(true);
      clear();
      router.push(`/checkout/success?order=${encodeURIComponent(json.data.orderNumber)}`);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Your order wasn't placed. Check your connection and try again.");
      setBusy(false);
    }
  }

  const label = "block text-sm font-bold";
  return (
    <form onSubmit={submit} className="grid items-start gap-4 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <section className="panel space-y-3 p-4">
          <h2 className="font-extrabold">Your details</h2>
          <label className={label}>Full name<input name="name" required minLength={2} autoComplete="name" defaultValue={saved.name} className="field mt-1 font-normal" /></label>
          <label className={label}>Phone number (WhatsApp if possible)<input name="phone" type="tel" required minLength={10} autoComplete="tel" defaultValue={saved.phone} className="field mt-1 font-normal" /></label>
          <label className={label}>Email (optional)<input name="email" type="email" autoComplete="email" defaultValue={saved.email} className="field mt-1 font-normal" /></label>
        </section>
        <section className="panel space-y-3 p-4">
          <h2 className="font-extrabold">Delivery or pickup</h2>
          <div className="grid grid-cols-2 gap-2">
            {(["delivery", "pickup"] as const).map((value) => (
              <label key={value} className={`cursor-pointer rounded-md border-2 p-3 text-sm font-bold has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-palm-500 ${fulfilment === value ? "border-enkays-700 bg-enkays-50" : "border-ink-200"}`}>
                <input type="radio" className="sr-only" name="method" checked={fulfilment === value} onChange={() => setFulfilment(value)} />
                {value === "delivery" ? "Deliver to me" : "I'll pick up"}
              </label>
            ))}
          </div>
          {fulfilment === "delivery" && (
            <label className={label}>Delivery address<textarea name="address" required minLength={5} rows={3} autoComplete="street-address" defaultValue={saved.address} className="field mt-1 font-normal" /></label>
          )}
          <label className={label}>Note for Enkays (optional)<textarea name="notes" rows={2} maxLength={1000} className="field mt-1 font-normal" /></label>
        </section>
      </div>
      <aside className="panel p-4">
        <h2 className="font-extrabold">Order summary</h2>
        <ul className="mt-2 divide-y divide-ink-100 text-sm">
          {items.map((i) => (
            <li key={`${i.productId}:${i.variantId}`} className="flex justify-between gap-3 py-2">
              <span>{i.quantity} × {i.name}{i.option ? ` (${i.option})` : ""}</span>
              <span className="shrink-0 font-semibold">{i.price === null ? "To confirm" : formatPrice(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <p className="flex justify-between border-t border-ink-100 pt-3"><b>Total</b><b className="font-display text-xl">{formatPrice(total)}</b></p>
        <p className="mt-1 text-xs text-ink-500">{hasUnpriced ? "Excludes items still to be priced. " : ""}Delivery fee, if any, is confirmed on WhatsApp. Nothing is charged now.</p>
        {blocked && <p className="mt-3 text-sm font-semibold text-red-700">Some items changed. <Link href="/cart" className="underline">Review your cart</Link>.</p>}
        {error && <p role="alert" className="mt-3 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button disabled={busy || blocked || checking} className="btn-buy mt-3 w-full py-3">{busy ? "Placing order…" : "Place order"}</button>
      </aside>
    </form>
  );
}
