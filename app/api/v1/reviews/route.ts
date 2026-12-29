import { NextRequest } from "next/server";
import { z } from "zod";
import { ApiError, apiError, apiSuccess } from "@/lib/api";
import { db } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { visibleProducts } from "@/lib/shop";

export const runtime = "nodejs";

const schema = z.object({
  productId: z.string().cuid(),
  rating: z.number().int().min(1, "Choose a rating").max(5),
  title: z.string().trim().max(120).optional(),
  content: z.string().trim().min(10, "Write at least 10 characters").max(3000),
});

/** Reviews are held until approved under Admin → Reviews. */
export async function POST(request: NextRequest) {
  try {
    const rate = checkRateLimit(`review:${getClientIp(request)}`, 5, 10 * 60 * 1000);
    if (!rate.allowed) throw new ApiError("RATE_LIMITED", "Too many reviews in a short time. Please try again later.", 429);

    const body = schema.parse(await request.json().catch(() => null));
    const product = await db.product.findFirst({ where: { ...visibleProducts, id: body.productId }, select: { id: true } });
    if (!product) throw new ApiError("NOT_FOUND", "Product not found", 404);
    await db.review.create({ data: { ...body, status: "PENDING" } });
    return apiSuccess({ submitted: true });
  } catch (error) {
    return apiError(error);
  }
}
