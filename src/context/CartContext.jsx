"use client";


import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from "react";
import { trackMetaEvent } from "@/lib/metaPixel";

const CartContext = createContext(null);
const STORAGE_KEY = "purebreed_cart_v1";

// Never let the quantity go above the known stock (when stock is known and positive).
const capQty = (qty, stock) => (typeof stock === "number" && stock > 0 ? Math.min(qty, stock) : qty);

function reducer(state, action) {
  switch (action.type) {
    case "HYDRATE":
      return action.payload || state;
    case "ADD": {
      const { product, qty } = action.payload;
      const existing = state.items.find((i) => i.productId === product.id);
      if (existing) {
        return {
          items: state.items.map((i) =>
            i.productId === product.id ? { ...i, stock: product.stock ?? i.stock, qty: capQty(i.qty + qty, product.stock) } : i
          ),
        };
      }
      return {
        items: [
          ...state.items,
          {
            productId: product.id,
            name_en: product.name_en,
            name_bn: product.name_bn,
            price: product.discountPrice || product.price,
            imageUrl: product.imageUrl,
            unit: product.unit,
            stock: product.stock,
            qty: capQty(qty, product.stock),
          },
        ],
      };
    }
    case "REMOVE":
      return { items: state.items.filter((i) => i.productId !== action.payload) };
    case "SET_QTY":
      return {
        items: state.items.map((i) =>
          i.productId === action.payload.productId
            ? { ...i, qty: capQty(Math.max(1, action.payload.qty), i.stock) }
            : i
        ),
      };
    case "SYNC": {
      // Fresh prices/stock from the server (see useCartQuote). Items the server no longer sells are
      // flagged, not silently dropped, so the customer sees what happened.
      const byId = new Map(action.payload.map((l) => [l.productId, l]));
      let changed = false;
      const items = state.items.map((i) => {
        const l = byId.get(i.productId);
        if (!l) return i;
        const next = l.available
          ? { ...i, name_en: l.name_en, name_bn: l.name_bn, price: l.price, unit: l.unit, imageUrl: l.imageUrl, stock: l.stock, unavailable: false }
          : { ...i, unavailable: true };
        const same = Object.keys(next).every((k) => next[k] === i[k]) && Object.keys(i).every((k) => k in next);
        if (!same) changed = true;
        return same ? i : next;
      });
      return changed ? { items } : state;
    }
    case "CLEAR":
      return { items: [] };
    default:
      return state;
  }
}

export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, { items: [] });

  // Cart lives in localStorage, not the database — guests never need writes
  // just to browse and build a basket, which keeps write counts near zero
  // until checkout actually happens.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) dispatch({ type: "HYDRATE", payload: JSON.parse(raw) });
    } catch (e) {
      // ignore corrupted cart storage
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // ignore write failures (e.g. private browsing quota)
    }
  }, [state]);

  const syncItems = useCallback((lines) => dispatch({ type: "SYNC", payload: lines }), []);

  const value = useMemo(() => {
    const subtotal = state.items.reduce((sum, i) => sum + i.price * i.qty, 0);
    const count = state.items.reduce((sum, i) => sum + i.qty, 0);
    return {
      items: state.items,
      subtotal,
      count,
      addItem: (product, qty = 1) => {
        dispatch({ type: "ADD", payload: { product, qty } });
        trackMetaEvent("AddToCart", {
          content_ids: [String(product.id || product.productId || product.slug)],
          content_type: "product",
          contents: [{ id: String(product.id || product.productId || product.slug), quantity: qty }],
          value: Number(product.discountPrice || product.price || 0) * qty,
          currency: "BDT",
        });
      },
      removeItem: (productId) => dispatch({ type: "REMOVE", payload: productId }),
      setQty: (productId, qty) => dispatch({ type: "SET_QTY", payload: { productId, qty } }),
      clear: () => dispatch({ type: "CLEAR" }),
      syncItems,
    };
  }, [state, syncItems]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
