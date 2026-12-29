import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/ProductForm";
import { PageHeader } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/permissions";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("EDITOR");
  const { id } = await params;
  const product = await db.product.findUnique({ where: { id }, include: { images: { orderBy: { position: "asc" } }, variants: { orderBy: { createdAt: "asc" } } } });
  if (!product) notFound();
  // Keep a product's current category and brand selectable even if they have since been hidden.
  const [categories, brands] = await Promise.all([
    db.category.findMany({ where: { OR: [{ active: true }, { id: product.categoryId ?? "" }] }, select: { id: true, name: true }, orderBy: { position: "asc" } }),
    db.brand.findMany({ where: { OR: [{ active: true }, { id: product.brandId ?? "" }] }, select: { id: true, name: true, categoryAssignments: { select: { categoryId: true } } }, orderBy: { name: "asc" } }),
  ]);
  return (
    <>
      <Link href="/admin/products" className="text-sm font-semibold text-enkays-700 hover:underline">Back to products</Link>
      <PageHeader title={product.name}>{product.published && <a href={`/products/${product.slug}`} target="_blank" className="btn-line">View in shop</a>}</PageHeader>
      <ProductForm key={product.id} product={product} categories={categories} brands={brands} />
    </>
  );
}
