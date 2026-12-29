import Link from "next/link";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/constants";
import { whatsappLink } from "@/lib/utils";

export function Footer({ store }: { store: { whatsapp: string | null; phone: string | null; email: string | null } }) {
  return (
    <footer className="mt-10 bg-ink-900 pb-20 text-sm text-ink-200 md:pb-0">
      <div className="wrap grid gap-8 py-10 sm:grid-cols-3">
        <div>
          <p className="font-display text-lg font-extrabold text-white">{SITE_NAME}</p>
          <p className="mt-2 max-w-xs text-ink-300">{SITE_TAGLINE}</p>
        </div>
        <ul className="space-y-2">
          <li><Link href="/welcome" className="hover:text-white">About Enkays</Link></li>
          <li><Link href="/categories" className="hover:text-white">All categories</Link></li>
          <li><Link href="/track" className="hover:text-white">Track your order</Link></li>
        </ul>
        <ul className="space-y-2">
          {store.whatsapp && <li><a href={whatsappLink(store.whatsapp, "Hello Enkays, I have a question.")} className="hover:text-white">Chat on WhatsApp</a></li>}
          {store.phone && <li><a href={`tel:${store.phone.replace(/[^+\d]/g, "")}`} className="hover:text-white">Call {store.phone}</a></li>}
          {store.email && <li><a href={`mailto:${store.email}`} className="hover:text-white">{store.email}</a></li>}
        </ul>
      </div>
      <p className="wrap border-t border-white/10 py-4 text-xs text-ink-400">© {new Date().getFullYear()} {SITE_NAME}</p>
    </footer>
  );
}
