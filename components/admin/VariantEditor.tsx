"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { adminFetch, errorMessage } from "@/lib/admin-fetch";

export type Variant = { id: string; name: string; value: string; sku: string | null; price: number | null; stock: number; active: boolean };
type Draft = { id?: string; name: string; value: string; sku: string; price: string; stock: string; active: boolean };

const toDraft = (v: Variant): Draft => ({ id: v.id, name: v.name, value: v.value, sku: v.sku ?? "", price: v.price === null ? "" : String(v.price / 100), stock: String(v.stock), active: v.active });
const blank = (name = "Size"): Draft => ({ name, value: "", sku: "", price: "", stock: "0", active: true });

function Row({ productId, initial, onDone }: { productId: string; initial: Draft; onDone: (saved: Variant | null) => void }) {
  const [draft, setDraft] = useState(initial);
  const [busy, setBusy] = useState(false);
  const set = (changes: Partial<Draft>) => setDraft((d) => ({ ...d, ...changes }));
  const url = `/api/v1/admin/products/${productId}/variants${draft.id ? `/${draft.id}` : ""}`;

  async function run(method: "POST" | "PUT" | "DELETE") {
    if (method === "DELETE" && !window.confirm(`Remove ${draft.name}: ${draft.value}?`)) return;
    if (method !== "DELETE" && (!draft.name.trim() || !draft.value.trim())) return toast.error("Enter the option type and value, for example Size and 5kg.");
    setBusy(true);
    try {
      const saved = await adminFetch<Variant>(url, method, method === "DELETE" ? undefined : {
        name: draft.name.trim(), value: draft.value.trim(), sku: draft.sku.trim() || null,
        price: draft.price === "" ? null : Math.round(Number(draft.price) * 100), stock: Number(draft.stock || 0), active: draft.active,
      });
      toast.success(method === "DELETE" ? "Option removed" : "Option saved");
      if (method === "POST") setDraft(blank(draft.name));
      onDone(method === "DELETE" ? null : saved);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const input = (key: "name" | "value" | "sku" | "price" | "stock", label: string, type = "text") => (
    <label className="text-xs font-bold">{label}
      <input type={type} min={type === "number" ? 0 : undefined} value={draft[key]} onChange={(e) => set({ [key]: e.target.value })}
        // Enter saves this option instead of submitting the whole product form
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void run(draft.id ? "PUT" : "POST"); } }}
        className="field mt-1 !py-1.5 font-normal" />
    </label>
  );

  return (
    <li className="grid grid-cols-2 gap-2 border-t border-ink-100 py-3 md:grid-cols-[1fr_1fr_1fr_1fr_80px]">
      {input("name", "Type")}
      {input("value", "Value")}
      {input("price", "Price (₦, empty = same)", "number")}
      {input("sku", "SKU (optional)")}
      {input("stock", "Stock", "number")}
      <div className="col-span-2 flex items-center gap-3 md:col-span-5">
        <label className="mr-auto flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.active} onChange={(e) => set({ active: e.target.checked })} />On sale</label>
        {draft.id && <button type="button" disabled={busy} onClick={() => void run("DELETE")} className="text-sm font-bold text-red-700">Remove</button>}
        <button type="button" disabled={busy} onClick={() => void run(draft.id ? "PUT" : "POST")} className={draft.id ? "btn-line !py-1.5" : "btn-green !py-1.5"}>{draft.id ? "Save option" : "Add option"}</button>
      </div>
    </li>
  );
}

export function VariantEditor({ productId, initial }: { productId: string; initial: Variant[] }) {
  const router = useRouter();
  const [variants, setVariants] = useState(initial);
  const done = (id: string | undefined) => (saved: Variant | null) => {
    setVariants((list) => (!id ? [...list, saved!] : saved ? list.map((v) => (v.id === id ? saved : v)) : list.filter((v) => v.id !== id)));
    router.refresh();
  };
  return (
    <section className="panel p-4">
      <h2 className="font-extrabold">Options</h2>
      <p className="mb-2 text-sm text-ink-500">Sizes or weights. Customers choose one, and each has its own stock. Options save on their own.</p>
      <ul>
        {variants.map((v) => <Row key={v.id} productId={productId} initial={toDraft(v)} onDone={done(v.id)} />)}
        <Row key="new" productId={productId} initial={blank(variants[0]?.name)} onDone={done(undefined)} />
      </ul>
    </section>
  );
}
