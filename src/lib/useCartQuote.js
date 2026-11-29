"use client";

// Keeps the cart honest. Asks the server what the cart's items cost right now (price, stock,
// still-for-sale) plus what a coupon would take off, and writes fresh prices/stock back into the cart
// so the customer never sees one price and pays another. Re-checks whenever items or quantities change.
import { useCallback, useEffect, useRef, useState } from "react";
import { useCart } from "@/context/CartContext";
import { api } from "./api";

export function useCartQuote(couponCode = "") {
  const { items, syncItems } = useCart();
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const seq = useRef(0);
  const [quote, setQuote] = useState(null);
  const [loading, setLoading] = useState(false);
  const [priceChanges, setPriceChanges] = useState([]);

  // Only ids + quantities decide when to ask again (prices changing must not retrigger it).
  const key = items.map((i) => `${i.productId}:${i.qty}`).join("|");

  const refresh = useCallback(
    async (code = couponCode) => {
      const current = itemsRef.current;
      if (!current.length) {
        setQuote(null);
        return null;
      }
      const id = ++seq.current;
      setLoading(true);
      try {
        const data = await api("/api/cart/quote", {
          method: "POST",
          body: { items: current.map((i) => ({ productId: i.productId, qty: i.qty })), couponCode: code || undefined },
        });
        if (id !== seq.current) return null; // a newer check superseded this one
        const changes = [];
        for (const l of data.lines) {
          const old = current.find((i) => i.productId === l.productId);
          if (l.available && old && old.price !== l.price) changes.push({ productId: l.productId, name: l.name_en, from: old.price, to: l.price });
        }
        if (changes.length) setPriceChanges(changes);
        syncItems(data.lines);
        setQuote(data);
        return data;
      } catch {
        // offline / `npm run dev` without a backend: leave the cart as it is
        if (id === seq.current) setQuote(null);
        return null;
      } finally {
        if (id === seq.current) setLoading(false);
      }
    },
    [couponCode, syncItems]
  );

  useEffect(() => {
    if (!key) {
      setQuote(null);
      return;
    }
    refresh(couponCode);
  }, [key, couponCode, refresh]);

  return { quote, loading, priceChanges, dismissPriceChanges: () => setPriceChanges([]), refresh };
}

// Items that must be fixed before checkout can succeed.
export const cartHasBlockingIssue = (items) =>
  items.some((i) => i.unavailable || (typeof i.stock === "number" && i.qty > i.stock));

export function itemIssue(item) {
  if (item.unavailable) return "No longer available — please remove it.";
  if (typeof item.stock === "number" && item.stock <= 0) return "Out of stock — please remove it.";
  if (typeof item.stock === "number" && item.qty > item.stock) return `Only ${item.stock} left — please reduce the quantity.`;
  return "";
}
