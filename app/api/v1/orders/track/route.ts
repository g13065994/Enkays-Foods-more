import { NextRequest } from "next/server";
import { z } from "zod";
import { ApiError, apiError, apiSuccess } from "@/lib/api";
import { db } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { samePhone } from "@/lib/utils";

const schema = z.object({ orderNumber: z.string().trim().min(4).max(40), phone: z.string().trim().min(7).max(30) });

export async function POST(request: NextRequest) {
  try {
    const rate = checkRateLimit(`track:${getClientIp(request)}`, 15, 10 * 60 * 1000);
    if (!rate.allowed) throw new ApiError("RATE_LIMITED", "Too many attempts. Please wait a few minutes.", 429);

    const body = schema.parse(await request.json().catch(() => null));
    const order = await db.order.findUnique({
      where: { orderNumber: body.orderNumber.toUpperCase() },
      select: { orderNumber: true, status: true, total: true, createdAt: true, customerPhone: true, items: { select: { productNameSnapshot: true, quantity: true } } },
    });
    if (!order || !samePhone(order.customerPhone, body.phone)) {
      throw new ApiError("NOT_FOUND", "No order matches that number and phone. Check both and try again.", 404);
    }
    const { customerPhone: _phone, ...safe } = order;
    return apiSuccess(safe);
  } catch (error) {
    return apiError(error);
  }
}
