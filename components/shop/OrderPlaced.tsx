"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { LAST_ORDER_KEY } from "./CheckoutForm";

type Placed = { orderNumber: string; total: number; hasUnpriced: boolean; whatsappUrl: string | null; phone: string | null };

export function OrderPlaced({ orderNumber }: { orderNumber: string }) {
  const [order, setOrder] = useState<Placed | null>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(LAST_ORDER_KEY) ?? "null") as Placed | null;
      if (saved?.orderNumber === orderNumber) setOrder(saved);
    } catch {}
  }, [orderNumber]);

  return (
    <div className="panel mx-auto max-w-lg p-6 text-center sm:p-8">
      <CheckCircle2 size={44} className="mx-auto text-enkays-600" aria-hidden />
      <h1 className="mt-3 text-2xl font-extrabold">Order saved</h1>
      <p className="mt-1 text-ink-500">Your order number is</p>
      <p className="price-tag mx-auto mt-2 inline-block text-xl">{orderNumber || "—"}</p>
      {order && <p className="mt-3 font-semibold">Total {formatPrice(order.total)}{order.hasUnpriced ? " plus items to be priced" : ""}</p>}
      {order?.whatsappUrl ? (
        <>
          <p className="mt-4 text-sm text-ink-700">One more step: send the order to Enkays on WhatsApp so it can be confirmed.</p>
          <a href={order.whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn-green mt-3 w-full py-3"><MessageCircle size={18} aria-hidden />Send order on WhatsApp</a>
        </>
      ) : (
        <p className="mt-4 text-sm text-ink-700">Enkays will contact you to confirm.{order?.phone ? ` You can also call ${order.phone}.` : ""}</p>
      )}
      <div className="mt-3 flex gap-2">
        <Link href="/track" className="btn-line flex-1">Track order</Link>
        <Link href="/" className="btn-line flex-1">Keep shopping</Link>
      </div>
    </div>
  );
}
