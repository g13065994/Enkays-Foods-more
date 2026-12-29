import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderStatusForm } from "@/components/admin/OrderStatusForm";
import { Badge, PageHeader } from "@/components/admin/ui";
import { formatDate } from "@/lib/admin-format";
import { db } from "@/lib/db";
import { hasRole, requireRole } from "@/lib/permissions";
import { formatPrice, whatsappLink } from "@/lib/utils";

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("EDITOR");
  const { id } = await params;
  const order = await db.order.findUnique({ where: { id }, include: { items: true } });
  if (!order) notFound();

  return (
    <>
      <Link href="/admin/orders" className="text-sm font-semibold text-enkays-700 hover:underline">Back to orders</Link>
      <PageHeader title={order.orderNumber} note={`Placed ${formatDate(order.createdAt, true)}`}><Badge value={order.status} /></PageHeader>
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_300px]">
        <section className="panel p-4">
          <h2 className="font-extrabold">Items</h2>
          <ul className="divide-y divide-ink-100 text-sm">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-3 py-3">
                <span>{item.productId ? <Link href={`/admin/products/${item.productId}`} className="font-semibold hover:underline">{item.productNameSnapshot}</Link> : <b>{item.productNameSnapshot}</b>}<span className="block text-xs text-ink-500">{item.skuSnapshot} · {item.quantity} × {item.unitPrice ? formatPrice(item.unitPrice) : "price to confirm"}</span></span>
                <b className="shrink-0">{item.unitPrice ? formatPrice(item.total) : "To confirm"}</b>
              </li>
            ))}
          </ul>
          <p className="flex justify-between border-t border-ink-100 pt-3 font-extrabold"><span>Total</span><span>{formatPrice(order.total)}</span></p>
          <p className="mt-3 text-xs text-ink-500">Stock does not change on its own. After confirming, update it on each product.</p>
        </section>
        <div className="space-y-4">
          <section className="panel p-4 text-sm">
            <h2 className="font-extrabold">Customer</h2>
            <p className="mt-2 font-semibold">{order.customerName}</p>
            <p><a href={`tel:${order.customerPhone.replace(/[^+\d]/g, "")}`} className="underline">{order.customerPhone}</a></p>
            {order.customerEmail && <p><a href={`mailto:${order.customerEmail}`} className="underline">{order.customerEmail}</a></p>}
            {order.notes && <p className="mt-3 whitespace-pre-line border-t border-ink-100 pt-3">{order.notes}</p>}
            <a href={whatsappLink(order.customerPhone, `Hello ${order.customerName}, this is Enkays about your order ${order.orderNumber}.`)} target="_blank" rel="noopener noreferrer" className="btn-green mt-3 w-full">Message on WhatsApp</a>
          </section>
          <section className="panel p-4">
            <h2 className="font-extrabold">Update order</h2>
            <OrderStatusForm id={order.id} status={order.status} paymentStatus={order.paymentStatus} canEdit={hasRole(user.role, "ADMIN")} />
          </section>
        </div>
      </div>
    </>
  );
}
