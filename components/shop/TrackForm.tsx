"use client";

import { FormEvent, useState } from "react";
import { formatPrice } from "@/lib/utils";

const STEPS = [
  { key: "PENDING", label: "Order received" },
  { key: "CONTACTED", label: "We've contacted you" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "PROCESSING", label: "Being packed" },
  { key: "SHIPPED", label: "On the way" },
  { key: "COMPLETED", label: "Completed" },
];

type Order = { orderNumber: string; status: string; total: number; items: { productNameSnapshot: string; quantity: number }[] };

export function TrackForm() {
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true); setError(""); setOrder(null);
    try {
      const response = await fetch("/api/v1/orders/track", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error?.message);
      setOrder(json.data);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Couldn't check that order. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const current = order ? STEPS.findIndex((s) => s.key === order.status) : -1;
  return (
    <div className="mx-auto max-w-lg space-y-4">
      <form onSubmit={submit} className="panel space-y-3 p-4">
        <label className="block text-sm font-bold">Order number<input name="orderNumber" required placeholder="ENK-000000-XXXXXX" className="field mt-1 font-normal uppercase" /></label>
        <label className="block text-sm font-bold">Phone number used for the order<input name="phone" type="tel" required className="field mt-1 font-normal" /></label>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button disabled={busy} className="btn-green w-full">{busy ? "Checking…" : "Check status"}</button>
      </form>
      {order && (
        <div className="panel p-4" role="status">
          <p className="font-extrabold">{order.orderNumber}</p>
          {order.status === "CANCELLED" ? (
            <p className="mt-2 font-semibold text-red-700">This order was cancelled.</p>
          ) : (
            <ol className="mt-3">
              {STEPS.map((step, i) => (
                <li key={step.key} className="flex items-stretch gap-3" aria-current={i === current ? "step" : undefined}>
                  <span className="flex flex-col items-center"><span className={`h-4 w-4 rounded-full ${i <= current ? "bg-enkays-600" : "bg-ink-200"}`} />{i < STEPS.length - 1 && <span className={`w-0.5 flex-1 ${i < current ? "bg-enkays-600" : "bg-ink-200"}`} />}</span>
                  <span className={`pb-4 text-sm leading-4 ${i === current ? "font-extrabold" : i < current ? "" : "text-ink-400"}`}>{step.label}</span>
                </li>
              ))}
            </ol>
          )}
          <ul className="mt-2 border-t border-ink-100 pt-2 text-sm text-ink-700">{order.items.map((item, i) => <li key={i}>{item.quantity} × {item.productNameSnapshot}</li>)}</ul>
          <p className="mt-2 font-bold">Total {formatPrice(order.total)}</p>
        </div>
      )}
    </div>
  );
}
