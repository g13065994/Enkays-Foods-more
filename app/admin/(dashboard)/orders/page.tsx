import Link from "next/link";
import { OrderStatus, type Prisma } from "@prisma/client";
import { Badge, PageHeader, Pager, Tabs, queryHref, statusLabel } from "@/components/admin/ui";
import { formatDate } from "@/lib/admin-format";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/permissions";
import { formatPrice } from "@/lib/utils";

const PER_PAGE = 25;

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  await requireRole("EDITOR");
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const status = Object.values(OrderStatus).find((s) => s === params.status);
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);
  const where: Prisma.OrderWhereInput = {
    ...(status ? { status } : {}),
    ...(q ? { OR: [{ orderNumber: { contains: q, mode: "insensitive" } }, { customerName: { contains: q, mode: "insensitive" } }, { customerPhone: { contains: q } }] } : {}),
  };
  const [orders, total] = await Promise.all([
    db.order.findMany({ where, include: { items: { select: { quantity: true } } }, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER_PAGE, take: PER_PAGE }),
    db.order.count({ where }),
  ]);

  return (
    <>
      <PageHeader title="Orders" note={`${total} ${total === 1 ? "order" : "orders"}`} />
      <Tabs current={status ?? ""} tabs={[{ value: "", label: "All", href: queryHref("/admin/orders", { q }) }, ...Object.values(OrderStatus).map((s) => ({ value: s, label: statusLabel(s), href: queryHref("/admin/orders", { q, status: s }) }))]} />
      <form key={q} className="flex gap-2">
        {status && <input type="hidden" name="status" value={status} />}
        <input name="q" defaultValue={q} placeholder="Order number, name or phone" aria-label="Search orders" className="field" />
        <button className="btn-line">Search</button>
      </form>
      {orders.length === 0 ? <p className="panel p-8 text-center text-sm text-ink-500">{q || status ? "No orders match." : "No orders yet. They appear here when customers check out."}</p> : (
        <ul className="panel divide-y divide-ink-100">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm hover:bg-ink-50">
                <span><b className="block">{o.customerName}</b><span className="text-ink-500">{o.orderNumber} · {o.customerPhone}</span><span className="block text-xs text-ink-500">{formatDate(o.createdAt, true)} · {o.items.reduce((n, i) => n + i.quantity, 0)} items</span></span>
                <span className="ml-auto text-right"><b className="block text-base">{formatPrice(o.total)}</b><span className="flex justify-end gap-1">{o.paymentStatus !== "PENDING" && <Badge value={o.paymentStatus} />}<Badge value={o.status} /></span></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} total={total} perPage={PER_PAGE} href={(n) => queryHref("/admin/orders", { q, status, page: n })} />
    </>
  );
}
