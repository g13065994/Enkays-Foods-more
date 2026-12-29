"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { statusLabel } from "./ui";

const ORDER = ["PENDING", "CONTACTED", "CONFIRMED", "PROCESSING", "SHIPPED", "COMPLETED", "CANCELLED"];
const PAYMENT = ["PENDING", "PAID", "FAILED", "REFUNDED"];

export function OrderStatusForm({ id, status, paymentStatus, canEdit }: { id: string; status: string; paymentStatus: string; canEdit: boolean }) {
  const router = useRouter();
  const [values, setValues] = useState({ status, paymentStatus });
  const [busy, setBusy] = useState(false);

  async function update(key: "status" | "paymentStatus", value: string) {
    if (value === "CANCELLED" && !window.confirm("Cancel this order?")) return;
    const previous = values;
    setValues({ ...values, [key]: value });
    setBusy(true);
    try {
      const response = await fetch(`/api/v1/admin/orders/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ [key]: value }) });
      const json = await response.json().catch(() => null);
      if (!response.ok) throw new Error(json?.error?.message ?? "Could not update the order");
      toast.success("Order updated");
      router.refresh();
    } catch (error) {
      setValues(previous);
      toast.error(error instanceof Error ? error.message : "Could not update the order");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 space-y-3 text-sm">
      {([["status", "Order status", ORDER], ["paymentStatus", "Payment", PAYMENT]] as const).map(([key, label, options]) => (
        <label key={key} className="block font-bold">{label}
          <select disabled={busy || !canEdit} value={values[key]} onChange={(e) => void update(key, e.target.value)} className="field mt-1 font-normal">
            {options.map((value) => <option key={value} value={value}>{statusLabel(value)}</option>)}
          </select>
        </label>
      ))}
      {!canEdit && <p className="text-ink-500">Only admins can change an order.</p>}
    </div>
  );
}
