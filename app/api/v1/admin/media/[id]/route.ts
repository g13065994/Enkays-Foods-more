import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { deleteMedia } from "@/lib/cloudinary";
import { requireRole } from "@/lib/permissions";
import { apiError, requestId, ApiError } from "@/lib/api";

export const runtime = "nodejs";

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id = requestId();
  try {
    const user = await requireRole("EDITOR");
    const { id: imageId } = await params;
    const image = await db.productImage.findUnique({ where: { id: imageId }, select: { id: true, productId: true, publicId: true } });
    if (!image) throw new ApiError("NOT_FOUND", "Image not found", 404);
    // Seeded demo pictures are local files, not Cloudinary assets.
    if (!image.publicId.startsWith("demo/")) await deleteMedia(image.publicId);
    await db.productImage.delete({ where: { id: image.id } });
    await db.auditLog.create({ data: { userId: user.id, action: "DELETE", resource: "ProductImage", resourceId: image.id, metadata: { productId: image.productId, publicId: image.publicId } } });
    return NextResponse.json({ data: { success: true }, requestId: id });
  } catch (error) {
    return apiError(error, id);
  }
}

/** Makes this photo the product's main picture. */
export async function PATCH(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id = requestId();
  try {
    await requireRole("EDITOR");
    const { id: imageId } = await params;
    const image = await db.productImage.findUnique({ where: { id: imageId }, select: { productId: true } });
    if (!image) throw new ApiError("NOT_FOUND", "Image not found", 404);
    const all = await db.productImage.findMany({ where: { productId: image.productId }, orderBy: { position: "asc" }, select: { id: true } });
    const order = [imageId, ...all.map((i) => i.id).filter((other) => other !== imageId)];
    await db.$transaction(order.map((each, position) => db.productImage.update({ where: { id: each }, data: { position } })));
    return NextResponse.json({ data: { success: true }, requestId: id });
  } catch (error) {
    return apiError(error, id);
  }
}
