export const SITE_NAME = "Enkays Foods & More";
export const SITE_TAGLINE = "Quality foodstuff. Simple ordering. Better living.";
export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://enkays-foods-and-more.vercel.app").replace(/\/$/, "");
export const PRODUCTS_PER_PAGE = 24;
export const BRAND_DESCRIPTION =
  "Rice, beans, garri, oil, flour, spices and everyday essentials. Add them to your cart and send your order to Enkays on WhatsApp.";
/** Set on a device once it has visited the shop, so the intro is not shown again. */
export const INTRO_COOKIE = "enkays_seen";
