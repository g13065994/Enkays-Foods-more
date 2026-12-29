// DEMO / SEED DATA ONLY — clearly not real transactions or real inventory.
import { PrismaClient, Role, ProductStatus, SalesMethod, ReviewStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const image = (slug: string) => `/demo/${slug}.svg`;

async function main() {
  const seedPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!seedPassword || seedPassword.length < 12) throw new Error("SEED_ADMIN_PASSWORD must be set and contain at least 12 characters");
  const passwordHash = await bcrypt.hash(seedPassword, 10);
  const admin = await prisma.user.upsert({ where: { email: "admin@enkays.demo" }, update: { passwordHash }, create: { name: "Enkays Super Admin", email: "admin@enkays.demo", passwordHash, role: Role.SUPER_ADMIN, active: true } });

  await prisma.siteSettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1, siteName: "Enkays Foods & More", whatsappNumber: "2348000000000", phoneNumber: "+2348000000000", supportEmail: "support@enkays.demo", orderPrefix: "ENK" } });

  const categoryData = [
    ["Rice & Grains", "rice-grains", "Rice, grains and everyday staples."],
    ["Beans & Legumes", "beans-legumes", "Beans and protein-rich pantry staples."],
    ["Garri & Cassava", "garri-cassava", "Garri and cassava-based favourites."],
    ["Oils & Cooking", "oils-cooking", "Cooking oils and kitchen essentials."],
    ["Flour & Baking", "flour-baking", "Flour, baking and pantry essentials."],
    ["Spices & Seasonings", "spices-seasonings", "Seasonings and flavours for everyday cooking."],
    ["Canned & Packaged", "canned-packaged", "Convenient packaged food essentials."],
    ["Breakfast & Pantry", "breakfast-pantry", "Breakfast favourites and pantry staples."],
    ["Seafood & Fish", "seafood-fish", "Fresh, frozen, dried and packaged fish and seafood."],
    ["Meat & Poultry", "meat-poultry", "Beef, goat, chicken, turkey and other meat and poultry products."],
  ] as const;
  const categories = new Map<string, string>();
  for (let i = 0; i < categoryData.length; i++) {
    const [name, slug, description] = categoryData[i];
    const c = await prisma.category.upsert({ where: { slug }, update: { name, description, active: true, position: i + 1 }, create: { name, slug, description, active: true, position: i + 1 } });
    categories.set(slug, c.id);
  }

  const brandData = [
    ["ENKAYS Foods & More", "enkays-foods-more", "ENKAYS house brand."],
    ["Golden Penny", "golden-penny", "Food and pantry products."],
    ["Honeywell", "honeywell", "Food and pantry products."],
    ["Dangote", "dangote", "Food and pantry products."],
  ] as const;
  for (const [name, slug, description] of brandData) {
    await prisma.brand.upsert({
      where: { slug },
      update: { name, description, active: true },
      create: { name, slug, description, active: true },
    });
  }

  const products = [
    ["Premium Long Grain Rice", "premium-long-grain-rice", "Quality long grain rice for everyday family meals.", 6500000, "RICE-001", "rice-grains"],
    ["Honey Beans", "honey-beans", "Clean, tasty beans for soups, stews and classic Nigerian meals.", 4800000, "BEAN-001", "beans-legumes"],
    ["Premium Garri", "premium-garri", "Crisp, clean garri for drinking, snacks and everyday meals.", 3200000, "GAR-001", "garri-cassava"],
    ["Pure Vegetable Oil", "pure-vegetable-oil", "Everyday cooking oil for your kitchen essentials.", 5200000, "OIL-001", "oils-cooking"],
    ["All-Purpose Flour", "all-purpose-flour", "Versatile flour for baking, frying and home cooking.", 3500000, "FLR-001", "flour-baking"],
    ["Kitchen Seasoning Mix", "kitchen-seasoning-mix", "Balanced seasoning for everyday Nigerian cooking.", 1800000, "SPC-001", "spices-seasonings"],
    ["Tomato Paste Pack", "tomato-paste-pack", "Convenient tomato paste for sauces, rice and stews.", 2200000, "CAN-001", "canned-packaged"],
    ["Breakfast Cereal", "breakfast-cereal", "A convenient breakfast favourite for busy mornings.", 4200000, "BRK-001", "breakfast-pantry"],
  ] as const;
  const compareAt: Record<string, number> = { "premium-long-grain-rice": 7200000, "pure-vegetable-oil": 6000000, "tomato-paste-pack": 2500000 };
  let firstId: string | undefined;
  for (const [name, slug, description, price, sku, categorySlug] of products) {
    const p = await prisma.product.upsert({ where: { slug }, update: {}, create: { name, slug, description, price, compareAtPrice: compareAt[slug] ?? null, sku, stock: 25, categoryId: categories.get(categorySlug), published: true, status: ProductStatus.PUBLISHED, salesMethod: SalesMethod.WHATSAPP } });
    firstId ??= p.id;
    // Repairs demo rows from earlier seeds that pointed at pictures that do not exist
    await prisma.productImage.upsert({ where: { id: `${p.id}-primary` }, update: { url: image(slug), secureUrl: image(slug) }, create: { id: `${p.id}-primary`, productId: p.id, publicId: `demo/${slug}`, url: image(slug), secureUrl: image(slug), alt: name, position: 0 } });
  }

  const brands = await prisma.brand.findMany({ where: { slug: { in: brandData.map((b) => b[1]) } }, select: { id: true } });
  await prisma.categoryBrand.createMany({ data: brands.flatMap((b) => [...categories.values()].map((categoryId) => ({ categoryId, brandId: b.id }))), skipDuplicates: true });

  if (firstId && !(await prisma.review.count({ where: { productId: firstId } }))) {
    await prisma.review.create({ data: { productId: firstId, rating: 5, title: "Great quality", content: "Demo review: clean, reliable quality and great for everyday meals.", status: ReviewStatus.APPROVED } });
  }

  await prisma.auditLog.create({ data: { userId: admin.id, action: "SEED_INITIALIZED", resource: "SEED", metadata: { demo: true, brand: "Enkays Foods & More" } } });
  console.log("Enkays Foods & More demo seed complete.");
}

main().catch((error) => { console.error(error); process.exit(1); }).finally(async () => prisma.$disconnect());
