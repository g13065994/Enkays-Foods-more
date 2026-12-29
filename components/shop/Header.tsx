"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, ShoppingCart, PackageSearch, Home, LayoutGrid, MessageCircle, Phone } from "lucide-react";
import { useCart } from "./cart";

function SearchForm({ className }: { className: string }) {
  return (
    <form action="/" role="search" className={`flex gap-2 ${className}`}>
      <label className="relative flex-1">
        <span className="sr-only">Search products</span>
        <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" aria-hidden />
        <input name="q" placeholder="Search rice, beans, oil…" className="field !border-0 !pl-9 text-ink-900" />
      </label>
      <button className="btn bg-garri-300 text-ink-950 hover:bg-garri-400">Search</button>
    </form>
  );
}

export function Header({ phone }: { phone: string | null }) {
  const { count } = useCart();
  return (
    <header className="sticky top-0 z-40 bg-enkays-800 text-white">
      <div className="wrap flex items-center gap-4 py-3">
        <Link href="/" className="shrink-0 font-display text-2xl font-extrabold leading-none tracking-tight" aria-label="Enkays Foods & More, home">
          Enkays<span className="block text-[11px] font-semibold tracking-normal text-garri-300">Foods &amp; More</span>
        </Link>
        <SearchForm className="hidden max-w-2xl flex-1 md:flex" />
        <nav aria-label="Account and cart" className="ml-auto flex items-center gap-1 text-sm font-semibold">
          {phone && (
            <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="hidden items-center gap-1.5 rounded-md px-3 py-2 hover:bg-white/10 lg:flex"><Phone size={17} aria-hidden />{phone}</a>
          )}
          <Link href="/track" className="flex items-center gap-1.5 rounded-md px-3 py-2 hover:bg-white/10"><PackageSearch size={19} aria-hidden /><span className="hidden sm:inline">Track order</span><span className="sr-only sm:hidden">Track order</span></Link>
          <Link href="/cart" className="relative flex items-center gap-1.5 rounded-md px-3 py-2 hover:bg-white/10" aria-label={`Cart, ${count} items`}>
            <ShoppingCart size={20} aria-hidden /><span className="hidden sm:inline">Cart</span>
            {count > 0 && <span className="absolute -top-0.5 left-6 min-w-5 rounded-full bg-palm-500 px-1.5 text-center text-[11px] font-extrabold leading-5">{count}</span>}
          </Link>
        </nav>
      </div>
      <SearchForm className="wrap pb-3 md:hidden" />
    </header>
  );
}

export function MobileNav({ whatsappUrl }: { whatsappUrl: string | null }) {
  const pathname = usePathname();
  const { count } = useCart();
  // Product and checkout pages have their own primary action at the bottom.
  if (pathname.startsWith("/checkout")) return null;
  const link = (href: string) => `relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${pathname === href ? "text-enkays-700" : "text-ink-500"}`;
  return (
    <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-ink-100 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      <Link href="/" className={link("/")}><Home size={20} aria-hidden />Shop</Link>
      <Link href="/categories" className={link("/categories")}><LayoutGrid size={20} aria-hidden />Categories</Link>
      <Link href="/cart" className={link("/cart")}><ShoppingCart size={20} aria-hidden />Cart{count > 0 ? ` (${count})` : ""}</Link>
      {whatsappUrl && <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={link("#")}><MessageCircle size={20} aria-hidden />WhatsApp</a>}
    </nav>
  );
}
