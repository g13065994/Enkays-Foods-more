"use client";

import { useState } from "react";
import { ProductImage } from "./ProductImage";

export function Gallery({ images, name }: { images: { id: string; secureUrl: string; alt: string | null }[]; name: string }) {
  const [index, setIndex] = useState(0);
  return (
    <div>
      <div className="aspect-square overflow-hidden rounded-lg bg-enkays-50">
        <ProductImage src={images[index]?.secureUrl} alt={images[index]?.alt ?? name} eager className="h-full w-full" />
      </div>
      {images.length > 1 && (
        <div className="mt-2 flex gap-2 overflow-x-auto p-1">
          {images.map((image, i) => (
            <button key={image.id} type="button" onClick={() => setIndex(i)} aria-label={`Show picture ${i + 1}`} aria-pressed={i === index} className={`h-16 w-16 shrink-0 overflow-hidden rounded-md border-2 ${i === index ? "border-palm-500" : "border-transparent"}`}>
              <ProductImage src={image.secureUrl} alt="" className="h-full w-full" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
