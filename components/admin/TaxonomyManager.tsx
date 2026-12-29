"use client";

import { FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { adminFetch, errorMessage } from "@/lib/admin-fetch";
import { slugify } from "@/lib/utils";

type Category = { id: string; name: string; slug: string; description: string | null; parentId: string | null; active: boolean; position: number; parent?: { name: string } | null; _count: { products: number; children: number } };
type Brand = { id: string; name: string; slug: string; description: string | null; active: boolean; categoryAssignments: { categoryId: string }[]; _count: { products: number } };
type Kind = "categories" | "brands";

const EMPTY = { id: "", name: "", slug: "", description: "", parentId: "", position: "0", active: true, categoryIds: [] as string[] };

export function TaxonomyManager() {
  const [kind, setKind] = useState<Kind>("categories");
  const [data, setData] = useState<{ categories: Category[]; brands: Brand[] } | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const set = (changes: Partial<typeof EMPTY>) => setForm((f) => ({ ...f, ...changes }));

  async function load() {
    try {
      const [categories, brands] = await Promise.all([adminFetch<Category[]>("/api/v1/admin/categories"), adminFetch<Brand[]>("/api/v1/admin/brands")]);
      setData({ categories, brands });
      setFailed("");
    } catch (error) {
      setFailed(errorMessage(error));
    }
  }
  useEffect(() => { void load(); }, []);

  async function run(task: () => Promise<unknown>, message: string) {
    setBusy(true);
    try {
      await task();
      toast.success(message);
      await load();
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    const shared = { name: form.name, slug: slugify(form.slug || form.name), description: form.description || null, active: form.active };
    const body = kind === "categories" ? { ...shared, parentId: form.parentId || null, position: Number(form.position || 0) } : { ...shared, categoryIds: form.categoryIds };
    const ok = await run(() => adminFetch(`/api/v1/admin/${kind}${form.id ? `/${form.id}` : ""}`, form.id ? "PUT" : "POST", body), form.id ? "Saved" : "Added");
    if (ok) setForm(EMPTY);
  }

  if (failed && !data) return <div className="panel p-4 text-sm"><p>{failed}</p><button onClick={() => void load()} className="btn-line mt-2">Try again</button></div>;
  if (!data) return <p className="text-sm text-ink-500">Loading…</p>;

  const one = kind === "categories" ? "category" : "brand";
  const items: (Category | Brand)[] = data[kind];
  const editing = data.categories.find((c) => c.id === form.id);
  const parents = data.categories.filter((c) => !c.parentId && c.id !== form.id);

  return (
    <div className="space-y-3">
      <div className="flex gap-1">
        {(["categories", "brands"] as const).map((k) => (
          <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setKind(k); setForm(EMPTY); }} className={`rounded-md px-4 py-2 text-sm font-bold ${kind === k ? "bg-enkays-700 text-white" : "border border-ink-200 bg-white"}`}>{k === "categories" ? "Categories" : "Brands"} ({data[k].length})</button>
        ))}
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[320px_1fr]">
        <form onSubmit={save} className="panel space-y-3 p-4">
          <h2 className="font-extrabold">{form.id ? `Edit ${one}` : `New ${one}`}</h2>
          <label className="block text-sm font-bold">Name<input required minLength={2} maxLength={80} value={form.name} onChange={(e) => set({ name: e.target.value, ...(!form.id && form.slug === slugify(form.name) ? { slug: slugify(e.target.value) } : {}) })} className="field mt-1 font-normal" /></label>
          <label className="block text-sm font-bold">Web address<input value={form.slug} onChange={(e) => set({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-") })} className="field mt-1 font-normal" /></label>
          <label className="block text-sm font-bold">Description (optional)<textarea maxLength={500} rows={2} value={form.description} onChange={(e) => set({ description: e.target.value })} className="field mt-1 font-normal" /></label>
          {kind === "categories" ? (
            <>
              <label className="block text-sm font-bold">Under
                <select value={form.parentId} disabled={Boolean(editing?._count.children)} onChange={(e) => set({ parentId: e.target.value })} className="field mt-1 font-normal"><option value="">Nothing (main category)</option>{parents.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
              </label>
              <label className="block text-sm font-bold">Order in menu<input type="number" min="0" value={form.position} onChange={(e) => set({ position: e.target.value })} className="field mt-1 font-normal" /></label>
            </>
          ) : (
            <fieldset>
              <legend className="text-sm font-bold">Sold in these categories</legend>
              <div className="mt-1 max-h-48 space-y-1 overflow-y-auto rounded-md border border-ink-200 p-2">
                {data.categories.map((c) => <label key={c.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.categoryIds.includes(c.id)} onChange={(e) => set({ categoryIds: e.target.checked ? [...form.categoryIds, c.id] : form.categoryIds.filter((id) => id !== c.id) })} />{c.name}</label>)}
              </div>
            </fieldset>
          )}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.active} onChange={(e) => set({ active: e.target.checked })} />Show in the shop</label>
          <div className="flex gap-2">
            <button disabled={busy} className="btn-green">{form.id ? "Save changes" : `Add ${one}`}</button>
            {form.id && <button type="button" onClick={() => setForm(EMPTY)} className="btn-line">Cancel</button>}
          </div>
        </form>
        <ul className="panel divide-y divide-ink-100">
          {items.length === 0 && <li className="p-6 text-sm text-ink-500">None yet.</li>}
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
              <div>
                <p className="font-bold">{"parent" in item && item.parent ? `${item.parent.name} / ` : ""}{item.name}{!item.active && <span className="ml-2 rounded bg-ink-100 px-2 py-0.5 text-xs">Hidden</span>}</p>
                <p className="text-xs text-ink-500">{item._count.products} {item._count.products === 1 ? "product" : "products"}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" className="btn-line !py-1.5" onClick={() => { setForm({ ...EMPTY, id: item.id, name: item.name, slug: item.slug, description: item.description ?? "", active: item.active, ...("position" in item ? { parentId: item.parentId ?? "", position: String(item.position) } : { categoryIds: item.categoryAssignments.map((a) => a.categoryId) }) }); window.scrollTo({ top: 0 }); }}>Edit</button>
                <button type="button" disabled={busy} className="btn-line !py-1.5" onClick={() => void run(() => adminFetch(`/api/v1/admin/${kind}/${item.id}`, "PUT", { active: !item.active }), item.active ? "Hidden from the shop" : "Showing in the shop")}>{item.active ? "Hide" : "Show"}</button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
