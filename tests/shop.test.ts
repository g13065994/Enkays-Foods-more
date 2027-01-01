import test from "node:test";
import assert from "node:assert/strict";
import { siteUrl } from "@/lib/constants";
import { introDecision } from "@/lib/intro";
import { checkoutSchema, priceCart, type PricableProduct } from "@/lib/order";
import { discountPercent, samePhone, toWhatsAppNumber } from "@/lib/utils";

const visit = { pathname: "/", hasQuery: false, seen: false, userAgent: "Mozilla/5.0", prefetch: false };

test("intro shows on a first visit to the home page only", () => {
  assert.equal(introDecision(visit), "show-intro");
  assert.equal(introDecision({ ...visit, seen: true }), "nothing");
  assert.equal(introDecision({ ...visit, pathname: "/products/rice" }), "remember");
  assert.equal(introDecision({ ...visit, hasQuery: true }), "remember");
  assert.equal(introDecision({ ...visit, userAgent: "Googlebot/2.1" }), "nothing");
  assert.equal(introDecision({ ...visit, prefetch: true }), "nothing");
});

const rice: PricableProduct = { id: "p1", name: "Rice", slug: "rice", sku: "R1", price: 500000, stock: 3, status: "PUBLISHED", salesMethod: "WHATSAPP", priceVisibility: "SHOW_PRICE", images: [], variants: [] };

test("cart is priced from product records and checks stock", () => {
  const ok = priceCart([{ productId: "p1", quantity: 2 }], [rice]);
  assert.equal(ok.total, 1000000);
  assert.equal(ok.ok, true);
  assert.equal(priceCart([{ productId: "p1", quantity: 2 }, { productId: "p1", quantity: 2 }], [rice]).lines[0].problem, "Only 3 left");
  assert.equal(priceCart([{ productId: "gone", quantity: 1 }], [rice]).ok, false);
});

test("options must be chosen and use their own price", () => {
  const product = { ...rice, variants: [{ id: "v1", name: "Size", value: "5kg", sku: null, price: 900000, stock: 2 }] };
  assert.equal(priceCart([{ productId: "p1", quantity: 1 }], [product]).ok, false);
  assert.equal(priceCart([{ productId: "p1", variantId: "v1", quantity: 1 }], [product]).total, 900000);
});

test("hidden prices are never added to the total", () => {
  const quote = priceCart([{ productId: "p1", quantity: 1 }], [{ ...rice, priceVisibility: "CONTACT_FOR_PRICE" }]);
  assert.equal(quote.total, 0);
  assert.equal(quote.hasUnpriced, true);
});

test("delivery orders need an address", () => {
  const base = { name: "Ada Obi", phone: "08031234567", items: [{ productId: "p1", quantity: 1 }] };
  assert.equal(checkoutSchema.safeParse({ ...base, fulfilment: "delivery" }).success, false);
  assert.equal(checkoutSchema.safeParse({ ...base, fulfilment: "pickup" }).success, true);
});

test("phone and discount helpers", () => {
  assert.equal(toWhatsAppNumber("0803 123 4567"), "2348031234567");
  assert.equal(toWhatsAppNumber("+234 803 123 4567"), "2348031234567");
  assert.equal(samePhone("08031234567", "+2348031234567"), true);
  assert.equal(discountPercent(75, 100), 25);
  assert.equal(discountPercent(100, 90), null);
});

test("a badly typed site address never breaks the build", () => {
  const live = "https://enkays-foods-and-more.vercel.app";
  assert.equal(siteUrl("shop.example.com"), "https://shop.example.com");
  assert.equal(siteUrl(' "https://shop.example.com/" '), "https://shop.example.com");
  for (const bad of [undefined, "", "https://", "not a url", "[your-url]"]) assert.equal(siteUrl(bad), live);
});
