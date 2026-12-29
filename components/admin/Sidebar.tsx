"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SITE_NAME } from "@/lib/constants";

const LINKS = [
  ["/admin/dashboard", "Dashboard"],
  ["/admin/orders", "Orders"],
  ["/admin/products", "Products"],
  ["/admin/categories", "Categories & brands"],
  ["/admin/reviews", "Reviews"],
  ["/admin/customers", "Customers"],
  ["/admin/settings", "Store settings"],
];

export function Sidebar({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <aside className="border-b border-ink-100 bg-white p-3 md:w-56 md:shrink-0 md:border-b-0 md:border-r md:p-4">
      <p className="mb-2 px-2 font-display font-extrabold text-enkays-800 md:mb-5">{SITE_NAME}</p>
      <nav aria-label="Admin navigation" className="flex gap-1 overflow-x-auto text-sm md:flex-col">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} aria-current={pathname.startsWith(href) ? "page" : undefined} className={`shrink-0 rounded-md px-3 py-2 ${pathname.startsWith(href) ? "bg-enkays-700 font-bold text-white" : "text-ink-700 hover:bg-ink-100"}`}>{label}</Link>
        ))}
      </nav>
      <div className="mt-2 flex gap-1 text-sm md:mt-6 md:flex-col md:border-t md:border-ink-100 md:pt-3">
        <a href="/" target="_blank" className="rounded-md px-3 py-2 text-ink-700 hover:bg-ink-100">View shop</a>
        {children}
      </div>
    </aside>
  );
}
