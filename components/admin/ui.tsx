import Link from "next/link";

export function PageHeader({ title, note, children }: { title: string; note?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold">{title}</h1>
        {note && <p className="mt-1 text-sm text-ink-500">{note}</p>}
      </div>
      {children}
    </div>
  );
}

const TONES: Record<string, string> = {
  PENDING: "bg-garri-100 text-ink-900",
  CONTACTED: "bg-blue-100 text-blue-900",
  CONFIRMED: "bg-enkays-100 text-enkays-900",
  PROCESSING: "bg-enkays-100 text-enkays-900",
  SHIPPED: "bg-blue-100 text-blue-900",
  COMPLETED: "bg-enkays-700 text-white",
  PUBLISHED: "bg-enkays-100 text-enkays-900",
  APPROVED: "bg-enkays-100 text-enkays-900",
  PAID: "bg-enkays-100 text-enkays-900",
  CANCELLED: "bg-red-100 text-red-900",
  REJECTED: "bg-red-100 text-red-900",
  OUT_OF_STOCK: "bg-palm-100 text-palm-700",
};

export const STATUS_LABELS: Record<string, string> = { PUBLISHED: "Live", DRAFT: "Hidden", OUT_OF_STOCK: "Out of stock", COMING_SOON: "Coming soon" };
export const statusLabel = (value: string) => STATUS_LABELS[value] ?? value.charAt(0) + value.slice(1).toLowerCase().replaceAll("_", " ");

export function Badge({ value }: { value: string }) {
  return <span className={`inline-block whitespace-nowrap rounded px-2 py-0.5 text-xs font-bold ${TONES[value] ?? "bg-ink-100 text-ink-700"}`}>{statusLabel(value)}</span>;
}

export function Tabs({ tabs, current }: { tabs: { value: string; label: string; href: string }[]; current: string }) {
  return (
    <nav aria-label="Filter" className="flex gap-1 overflow-x-auto">
      {tabs.map((t) => (
        <Link key={t.value} href={t.href} aria-current={t.value === current ? "page" : undefined} className={`shrink-0 rounded-md px-3 py-1.5 text-sm font-semibold ${t.value === current ? "bg-enkays-700 text-white" : "border border-ink-200 bg-white"}`}>{t.label}</Link>
      ))}
    </nav>
  );
}

export function Pager({ page, total, perPage, href }: { page: number; total: number; perPage: number; href: (page: number) => string }) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  if (pages === 1 && page === 1) return null;
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3 text-sm">
      {page > 1 ? <Link href={href(Math.min(page - 1, pages))} className="btn-line">Previous</Link> : <span />}
      <span className="text-ink-500">Page {page} of {pages}</span>
      {page < pages ? <Link href={href(page + 1)} className="btn-line">Next</Link> : <span />}
    </nav>
  );
}

export function queryHref(path: string, params: Record<string, string | number | undefined>) {
  const query = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== "" && v !== 1).map(([k, v]) => [k, String(v)]));
  return query.size ? `${path}?${query}` : path;
}
