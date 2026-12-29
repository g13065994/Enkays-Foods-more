import Link from "next/link";
import { revalidatePath } from "next/cache";
import { ProductStatus, type Prisma } from "@prisma/client";
import { z } from "zod";
import { DeleteProductButton } from "@/components/admin/DeleteProductButton";
import { Badge, PageHeader, Pager, queryHref, statusLabel } from "@/components/admin/ui";
import { ProductImage } from "@/components/shop/ProductImage";
import { db } from "@/lib/db";
import { hasRole, requireRole } from "@/lib/permissions";
import { formatPrice } from "@/lib/utils";

const PER_PAGE = 20;
const STATUSES = ["PUBLISHED", "DRAFT", "OUT_OF_STOCK", "COMING_SOON"] as const;
type Search = { q?: string; status?: string; category?: string; stock?: string; page?: string };

async function updateStock(formData: FormData) {
  "use server";
  const actor = await requireRole("EDITOR");
  const { id, stock } = z.object({ id: z.string().cuid(), stock: z.coerce.number().int().min(0).max(1_000_000) }).parse(Object.fromEntries(formData));
  await db.product.update({ where: { id }, data: { stock } });
  await db.auditLog.create({ data: { userId: actor.id, action: "STOCK", resource: "Product", resourceId: id, metadata: { stock } } });
  revalidatePath("/admin/products");
}

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await requireRole("EDITOR");
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const status = STATUSES.find((s) => s === params.status);
  const low = params.stock === "low";
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);
  const where: Prisma.ProductWhereInput = {
    status: status ?? { not: ProductStatus.ARCHIVED },
    ...(params.category ? { categoryId: params.category } : {}),
    ...(low ? { published: true, stock: { lte: 5 }, variants: { none: { active: true } } } : {}),
    ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }] } : {}),
  };
  const [products, total, categories] = await Promise.all([
    db.product.findMany({ where, include: { images: { orderBy: { position: "asc" }, take: 1 }, category: { select: { name: true } }, variants: { where: { active: true }, select: { stock: true } } }, orderBy: { updatedAt: "desc" }, skip: (page - 1) * PER_PAGE, take: PER_PAGE }),
    db.product.count({ where }),
    db.category.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  const filtered = Boolean(q || status || params.category || low);

  return (
    <>
      <PageHeader title="Products" note={`${total} ${total === 1 ? "product" : "products"}${low ? " running low" : ""}`}><Link href="/admin/products/new" className="btn-green">Add product</Link></PageHeader>
      <form key={JSON.stringify(params)} className="panel grid gap-2 p-3 sm:grid-cols-[1fr_180px_160px_auto]">
        <input name="q" defaultValue={q} placeholder="Search name or SKU" aria-label="Search" className="field" />
        <select name="category" defaultValue={params.category ?? ""} aria-label="Category" className="field"><option value="">All categories</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select name="status" defaultValue={status ?? ""} aria-label="Status" className="field"><option value="">Any status</option>{STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}</select>
        <button className="btn-line">Filter</button>
      </form>
      {filtered && <Link href="/admin/products" className="inline-block text-sm font-semibold text-enkays-700 hover:underline">Clear filters</Link>}
      {products.length === 0 ? <p className="panel p-8 text-center text-sm text-ink-500">{filtered ? "No products match these filters." : "No products yet. Add your first one."}</p> : (
        <ul className="panel divide-y divide-ink-100">
          {products.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 p-3">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md"><ProductImage src={p.images[0]?.secureUrl} alt="" className="h-full w-full !text-[10px]" /></div>
              <div className="min-w-0 flex-1 basis-40">
                <Link href={`/admin/products/${p.id}`} className="font-bold hover:underline">{p.name}</Link>
                <p className="text-xs text-ink-500">{p.sku} · {p.category?.name ?? "No category"}</p>
                <p className="mt-1 flex items-center gap-2 text-sm"><b>{p.priceVisibility === "SHOW_PRICE" ? formatPrice(p.price) : "Ask for price"}</b><Badge value={p.status} /></p>
              </div>
              {p.variants.length ? (
                <p className="text-sm text-ink-500">{p.variants.reduce((n, v) => n + v.stock, 0)} in {p.variants.length} options</p>
              ) : (
                <form key={p.stock} action={updateStock} className="flex items-center gap-1.5">
                  <input type="hidden" name="id" value={p.id} />
                  <label className="text-xs text-ink-500">Stock <input name="stock" type="number" min="0" required defaultValue={p.stock} className="field !w-20 !py-1.5" /></label>
                  <button className="btn-line !py-1.5">Update</button>
                </form>
              )}
              <div className="ml-auto flex items-center gap-3 text-sm">
                <Link href={`/admin/products/${p.id}`} className="btn-line !py-1.5">Edit</Link>
                {hasRole(user.role, "ADMIN") && <DeleteProductButton productId={p.id} productName={p.name} />}
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} total={total} perPage={PER_PAGE} href={(n) => queryHref("/admin/products", { ...params, page: n })} />
    </>
  );
}
