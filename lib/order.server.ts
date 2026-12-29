import { db } from "@/lib/db";
import { priceCart, type CartLine } from "@/lib/order";
import { visibleProducts } from "@/lib/shop";

export async function quoteCart(items: CartLine[]) {
  const products = await db.product.findMany({
    where: { ...visibleProducts, id: { in: items.map((i) => i.productId) } },
    include: { images: { orderBy: { position: "asc" }, take: 1 }, variants: { where: { active: true } } },
  });
  return priceCart(items, products);
}
