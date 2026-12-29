"use client";

import { useEffect, useState } from "react";
import { useCart } from "./cart";

/** Refreshes cart prices and stock from the server so stale data is never ordered. */
export function useQuote() {
  const { items, ready, replace } = useCart();
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [checking, setChecking] = useState(true);
  const signature = items.map((i) => `${i.productId}:${i.variantId}:${i.quantity}`).join("|");

  useEffect(() => {
    if (!ready) return;
    if (!items.length) { setChecking(false); return; }
    const controller = new AbortController();
    setChecking(true);
    fetch("/api/v1/orders/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: items.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity })) }), signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json) {
          const nextProblems: Record<string, string> = {};
          const next = items.map((item) => {
            const line = json.data.lines.find((l: { productId: string; variantId: string | null }) => l.productId === item.productId && l.variantId === item.variantId)
              ?? json.data.lines.find((l: { productId: string }) => l.productId === item.productId);
            if (!line) return item;
            if (line.problem) nextProblems[`${item.productId}:${item.variantId}`] = line.problem;
            return line.slug ? { ...item, name: line.name, price: line.unitPrice, stock: Math.max(line.stock, 0), image: line.image } : item;
          });
          setProblems(nextProblems);
          if (JSON.stringify(next) !== JSON.stringify(items)) replace(next);
        }
        setChecking(false);
      })
      .catch(() => { if (!controller.signal.aborted) setChecking(false); });
    return () => controller.abort();
  }, [ready, signature]); // eslint-disable-line react-hooks/exhaustive-deps

  const total = items.reduce((sum, i) => sum + (problems[`${i.productId}:${i.variantId}`] ? 0 : (i.price ?? 0) * i.quantity), 0);
  return { problems, checking, total, hasUnpriced: items.some((i) => i.price === null), blocked: Object.keys(problems).some((key) => items.some((i) => `${i.productId}:${i.variantId}` === key)) };
}
