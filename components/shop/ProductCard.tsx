import Link from "next/link";
import { Star } from "lucide-react";
import { availability, averageRating, type CardProduct } from "@/lib/shop";
import { discountPercent, formatPrice } from "@/lib/utils";
import { AddToCart } from "./AddToCart";
import { ProductImage } from "./ProductImage";

export function ProductCard({ product }: { product: CardProduct }) {
  const stock = availability(product);
  const showPrice = product.priceVisibility === "SHOW_PRICE";
  const off = showPrice ? discountPercent(product.price, product.compareAtPrice) : null;
  const rating = averageRating(product.reviews);
  const image = product.images[0]?.secureUrl ?? null;
  const href = `/products/${product.slug}`;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-lg border border-ink-100 bg-white transition-shadow hover:shadow-[0_6px_24px_rgba(6,53,34,.14)]">
      <Link href={href} className="flex flex-1 flex-col">
        <div className="relative aspect-square overflow-hidden bg-enkays-50">
          <ProductImage src={image} alt={product.images[0]?.alt ?? product.name} className={`h-full w-full ${stock.inStock ? "" : "opacity-55"}`} />
          {off && <span className="absolute right-2 top-2 rounded bg-palm-50 px-1.5 py-0.5 text-xs font-extrabold text-palm-700">-{off}%</span>}
        </div>
        <div className="flex flex-1 flex-col gap-1 p-2.5 sm:p-3">
          <h3 className="line-clamp-2 text-sm leading-5 text-ink-700">{product.name}</h3>
          {showPrice ? (
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-display text-lg font-extrabold">{formatPrice(product.price)}</span>
              {off && <s className="text-xs text-ink-400">{formatPrice(product.compareAtPrice!)}</s>}
            </p>
          ) : (
            <p className="font-display text-base font-extrabold">Ask for price</p>
          )}
          {rating !== null && (
            <p className="flex items-center gap-1 text-xs text-ink-500">
              <Star size={13} className="fill-garri-400 text-garri-400" aria-hidden />
              {rating.toFixed(1)} ({product.reviews.length})
            </p>
          )}
          <p className={`text-xs ${stock.inStock ? (stock.label === "In stock" ? "text-enkays-600" : "text-palm-700") : "text-ink-500"}`}>{stock.label}</p>
        </div>
      </Link>
      <div className="px-2.5 pb-2.5 sm:px-3 sm:pb-3">
        {stock.inStock && product.salesMethod === "WHATSAPP" && !product.variants.length ? (
          <AddToCart className="w-full !px-2" item={{ productId: product.id, variantId: null, slug: product.slug, name: product.name, option: null, image, price: showPrice ? product.price : null, stock: product.stock }} />
        ) : (
          <Link href={href} className="btn-line w-full">{stock.inStock && product.variants.length ? "Choose option" : "View item"}</Link>
        )}
      </div>
    </article>
  );
}

export function ProductGrid({ products, className = "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5" }: { products: CardProduct[]; className?: string }) {
  return (
    <div className={`grid gap-2 sm:gap-3 ${className}`}>
      {products.map((p) => <ProductCard key={p.id} product={p} />)}
    </div>
  );
}
