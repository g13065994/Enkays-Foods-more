import Link from "next/link";
import { Badge, PageHeader } from "@/components/admin/ui";
import { formatDate } from "@/lib/admin-format";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/permissions";
import { formatPrice } from "@/lib/utils";

export default async function AdminDashboardPage() {
  await requireRole("EDITOR");
  const [newOrders, live, lowStock, pendingReviews, revenue, recent, low, settings] = await Promise.all([
    db.order.count({ where: { status: "PENDING" } }),
    db.product.count({ where: { published: true, status: "PUBLISHED" } }),
    db.product.count({ where: { published: true, stock: { lte: 5 }, variants: { none: { active: true } } } }),
    db.review.count({ where: { status: "PENDING" } }),
    db.order.aggregate({ where: { status: { not: "CANCELLED" }, paymentStatus: "PAID" }, _sum: { total: true } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
    db.product.findMany({ where: { published: true, stock: { lte: 5 }, variants: { none: { active: true } } }, orderBy: { stock: "asc" }, take: 5, select: { id: true, name: true, stock: true } }),
    db.siteSettings.findUnique({ where: { id: 1 } }),
  ]);
  const number = settings?.whatsappNumber ?? "";
  const cards = [
    ["New orders", newOrders, "/admin/orders?status=PENDING"],
    ["Live products", live, "/admin/products?status=PUBLISHED"],
    ["Low stock", lowStock, "/admin/products?stock=low"],
    ["Reviews to check", pendingReviews, "/admin/reviews"],
  ] as const;

  return (
    <>
      <PageHeader title="Dashboard"><Link href="/admin/products/new" className="btn-green">Add product</Link></PageHeader>
      {(!number || number.endsWith("8000000000")) && <p className="rounded-lg bg-garri-100 p-4 text-sm font-semibold">Customers can&apos;t send orders to you until you add your real WhatsApp number. <Link href="/admin/settings" className="underline">Add it in Store settings</Link>.</p>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(([label, value, href]) => <Link key={label} href={href} className="panel p-4 hover:border-enkays-400"><p className="text-sm text-ink-500">{label}</p><p className="mt-1 font-display text-3xl font-extrabold">{value}</p></Link>)}
      </div>
      <div className="panel p-4"><p className="text-sm text-ink-500">Money received (orders marked paid)</p><p className="font-display text-3xl font-extrabold">{formatPrice(revenue._sum.total ?? 0)}</p></div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="panel p-4">
          <h2 className="font-extrabold">Latest orders</h2>
          {recent.length === 0 ? <p className="mt-2 text-sm text-ink-500">No orders yet.</p> : (
            <ul className="mt-1 divide-y divide-ink-100">{recent.map((o) => <li key={o.id}><Link href={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:bg-ink-50"><span><b className="block">{o.customerName}</b><span className="text-ink-500">{formatDate(o.createdAt, true)}</span></span><span className="text-right"><b className="block">{formatPrice(o.total)}</b><Badge value={o.status} /></span></Link></li>)}</ul>
          )}
        </section>
        <section className="panel p-4">
          <h2 className="font-extrabold">Running low</h2>
          {low.length === 0 ? <p className="mt-2 text-sm text-ink-500">Nothing is running low.</p> : (
            <ul className="mt-1 divide-y divide-ink-100">{low.map((p) => <li key={p.id}><Link href={`/admin/products/${p.id}`} className="flex justify-between gap-3 py-2.5 text-sm hover:bg-ink-50"><span>{p.name}</span><b className="text-palm-700">{p.stock} left</b></Link></li>)}</ul>
          )}
        </section>
      </div>
    </>
  );
}
