// Validation for admin product create/update. Returns { value } or { error }.
import { CATEGORIES } from "../src/lib/utils.js";
import { cut } from "./http.js";

const slugify = (t) => String(t).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const num = (v) => (v === "" || v === null || v === undefined ? null : Number(v));

export function parseProduct(b) {
  const name_en = cut(b.name_en, 200);
  if (!name_en) return { error: "Product name is required." };

  const price = num(b.price);
  if (price === null || !Number.isFinite(price) || price < 0 || price > 10000000) return { error: "Enter a valid price." };

  let discount = num(b.discountPrice);
  if (discount !== null && (!Number.isFinite(discount) || discount < 0)) return { error: "Enter a valid discount price." };
  if (discount === 0) discount = null;
  if (discount !== null && discount >= price) return { error: "Discount price must be lower than the price." };

  const stock = Math.floor(Number(b.stock) || 0);
  if (stock < 0 || stock > 1000000) return { error: "Enter a valid stock number." };

  const category = CATEGORIES.some((c) => c.id === b.category) ? b.category : "grocery";
  const slug = slugify(b.slug || name_en);
  if (!slug) return { error: "Could not make a URL slug from that name. Enter one." };

  const imageUrl = cut(b.imageUrl, 2000);
  if (imageUrl && !/^(https?:\/\/|\/)/i.test(imageUrl)) return { error: "Image URL must start with https://" };

  return {
    value: {
      slug,
      name_en,
      name_bn: cut(b.name_bn, 200),
      description_en: cut(b.description_en, 5000),
      description_bn: cut(b.description_bn, 5000),
      category,
      price,
      discount_price: discount,
      unit: cut(b.unit, 60),
      image_url: imageUrl,
      stock,
      is_active: b.isActive ? 1 : 0,
      is_featured: b.isFeatured ? 1 : 0,
      is_rnd: b.isRnD ? 1 : 0,
    },
  };
}
