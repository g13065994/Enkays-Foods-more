import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api";
import { cartSchema } from "@/lib/order";
import { quoteCart } from "@/lib/order.server";

/** Current prices and stock for the items in a cart. */
export async function POST(request: NextRequest) {
  try {
    const { items } = z.object({ items: cartSchema }).parse(await request.json().catch(() => null));
    return apiSuccess(await quoteCart(items));
  } catch (error) {
    return apiError(error);
  }
}
