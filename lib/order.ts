import { z } from "zod";
import type { ProductStatus, PriceVisibility, SalesMethod } from "@prisma/client";

export const cartLineSchema = z.object({
  productId: z.string().min(1).max(60),
  variantId: z.string().min(1).max(60).nullish(),
  quantity: z.number().int().min(1).max(99),
});
export const cartSchema = z.array(cartLineSchema).min(1, "Your cart is empty").max(50);

export const checkoutSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name").max(160),
    phone: z.string().trim().max(30).refine((v) => v.replace(/\D/g, "").length >= 10, "Enter a phone number with at least 10 digits"),
    email: z.union([z.literal(""), z.string().trim().email("Enter a valid email address").max(254)]).optional(),
    fulfilment: z.enum(["delivery", "pickup"]),
    address: z.string().trim().max(500).optional(),
    notes: z.string().trim().max(1000).optional(),
    items: cartSchema,
  })
  .refine((v) => v.fulfilment === "pickup" || (v.address?.length ?? 0) >= 5, { message: "Enter your delivery address", path: ["address"] });

export type CartLine = z.infer<typeof cartLineSchema>;

export type PricableProduct = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  stock: number;
  status: ProductStatus;
  salesMethod: SalesMethod;
  priceVisibility: PriceVisibility;
  images: { secureUrl: string }[];
  variants: { id: string; name: string; value: string; sku: string | null; price: number | null; stock: number }[];
};

export type PricedLine = {
  productId: string;
  variantId: string | null;
  slug: string;
  name: string;
  option: string | null;
  sku: string;
  image: string | null;
  quantity: number;
  /** null means the price is confirmed on WhatsApp */
  unitPrice: number | null;
  stock: number;
  problem: string | null;
};

/** Prices a cart from database records. Client-supplied prices are never used. */
export function priceCart(lines: CartLine[], products: PricableProduct[]) {
  const merged = new Map<string, CartLine>();
  for (const line of lines) {
    const key = `${line.productId}:${line.variantId ?? ""}`;
    const previous = merged.get(key);
    merged.set(key, previous ? { ...line, quantity: previous.quantity + line.quantity } : line);
  }

  const priced: PricedLine[] = [...merged.values()].map((line) => {
    const product = products.find((p) => p.id === line.productId);
    if (!product) {
      return { productId: line.productId, variantId: line.variantId ?? null, slug: "", name: "Unavailable item", option: null, sku: "", image: null, quantity: line.quantity, unitPrice: null, stock: 0, problem: "This item is no longer available" };
    }
    const variant = product.variants.find((v) => v.id === line.variantId);
    const stock = variant ? variant.stock : product.stock;
    let problem: string | null = null;
    if (product.salesMethod !== "WHATSAPP") problem = "This item can't be ordered online";
    else if (product.variants.length ? !variant : Boolean(line.variantId)) problem = "Choose an option again on the product page";
    else if (product.status !== "PUBLISHED" || stock <= 0) problem = "Out of stock";
    else if (line.quantity > stock) problem = `Only ${stock} left`;

    return {
      productId: product.id,
      variantId: variant?.id ?? null,
      slug: product.slug,
      name: product.name,
      option: variant ? `${variant.name}: ${variant.value}` : null,
      sku: variant?.sku || product.sku,
      image: product.images[0]?.secureUrl ?? null,
      quantity: line.quantity,
      unitPrice: product.priceVisibility === "SHOW_PRICE" ? (variant?.price ?? product.price) : null,
      stock,
      problem,
    };
  });

  return {
    lines: priced,
    total: priced.reduce((sum, l) => sum + (l.problem ? 0 : (l.unitPrice ?? 0) * l.quantity), 0),
    hasUnpriced: priced.some((l) => l.unitPrice === null && !l.problem),
    ok: priced.every((l) => !l.problem),
  };
}
