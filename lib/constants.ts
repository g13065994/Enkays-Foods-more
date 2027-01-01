
export const SITE_NAME = "Enkays Foods & More";

export const SITE_TAGLINE =
  "Quality foodstuff. Simple ordering. Better living.";

/**
 * A mistyped NEXT_PUBLIC_APP_URL (missing https://, stray quotes,
 * or spaces) must not break the build. Normalize it and fall back
 * to the production URL if unusable.
 */
export function siteUrl(value: string | undefined): string {
  const fallback = "https://enkays-foods-and-more.vercel.app";

  const cleaned = (value ?? "")
    .trim()
    .replace(/^["']+|["']+$/g, "")
    .trim();

  if (!cleaned) return fallback;

  try {
    const url = new URL(
      /^https?:\/\//i.test(cleaned)
        ? cleaned
        : `https://${cleaned}`
    );

    if (
      (url.protocol === "https:" || url.protocol === "http:") &&
      (url.hostname.includes(".") || url.hostname === "localhost") &&
      !url.username &&
      !url.password
    ) {
      return url.origin;
    }

    return fallback;
  } catch {
    return fallback;
  }
}

export const SITE_URL = siteUrl(process.env.NEXT_PUBLIC_APP_URL);

export const PRODUCTS_PER_PAGE = 24;

export const BRAND_DESCRIPTION =
  "Rice, beans, garri, oil, flour, spices and everyday essentials. Add them to your cart and send your order to Enkays on WhatsApp.";

/** Set on a device once it has visited the shop, so the intro is not shown again. */
export const INTRO_COOKIE = "enkays_seen";
