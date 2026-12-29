import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { PageHeader, Pager, queryHref } from "@/components/admin/ui";
import { formatDate } from "@/lib/admin-format";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/permissions";
import { whatsappLink } from "@/lib/utils";

const PER_PAGE = 25;

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireRole("EDITOR");
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);
  const where: Prisma.CustomerWhereInput = q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }] } : {};
  const [customers, total] = await Promise.all([
    db.customer.findMany({ where, include: { _count: { select: { orders: true } } }, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER_PAGE, take: PER_PAGE }),
    db.customer.count({ where }),
  ]);
  return (
    <>
      <PageHeader title="Customers" note="Everyone who has placed an order." />
      <form key={q} className="flex gap-2"><input name="q" defaultValue={q} placeholder="Name or phone" aria-label="Search customers" className="field" /><button className="btn-line">Search</button></form>
      {customers.length === 0 ? <p className="panel p-8 text-center text-sm text-ink-500">{q ? "No customers match." : "No customers yet."}</p> : (
        <ul className="panel divide-y divide-ink-100">
          {customers.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
              <span><b className="block">{c.name}</b><span className="text-ink-500">{c.phone ?? c.email ?? "No contact"} · since {formatDate(c.createdAt)}</span></span>
              <span className="ml-auto flex gap-2">
                {c.phone && <Link href={queryHref("/admin/orders", { q: c.phone })} className="btn-line !py-1.5">{c._count.orders} {c._count.orders === 1 ? "order" : "orders"}</Link>}
                {c.phone && <a href={whatsappLink(c.phone, `Hello ${c.name}, this is Enkays.`)} target="_blank" rel="noopener noreferrer" className="btn-green !py-1.5">WhatsApp</a>}
              </span>
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} total={total} perPage={PER_PAGE} href={(n) => queryHref("/admin/customers", { q, page: n })} />
    </>
  );
}
