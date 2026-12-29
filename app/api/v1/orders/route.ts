import { randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import { ApiError, apiError, apiSuccess } from "@/lib/api";
import { db } from "@/lib/db";
import { checkoutSchema } from "@/lib/order";
import { quoteCart } from "@/lib/order.server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getStore } from "@/lib/shop";
import { formatPrice, whatsappLink } from "@/lib/utils";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const rate = checkRateLimit(`order:${getClientIp(request)}`, 6, 10 * 60 * 1000);
    if (!rate.allowed) throw new ApiError("RATE_LIMITED", "Too many orders in a short time. Please wait a few minutes.", 429);

    const body = checkoutSchema.parse(await request.json().catch(() => null));
    const quote = await quoteCart(body.items);
    if (!quote.ok) throw new ApiError("CART_CHANGED", "Some items in your cart have changed. Review your cart and try again.", 409);

    const store = await getStore();
    const date = new Date().toISOString().slice(2, 10).replaceAll("-", "");
    const orderNumber = `${store.orderPrefix}-${date}-${randomBytes(3).toString("hex").toUpperCase()}`;
    const delivery = body.fulfilment === "delivery";
    const notes = [
      delivery ? `Delivery to: ${body.address}` : "Pickup",
      body.notes && `Customer note: ${body.notes}`,
      quote.hasUnpriced && "Contains items whose price must be confirmed.",
    ].filter(Boolean).join("\n");

    await db.$transaction(async (tx) => {
      const existing = await tx.customer.findFirst({ where: { phone: body.phone }, select: { id: true } });
      const customer = existing ?? (await tx.customer.create({ data: { name: body.name, phone: body.phone }, select: { id: true } }));
      await tx.order.create({
        data: {
          orderNumber,
          customerId: customer.id,
          customerName: body.name,
          customerPhone: body.phone,
          customerEmail: body.email || null,
          subtotal: quote.total,
          total: quote.total,
          notes,
          items: {
            create: quote.lines.map((line) => ({
              productId: line.productId,
              productNameSnapshot: line.option ? `${line.name} (${line.option})` : line.name,
              skuSnapshot: line.sku,
              quantity: line.quantity,
              unitPrice: line.unitPrice ?? 0,
              total: (line.unitPrice ?? 0) * line.quantity,
              ...(line.variantId ? { variantSnapshot: { id: line.variantId, option: line.option } } : {}),
            })),
          },
        },
      });
    });

    const message = [
      `Hello Enkays, I have placed order ${orderNumber}.`,
      "",
      ...quote.lines.map((l) => `${l.quantity} x ${l.name}${l.option ? ` (${l.option})` : ""} - ${l.unitPrice === null ? "price to confirm" : formatPrice(l.unitPrice * l.quantity)}`),
      "",
      `Total: ${formatPrice(quote.total)}${quote.hasUnpriced ? " plus items to be priced" : ""}`,
      `Name: ${body.name}`,
      `Phone: ${body.phone}`,
      delivery ? `Delivery address: ${body.address}` : "I will pick up",
      ...(body.notes ? [`Note: ${body.notes}`] : []),
    ].join("\n");

    return apiSuccess({
      orderNumber,
      total: quote.total,
      hasUnpriced: quote.hasUnpriced,
      whatsappUrl: store.whatsapp ? whatsappLink(store.whatsapp, message) : null,
      phone: store.phone,
    });
  } catch (error) {
    return apiError(error);
  }
}
