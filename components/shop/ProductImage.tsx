"use client";

import { useEffect, useRef, useState } from "react";

/** A product picture that falls back to a plain tile when the file is missing. */
export function ProductImage({ src, alt, className = "", eager }: { src?: string | null; alt: string; className?: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  // The image can fail before React attaches onError, so check once on mount.
  useEffect(() => {
    setFailed(false);
    const img = ref.current;
    if (img?.complete && img.naturalWidth === 0) setFailed(true);
  }, [src]);

  if (!src || failed) {
    return <div role="img" aria-label={alt} className={`grid place-items-center bg-enkays-50 font-display text-sm font-bold text-enkays-700 ${className}`}>Enkays</div>;
  }
  return <img ref={ref} src={src} alt={alt} loading={eager ? "eager" : "lazy"} onError={() => setFailed(true)} className={`object-cover ${className}`} />;
}
