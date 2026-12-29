import { z } from "zod";

export const authLoginSchema = z.object({ email: z.string().email().max(254), password: z.string().min(8).max(128) });

export const productSchema = z.object({
  name: z.string().trim().min(2).max(180),
  slug: z.string().trim().min(2).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().min(1),
  shortDescription: z.string().trim().max(500).optional().nullable(),
  price: z.number().int().nonnegative(),
  compareAtPrice: z.number().int().nonnegative().optional().nullable(),
  currency: z.string().length(3).default("NGN"),
  sku: z.string().trim().min(1).max(80),
  stock: z.number().int().nonnegative(),
  status: z.enum(["DRAFT", "PUBLISHED", "OUT_OF_STOCK", "COMING_SOON"]).default("DRAFT"),
  featured: z.boolean().default(false),
  published: z.boolean().default(false),
  categoryId: z.string().trim().min(1).optional().nullable(),
  brandId: z.string().trim().min(1).optional().nullable(),
  salesMethod: z.enum(["WHATSAPP", "PHONE", "DISABLED"]).default("WHATSAPP"),
  priceVisibility: z.enum(["SHOW_PRICE", "CONTACT_FOR_PRICE"]).default("SHOW_PRICE"),
});

/** Rules that stop a product being sold for nothing or showing a fake discount. */
export const productWriteSchema = productSchema.superRefine((p, ctx) => {
  if (p.status !== "DRAFT" && p.priceVisibility === "SHOW_PRICE" && p.price <= 0) ctx.addIssue({ code: "custom", path: ["price"], message: "Enter a price above 0, or choose Ask for price" });
  if (p.compareAtPrice && p.compareAtPrice <= p.price) ctx.addIssue({ code: "custom", path: ["compareAtPrice"], message: "The old price must be higher than the price, or left empty" });
});

export const productQuerySchema = z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(24), q: z.string().trim().max(180).optional(), categoryId: z.string().cuid().optional(), brandId: z.string().cuid().optional(), featured: z.enum(["true", "false"]).transform((v) => v === "true").optional() });
export const variantSchema = z.object({ name: z.string().trim().min(1).max(80), value: z.string().trim().min(1).max(120), sku: z.string().trim().max(80).optional().nullable(), price: z.number().int().nonnegative().optional().nullable(), stock: z.number().int().nonnegative(), active: z.boolean().default(true), options: z.record(z.string(), z.string()).optional() });
export type ProductInput = z.infer<typeof productSchema>;
