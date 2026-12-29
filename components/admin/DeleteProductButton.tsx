"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { adminFetch, errorMessage } from "@/lib/admin-fetch";

export function DeleteProductButton({ productId, productName }: { productId: string; productName: string }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  async function remove() {
    if (!window.confirm(`Delete “${productName}” for good? Its photos and reviews go too. Past orders keep the item name.`)) return;
    setDeleting(true);
    try {
      await adminFetch(`/api/v1/admin/products/${productId}`, "DELETE");
      toast.success("Product deleted");
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
      setDeleting(false);
    }
  }

  return <button type="button" onClick={() => void remove()} disabled={deleting} className="font-bold text-red-700 disabled:opacity-50">{deleting ? "Deleting…" : "Delete"}</button>;
}
