import { revalidatePath } from "next/cache";
import { ReviewStatus } from "@prisma/client";
import { z } from "zod";
import { Badge, PageHeader, Pager, Tabs, queryHref, statusLabel } from "@/components/admin/ui";
import { formatDate } from "@/lib/admin-format";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/permissions";

const PER_PAGE = 20;

async function moderate(formData: FormData) {
  "use server";
  const actor = await requireRole("EDITOR");
  const { id, status } = z.object({ id: z.string().cuid(), status: z.enum(["APPROVED", "REJECTED"]) }).parse(Object.fromEntries(formData));
  await db.review.update({ where: { id }, data: { status } });
  await db.auditLog.create({ data: { userId: actor.id, action: status, resource: "Review", resourceId: id } });
  revalidatePath("/admin/reviews");
}

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  await requireRole("EDITOR");
  const params = await searchParams;
  const status = Object.values(ReviewStatus).find((s) => s === params.status) ?? "PENDING";
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);
  const [reviews, total] = await Promise.all([
    db.review.findMany({ where: { status }, include: { product: { select: { name: true } } }, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER_PAGE, take: PER_PAGE }),
    db.review.count({ where: { status } }),
  ]);
  return (
    <>
      <PageHeader title="Reviews" note="Only approved reviews show in the shop." />
      <Tabs current={status} tabs={Object.values(ReviewStatus).map((s) => ({ value: s, label: s === "PENDING" ? "Waiting" : statusLabel(s), href: queryHref("/admin/reviews", { status: s }) }))} />
      {reviews.length === 0 && <p className="panel p-8 text-center text-sm text-ink-500">{status === "PENDING" ? "No reviews are waiting." : "Nothing here."}</p>}
      {reviews.map((r) => (
        <article key={r.id} className="panel p-4 text-sm">
          <p className="flex flex-wrap items-center gap-2"><b>{r.product.name}</b><span>{r.rating}/5</span><Badge value={r.status} /><span className="text-ink-500">{formatDate(r.createdAt)}</span></p>
          <p className="mt-2 whitespace-pre-line">{r.content}</p>
          <div className="mt-3 flex gap-2">
            {(["APPROVED", "REJECTED"] as const).filter((next) => next !== r.status).map((next) => (
              <form key={next} action={moderate}>
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="status" value={next} />
                <button className={next === "APPROVED" ? "btn-green" : "btn-line"}>{next === "APPROVED" ? "Approve" : "Reject"}</button>
              </form>
            ))}
          </div>
        </article>
      ))}
      <Pager page={page} total={total} perPage={PER_PAGE} href={(n) => queryHref("/admin/reviews", { status, page: n })} />
    </>
  );
}
