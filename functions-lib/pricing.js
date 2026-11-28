// Cart pricing from the database. Used by checkout (orders.js) and the cart/checkout price check
// (cart/quote.js) so both always agree on what things cost.

// body.items -> Map(productId -> qty). Duplicate products are merged.
export function parseWanted(items) {
  if (!Array.isArray(items) || items.length < 1 || items.length > 50) return { error: "Your cart is empty." };
  const wanted = new Map();
  for (const it of items) {
    const qty = Math.floor(Number(it?.qty));
    if (typeof it?.productId !== "string" || !(qty >= 1 && qty <= 99)) return { error: "Invalid cart item." };
    wanted.set(it.productId, (wanted.get(it.productId) || 0) + qty);
  }
  return { wanted };
}

// Active products only (a hidden product counts as "no longer available").
export async function loadProducts(db, ids) {
  if (!ids.length) return new Map();
  const rows = (
    await db
      .prepare(
        `SELECT id, name_en, name_bn, price, discount_price, stock, unit, image_url
           FROM products WHERE is_active = 1 AND id IN (${ids.map(() => "?").join(",")})`
      )
      .bind(...ids)
      .all()
  ).results;
  return new Map(rows.map((r) => [r.id, r]));
}

export const unitPrice = (p) => p.discount_price || p.price; // same rule the storefront uses

export function buildLines(wanted, byId) {
  const lines = [];
  for (const [productId, qty] of wanted) {
    const p = byId.get(productId);
    if (!p) {
      lines.push({ productId, qty, available: false });
      continue;
    }
    const price = unitPrice(p);
    lines.push({
      productId,
      qty,
      available: true,
      name_en: p.name_en,
      name_bn: p.name_bn,
      unit: p.unit,
      imageUrl: p.image_url,
      price,
      stock: p.stock,
      subtotal: price * qty,
    });
  }
  return lines;
}

export const sumLines = (lines) => lines.filter((l) => l.available).reduce((s, l) => s + l.subtotal, 0);
