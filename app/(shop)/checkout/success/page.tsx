import { OrderPlaced } from "@/components/shop/OrderPlaced";

export const metadata = { title: "Order saved", robots: { index: false } };

export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order } = await searchParams;
  return <OrderPlaced orderNumber={typeof order === "string" ? order.slice(0, 40) : ""} />;
}
