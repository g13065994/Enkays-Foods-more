/** Prices are stored in kobo to avoid floating point errors. */
export function formatPrice(kobo: number) {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(kobo / 100);
}

export function discountPercent(price: number, compareAt: number | null | undefined) {
  if (!compareAt || compareAt <= price) return null;
  return Math.round(((compareAt - price) / compareAt) * 100) || null;
}

/** Turns "0803 123 4567" or "+234 803…" into the digits-only form wa.me expects. */
export function toWhatsAppNumber(value: string | null | undefined) {
  const digits = (value ?? "").replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("0")) return `234${digits.slice(1)}`;
  return digits;
}

export function whatsappLink(number: string, message: string) {
  return `https://wa.me/${toWhatsAppNumber(number)}?text=${encodeURIComponent(message)}`;
}

/** Compare phone numbers by their last 10 digits, so 0803… matches +234803… */
export function samePhone(a: string, b: string) {
  const tail = (v: string) => v.replace(/\D/g, "").slice(-10);
  return tail(a).length >= 7 && tail(a) === tail(b);
}

export function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
