// Product access for the storefront and the admin panel. Everything goes through our own
// backend (/api/products, /api/admin/products), which reads the Cloudflare D1 database.
import { api, backendMissing } from "./api";
import { DEMO_PRODUCTS } from "./demoProducts";

async function withDemo(load, demo) {
  try {
    return await load();
  } catch (err) {
    if (backendMissing(err)) return demo(); // local `npm run dev` only
    throw err;
  }
}

// Storefront: active, non-R&D products.
export function getActiveProducts({ category } = {}) {
  const q = category && category !== "all" ? `&category=${encodeURIComponent(category)}` : "";
  return withDemo(
    async () => (await api(`/api/products?scope=active${q}`)).products,
    () => DEMO_PRODUCTS.filter((p) => !p.isRnD && (!category || category === "all" || p.category === category))
  );
}

// Storefront: products the admin chose for the homepage hero slideshow.
export function getHeroProducts() {
  return withDemo(
    async () => (await api("/api/products?scope=hero")).products,
    () => DEMO_PRODUCTS.filter((p) => p.isActive && p.isFeatured && p.imageUrl).slice(0, 6)
  );
}

// Storefront: "Future / R&D" showcase section.
export function getRnDProducts() {
  return withDemo(
    async () => (await api("/api/products?scope=rnd")).products,
    () => DEMO_PRODUCTS.filter((p) => p.isActive && p.isRnD)
  );
}

export function getProductBySlug(slug) {
  return withDemo(
    async () => {
      try {
        return (await api(`/api/products/${encodeURIComponent(slug)}`)).product;
      } catch (err) {
        if (err.status === 404 && !backendMissing(err)) return null;
        throw err;
      }
    },
    () => DEMO_PRODUCTS.find((p) => p.slug === slug) || null
  );
}

// --- Admin-only below (the server checks the admin session cookie) ---

export async function getAllProductsAdmin() {
  return (await api("/api/admin/products")).products;
}

export function createProduct(data) {
  return api("/api/admin/products", { method: "POST", body: data });
}

export function updateProduct(id, data) {
  return api(`/api/admin/products/${encodeURIComponent(id)}`, { method: "PUT", body: data });
}

export function deleteProduct(id) {
  return api(`/api/admin/products/${encodeURIComponent(id)}`, { method: "DELETE" });
}
