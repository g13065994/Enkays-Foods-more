import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Star } from "lucide-react";
import { Gallery } from "@/components/shop/Gallery";
import { ProductBuy } from "@/components/shop/ProductBuy";
import { ProductGrid } from "@/components/shop/ProductCard";
import { ReviewForm } from "@/components/shop/ReviewForm";
import { SITE_URL } from "@/lib/constants";
import { db } from "@/lib/db";
import { averageRating, cardInclude, getStore, visibleProducts } from "@/lib/shop";

const getProduct = cache(async (slug: string) =>
  db.product.findFirst({
    where: { ...visibleProducts, slug },
    include: {
      images: { orderBy: { position: "asc" } },
      variants: { where: { active: true }, orderBy: { createdAt: "asc" } },
      category: true,
      brand: true,
      reviews: { where: { status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 30 },
    },
  }),
);

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return { title: "Product not found" };
  return {
    title: product.name,
    description: product.shortDescription || product.description.slice(0, 160),
    openGraph: product.images[0] ? { images: [product.images[0].secureUrl] } : undefined,
  };
}

export default async function ProductPage({ params }: Props) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  const [store, related] = await Promise.all([
    getStore(),
    product.categoryId
      ? db.product.findMany({ where: { ...visibleProducts, categoryId: product.categoryId, id: { not: product.id } }, include: cardInclude, take: 5, orderBy: { createdAt: "desc" } })
      : Promise.resolve([]),
  ]);
  const rating = averageRating(product.reviews);

  return (
    <div className="space-y-4">
      <nav aria-label="Breadcrumb" className="flex flex-wrap gap-1.5 text-sm text-ink-500">
        <Link href="/" className="hover:underline">All products</Link>
        {product.category && <><span aria-hidden>/</span><Link href={`/?category=${encodeURIComponent(product.category.slug)}`} className="hover:underline">{product.category.name}</Link></>}
      </nav>

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_280px]">
        <div className="panel grid gap-5 p-3 sm:p-5 md:grid-cols-2">
          <Gallery images={product.images} name={product.name} />
          <div className="space-y-3">
            {product.brand && <Link href={`/?brand=${encodeURIComponent(product.brand.slug)}`} className="text-sm font-bold text-enkays-700 hover:underline">{product.brand.name}</Link>}
            <h1 className="text-2xl font-extrabold leading-tight sm:text-3xl">{product.name}</h1>
            {rating !== null && <a href="#reviews" className="flex items-center gap-1 text-sm text-ink-500"><Star size={15} className="fill-garri-400 text-garri-400" aria-hidden />{rating.toFixed(1)} from {product.reviews.length} {product.reviews.length === 1 ? "review" : "reviews"}</a>}
            {product.shortDescription && <p className="text-ink-600">{product.shortDescription}</p>}
            <ProductBuy
              product={{ id: product.id, slug: product.slug, name: product.name, price: product.priceVisibility === "SHOW_PRICE" ? product.price : null, compareAtPrice: product.compareAtPrice, stock: product.stock, image: product.images[0]?.secureUrl ?? null, salesMethod: product.salesMethod, sellable: product.status === "PUBLISHED" && product.salesMethod !== "DISABLED" }}
              variants={product.variants.map((v) => ({ id: v.id, name: v.name, value: v.value, price: v.price, stock: v.stock }))}
              whatsapp={store.whatsapp}
              phone={store.phone}
              url={`${SITE_URL}/products/${product.slug}`}
            />
          </div>
        </div>

        <aside className="panel divide-y divide-ink-100 text-sm">
          <div className="p-4"><h2 className="font-extrabold">Delivery or pickup</h2><p className="mt-1 text-ink-500">Choose at checkout. We confirm the delivery fee and timing with you on WhatsApp.</p></div>
          <div className="p-4"><h2 className="font-extrabold">Payment</h2><p className="mt-1 text-ink-500">No online payment. You agree how to pay when we confirm your order.</p></div>
        </aside>
      </div>

      <section className="panel p-4 sm:p-5">
        <h2 className="text-lg font-extrabold">Product details</h2>
        <p className="mt-2 max-w-prose whitespace-pre-line text-ink-700">{product.description}</p>
        <dl className="mt-4 grid max-w-sm grid-cols-[100px_1fr] gap-y-1 text-sm">
          <dt className="text-ink-500">SKU</dt><dd>{product.sku}</dd>
          {product.brand && <><dt className="text-ink-500">Brand</dt><dd>{product.brand.name}</dd></>}
        </dl>
      </section>

      <section id="reviews" className="panel grid scroll-mt-32 gap-6 p-4 sm:p-5 md:grid-cols-2">
        <div>
          <h2 className="text-lg font-extrabold">Customer reviews</h2>
          {product.reviews.length === 0 ? <p className="mt-2 text-sm text-ink-500">No reviews yet. Yours would be the first.</p> : (
            <ul className="mt-2 divide-y divide-ink-100">
              {product.reviews.map((r) => (
                <li key={r.id} className="py-3 text-sm">
                  <p className="flex" aria-label={`${r.rating} out of 5 stars`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={14} aria-hidden className={n <= r.rating ? "fill-garri-400 text-garri-400" : "text-ink-200"} />)}</p>
                  {r.title && <p className="mt-1 font-bold">{r.title}</p>}
                  <p className="mt-1 text-ink-700">{r.content}</p>
                  <p className="mt-1 text-xs text-ink-400">{r.createdAt.toLocaleDateString("en-NG", { dateStyle: "medium" })}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
        <ReviewForm productId={product.id} />
      </section>

      {related.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-extrabold">You may also like</h2>
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  );
}
