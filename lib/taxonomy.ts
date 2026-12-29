import { ApiError } from "@/lib/api";
import { db } from "@/lib/db";

export async function assertValidParent(parentId: string | null | undefined, categoryId?: string) {
  if (!parentId) return;
  if (parentId === categoryId) throw new ApiError("VALIDATION_ERROR", "A category cannot sit under itself");
  const parent = await db.category.findUnique({ where: { id: parentId }, select: { parentId: true } });
  if (!parent) throw new ApiError("NOT_FOUND", "Parent category not found", 404);
  if (parent.parentId) throw new ApiError("VALIDATION_ERROR", "Choose a main category as the parent");
  if (categoryId && (await db.category.count({ where: { parentId: categoryId } }))) {
    throw new ApiError("VALIDATION_ERROR", "This category has subcategories, so it must stay a main category");
  }
}
