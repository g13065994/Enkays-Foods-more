import Link from "next/link";
import { ProductForm } from "@/components/admin/ProductForm";
import { PageHeader } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/permissions";

export default async function NewProductPage() {
  await requireRole("EDITOR");
  const [categories, brands] = await Promise.all([
    db.category.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { position: "asc" } }),
    db.brand.findMany({ where: { active: true }, select: { id: true, name: true, categoryAssignments: { select: { categoryId: true } } }, orderBy: { name: "asc" } }),
  ]);
  return (
    <>
      <Link href="/admin/products" className="text-sm font-semibold text-enkays-700 hover:underline">Back to products</Link>
      <PageHeader title="Add product" />
      <ProductForm categories={categories} brands={brands} />
    </>
  );
}
