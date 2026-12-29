import { TrackForm } from "@/components/shop/TrackForm";

export const metadata = { title: "Track your order" };

export default function TrackPage() {
  return <><h1 className="mx-auto mb-4 max-w-lg text-2xl font-extrabold">Track your order</h1><TrackForm /></>;
}
