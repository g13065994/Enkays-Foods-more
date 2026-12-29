import { cache } from "react";
import { ProductStatus, type Prisma } from "@prisma/client";
import { db } from "@/lib/db";

export const VISIBLE_STATUSES: ProductStatus[] = [ProductStatus.PUBLISHED, ProductStatus.OUT_OF_STOCK, ProductStatus.COMING_SOON];
export const visibleProducts = { published: true, status: { in: VISIBLE_STATUSES } } satisfies Prisma.ProductWhereInput;

export const cardInclude = {
  images: { orderBy: { position: "asc" }, take: 1 },
  variants: { where: { active: true }, select: { stock: true } },
  reviews: { where: { status: "APPROVED" }, select: { rating: true } },
} satisfies Prisma.ProductInclude;

export type CardProduct = Prisma.ProductGetPayload<{ include: typeof cardInclude }>;

/** Store contact details, editable under Admin → Store settings. */
export const getStore = cache(async () => {
  const settings = await db.siteSettings.findUnique({ where: { id: 1 } }).catch(() => null);
  return {
    whatsapp: settings?.whatsappNumber || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || null,
    phone: settings?.phoneNumber || null,
    email: settings?.supportEmail || null,
    orderPrefix: settings?.orderPrefix || "ENK",
  };
});

/** Active top-level categories with their active children. */
export const getCategories = cache(async () =>
  db.category
    .findMany({
      where: { active: true, parentId: null },
      orderBy: [{ position: "asc" }, { name: "asc" }],
      include: { children: { where: { active: true }, orderBy: [{ position: "asc" }, { name: "asc" }] } },
    })
    .catch(() => []),
);

export function availability(product: { status: ProductStatus; stock: number; variants: { stock: number }[] }) {
  if (product.status === "COMING_SOON") return { inStock: false, label: "Coming soon" };
  const stock = product.variants.length ? product.variants.reduce((sum, v) => sum + v.stock, 0) : product.stock;
  if (product.status === "OUT_OF_STOCK" || stock <= 0) return { inStock: false, label: "Out of stock" };
  if (stock <= 5) return { inStock: true, label: `Only ${stock} left` };
  return { inStock: true, label: "In stock" };
}

export function averageRating(reviews: { rating: number }[]) {
  return reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : null;
}
