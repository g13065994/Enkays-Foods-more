"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ProductImage } from "@/components/shop/ProductImage";
import { adminFetch, errorMessage } from "@/lib/admin-fetch";
import { resizeImage } from "@/lib/resize-image";
import { slugify } from "@/lib/utils";
import { VariantEditor, type Variant } from "./VariantEditor";

type Picture = { id: string; secureUrl: string; alt?: string | null };
type Product = {
  id: string; name: string; slug: string; description: string; shortDescription: string | null; price: number; compareAtPrice: number | null;
  sku: string; stock: number; status: string; featured: boolean; categoryId: string | null; brandId: string | null;
  salesMethod: string; priceVisibility: string; images: Picture[]; variants: Variant[];
};
type Props = {
  product?: Product;
  categories: { id: string; name: string }[];
  brands: { id: string; name: string; categoryAssignments: { categoryId: string }[] }[];
};

const STATUSES = [["PUBLISHED", "Live in the shop"], ["OUT_OF_STOCK", "Shown as out of stock"], ["COMING_SOON", "Shown as coming soon"], ["DRAFT", "Hidden (draft)"]];
const toKobo = (value: string) => (value.trim() === "" ? null : Math.round(Number(value) * 100));
const toNaira = (value: number | null | undefined) => (value ? String(value / 100) : "");

export function ProductForm({ product, categories, brands }: Props) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: product?.name ?? "",
    slug: product?.slug ?? "",
    sku: product?.sku ?? "",
    price: toNaira(product?.price),
    compareAtPrice: toNaira(product?.compareAtPrice),
    stock: String(product?.stock ?? ""),
    status: STATUSES.some(([v]) => v === product?.status) ? product!.status : product ? "DRAFT" : "PUBLISHED",
    categoryId: product?.categoryId ?? "",
    brandId: product?.brandId ?? "",
    salesMethod: product?.salesMethod ?? "WHATSAPP",
    priceVisibility: product?.priceVisibility ?? "SHOW_PRICE",
    shortDescription: product?.shortDescription ?? "",
    description: product?.description ?? "",
    featured: product?.featured ?? false,
  });
  const [images, setImages] = useState<Picture[]>(product?.images ?? []);
  const [queued, setQueued] = useState<File[]>([]);
  const [busy, setBusy] = useState("");
  const set = (changes: Partial<typeof form>) => setForm((f) => ({ ...f, ...changes }));

  // A brand is offered only for the categories it has been assigned to.
  const brandChoices = brands.filter((b) => b.categoryAssignments.some((a) => a.categoryId === form.categoryId));

  async function uploadTo(productId: string, files: File[]) {
    for (const [i, file] of files.entries()) {
      setBusy(`Uploading photo ${i + 1} of ${files.length}…`);
      const body = new FormData();
      body.append("file", await resizeImage(file));
      body.append("productId", productId);
      const picture = await adminFetch<Picture>("/api/v1/admin/media/upload", "POST", body);
      setImages((list) => [...list, picture]);
    }
  }

  async function chooseFiles(input: HTMLInputElement) {
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (!files.length) return;
    if (!product) return setQueued((list) => [...list, ...files]);
    try {
      await uploadTo(product.id, files);
      toast.success("Photos uploaded");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy("");
    }
  }

  async function pictureAction(picture: Picture, action: "main" | "remove") {
    if (action === "remove" && !window.confirm("Remove this photo?")) return;
    setBusy("Updating photos…");
    try {
      await adminFetch(`/api/v1/admin/media/${picture.id}`, action === "main" ? "PATCH" : "DELETE");
      setImages((list) => (action === "main" ? [picture, ...list.filter((p) => p.id !== picture.id)] : list.filter((p) => p.id !== picture.id)));
      toast.success(action === "main" ? "Main photo changed" : "Photo removed");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy("");
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy("Saving…");
    let saved: { id: string };
    try {
      saved = await adminFetch(product ? `/api/v1/admin/products/${product.id}` : "/api/v1/admin/products", product ? "PUT" : "POST", {
        ...form,
        slug: slugify(form.slug || form.name),
        sku: form.sku.trim() || `${slugify(form.name).slice(0, 20).toUpperCase()}-${Date.now().toString(36).slice(-4).toUpperCase()}`,
        price: toKobo(form.price) ?? 0,
        compareAtPrice: toKobo(form.compareAtPrice),
        stock: Number(form.stock || 0),
        categoryId: form.categoryId || null,
        brandId: brandChoices.some((b) => b.id === form.brandId) ? form.brandId : null,
        shortDescription: form.shortDescription || null,
        published: form.status !== "DRAFT",
      });
    } catch (error) {
      toast.error(errorMessage(error));
      return setBusy("");
    }
    try {
      if (!product && queued.length) await uploadTo(saved.id, queued);
      toast.success("Product saved");
    } catch (error) {
      toast.error(`Product saved, but a photo failed. ${errorMessage(error)}`);
    }
    setBusy("");
    if (!product) router.replace(`/admin/products/${saved.id}`);
    router.refresh();
  }

  const label = "block text-sm font-bold";
  const hint = "mt-1 block text-xs font-normal text-ink-500";

  return (
    <form onSubmit={submit} className="space-y-4">
      <section className="panel grid gap-4 p-4 md:grid-cols-2">
        <label className={`${label} md:col-span-2`}>Product name
          <input required minLength={2} value={form.name} onChange={(e) => set({ name: e.target.value, ...(!product && form.slug === slugify(form.name) ? { slug: slugify(e.target.value) } : {}) })} className="field mt-1 font-normal" />
        </label>
        <label className={`${label} md:col-span-2`}>Short description (optional)
          <input maxLength={500} value={form.shortDescription} onChange={(e) => set({ shortDescription: e.target.value })} className="field mt-1 font-normal" />
        </label>
        <label className={`${label} md:col-span-2`}>Description
          <textarea required rows={5} value={form.description} onChange={(e) => set({ description: e.target.value })} className="field mt-1 font-normal" />
        </label>
      </section>

      <section className="panel grid gap-4 p-4 md:grid-cols-2">
        <h2 className="font-extrabold md:col-span-2">Price and stock</h2>
        <label className={label}>Price (₦)
          <input type="number" inputMode="decimal" min="0" step="0.01" required={form.priceVisibility === "SHOW_PRICE" && form.status !== "DRAFT"} value={form.price} onChange={(e) => set({ price: e.target.value })} className="field mt-1 font-normal" />
        </label>
        <label className={label}>Old price (₦, optional)
          <input type="number" inputMode="decimal" min="0" step="0.01" value={form.compareAtPrice} onChange={(e) => set({ compareAtPrice: e.target.value })} className="field mt-1 font-normal" />
          <span className={hint}>Higher than the price to show it as a deal.</span>
        </label>
        <label className={label}>Show the price?
          <select value={form.priceVisibility} onChange={(e) => set({ priceVisibility: e.target.value })} className="field mt-1 font-normal"><option value="SHOW_PRICE">Show price</option><option value="CONTACT_FOR_PRICE">Ask for price</option></select>
        </label>
        <label className={label}>Stock
          <input type="number" min="0" step="1" required value={form.stock} onChange={(e) => set({ stock: e.target.value })} className="field mt-1 font-normal" />
          {Boolean(product?.variants.some((v) => v.active)) && <span className={hint}>This product has options, so each option&apos;s stock is used instead.</span>}
        </label>
        <label className={label}>Availability
          <select value={form.status} onChange={(e) => set({ status: e.target.value })} className="field mt-1 font-normal">{STATUSES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
        </label>
        <label className={label}>How customers order
          <select value={form.salesMethod} onChange={(e) => set({ salesMethod: e.target.value })} className="field mt-1 font-normal"><option value="WHATSAPP">Cart and WhatsApp</option><option value="PHONE">Phone call only</option><option value="DISABLED">Can&apos;t order now</option></select>
        </label>
      </section>

      <section className="panel grid gap-4 p-4 md:grid-cols-2">
        <h2 className="font-extrabold md:col-span-2">Organise</h2>
        <label className={label}>Category
          <select value={form.categoryId} onChange={(e) => set({ categoryId: e.target.value, brandId: "" })} className="field mt-1 font-normal"><option value="">No category</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        </label>
        <label className={label}>Brand
          <select value={form.brandId} disabled={!brandChoices.length} onChange={(e) => set({ brandId: e.target.value })} className="field mt-1 font-normal">
            <option value="">{!form.categoryId ? "Choose a category first" : brandChoices.length ? "No brand" : "No brands for this category"}</option>
            {brandChoices.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <span className={hint}>Assign brands to categories under Categories &amp; brands.</span>
        </label>
        <label className={label}>Web address
          <input value={form.slug} onChange={(e) => set({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-") })} className="field mt-1 font-normal" />
          <span className={hint}>/products/{slugify(form.slug || form.name) || "…"}</span>
        </label>
        <label className={label}>SKU
          <input value={form.sku} onChange={(e) => set({ sku: e.target.value })} placeholder="Made for you if empty" className="field mt-1 font-normal" />
        </label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.featured} onChange={(e) => set({ featured: e.target.checked })} />List this product first</label>
      </section>

      <section className="panel p-4">
        <h2 className="font-extrabold">Photos</h2>
        <p className="text-sm text-ink-500">The first photo is the main one. Large photos are shrunk before upload.</p>
        <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple disabled={Boolean(busy)} aria-label="Add photos" onChange={(e) => void chooseFiles(e.currentTarget)} className="mt-3 w-full text-sm" />
        {queued.length > 0 && !product && (
          <ul className="mt-3 space-y-1 text-sm">{queued.map((file, i) => <li key={`${file.name}-${i}`} className="flex justify-between gap-3"><span className="truncate">{file.name} (uploads when you save)</span><button type="button" className="font-bold text-red-700" onClick={() => setQueued((l) => l.filter((_, n) => n !== i))}>Remove</button></li>)}</ul>
        )}
        {images.length > 0 && (
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {images.map((picture, i) => (
              <li key={picture.id} className="overflow-hidden rounded-md border border-ink-200">
                <ProductImage src={picture.secureUrl} alt={picture.alt ?? form.name} className="aspect-square w-full" />
                <div className="flex justify-between px-2 py-1.5 text-xs font-bold">
                  {i === 0 ? <span className="text-enkays-700">Main photo</span> : <button type="button" disabled={Boolean(busy)} onClick={() => void pictureAction(picture, "main")}>Make main</button>}
                  <button type="button" disabled={Boolean(busy)} onClick={() => void pictureAction(picture, "remove")} className="text-red-700">Remove</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {product ? <VariantEditor productId={product.id} initial={product.variants} /> : <p className="text-sm text-ink-500">Save the product first to add sizes or other options.</p>}

      <div className="sticky bottom-0 flex items-center justify-end gap-3 border-t border-ink-200 bg-ink-100 py-3">
        {busy && <span role="status" className="mr-auto text-sm text-ink-500">{busy}</span>}
        <button type="button" onClick={() => router.push("/admin/products")} className="btn-line">Cancel</button>
        <button disabled={Boolean(busy)} className="btn-green">Save product</button>
      </div>
    </form>
  );
}
