// Validation for admin coupon create/update. Returns { value } or { error }.
import { normalizeCouponCode } from "./coupons.js";
import { cut } from "./http.js";

const blank = (v) => v === "" || v === null || v === undefined;
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

export function parseCoupon(b) {
  const code = normalizeCouponCode(b.code);
  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) return { error: "Code must be 3-30 characters: letters, numbers, - or _ (no spaces)." };

  const type = b.type;
  if (type !== "percent" && type !== "fixed") return { error: "Choose a discount type." };

  const value = Number(b.value);
  if (!Number.isFinite(value) || value <= 0) return { error: "Enter a discount value greater than 0." };
  if (type === "percent" && value > 100) return { error: "A percentage discount can't be more than 100." };
  if (type === "fixed" && value > 1000000) return { error: "Enter a valid discount amount." };

  const minSubtotal = blank(b.minSubtotal) ? 0 : Number(b.minSubtotal);
  if (!Number.isFinite(minSubtotal) || minSubtotal < 0 || minSubtotal > 10000000) return { error: "Enter a valid minimum order amount." };

  let maxDiscount = null;
  if (type === "percent" && !blank(b.maxDiscount) && Number(b.maxDiscount) !== 0) {
    maxDiscount = Number(b.maxDiscount);
    if (!Number.isFinite(maxDiscount) || maxDiscount < 0 || maxDiscount > 10000000) return { error: "Enter a valid maximum discount." };
  }

  let usageLimit = null;
  if (!blank(b.usageLimit) && Number(b.usageLimit) !== 0) {
    usageLimit = Math.floor(Number(b.usageLimit));
    if (!(usageLimit >= 1) || usageLimit > 10000000) return { error: "Usage limit must be 1 or more (leave empty for unlimited)." };
  }

  const startsAt = blank(b.startsAt) ? null : String(b.startsAt);
  const expiresAt = blank(b.expiresAt) ? null : String(b.expiresAt);
  if ((startsAt && !isDate(startsAt)) || (expiresAt && !isDate(expiresAt))) return { error: "Enter valid dates." };
  if (startsAt && expiresAt && expiresAt < startsAt) return { error: "The end date can't be before the start date." };

  return {
    value: {
      code,
      type,
      value,
      min_subtotal: minSubtotal,
      max_discount: maxDiscount,
      usage_limit: usageLimit,
      starts_at: startsAt,
      expires_at: expiresAt,
      is_active: b.isActive ? 1 : 0,
      note: cut(b.note, 200),
    },
  };
}
