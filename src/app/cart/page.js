"use client";

import Link from "next/link";
import Image from "next/image";
import { AlertTriangle, ArrowRight, Leaf, ShieldCheck, ShoppingBag, Trash2, Truck, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { cartHasBlockingIssue, itemIssue, useCartQuote } from "@/lib/useCartQuote";
import { formatBDT } from "@/lib/utils";

export default function CartPage() {
  const { items, subtotal, removeItem, setQty } = useCart();
  // Refreshes prices/stock from the server so the cart never shows an out-of-date price.
  const { priceChanges, dismissPriceChanges } = useCartQuote();
  const remaining = Math.max(0, 1500 - subtotal);
  const blocked = cartHasBlockingIssue(items);

  if (!items.length)
    return (
      <div className="container-px flex flex-col items-center py-24 text-center">
        <ShoppingBag size={50} className="text-leaf/35" />
        <h1 className="mt-5 text-2xl font-semibold text-forest">Your cart is ready for something good</h1>
        <p className="font-bangla mt-2 text-ink/55">আপনার কার্ট এখনো খালি</p>
        <Link href="/products" className="btn-primary mt-6">Start shopping <ArrowRight size={17} /></Link>
      </div>
    );

  return (
    <div className="container-px py-10 sm:py-14">
      <p className="eyebrow">Review your basket</p>
      <h1 className="section-title mt-2">Shopping cart</h1>

      {priceChanges.length > 0 && (
        <div className="mt-6 flex items-start justify-between gap-3 rounded-xl bg-turmeric-soft p-4 text-sm text-turmeric">
          <div>
            <p className="font-bold">Some prices have changed since you added them:</p>
            <ul className="mt-1 space-y-0.5">
              {priceChanges.map((c) => (
                <li key={c.productId}>{c.name}: {formatBDT(c.from)} → <strong>{formatBDT(c.to)}</strong></li>
              ))}
            </ul>
          </div>
          <button type="button" onClick={dismissPriceChanges} aria-label="Dismiss" className="shrink-0 rounded-full p-1 hover:bg-white/50"><X size={16} /></button>
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-3">
          {items.map((item) => {
            const issue = itemIssue(item);
            return (
              <article key={item.productId} className={`card flex gap-4 p-4 ${issue ? "border-red-200" : ""}`}>
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-sage-100">
                  {item.imageUrl ? <Image src={item.imageUrl} alt={item.name_en} fill className="object-cover" /> : <div className="flex h-full items-center justify-center"><Leaf size={30} className="text-leaf/30" /></div>}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-3">
                    <div>
                      <h2 className="font-bold text-forest">{item.name_en}</h2>
                      <p className="font-bangla text-xs text-ink/45">{item.name_bn}</p>
                      <p className="mt-1 text-sm font-extrabold text-leaf">{formatBDT(item.price)}</p>
                    </div>
                    <button type="button" onClick={() => removeItem(item.productId)} className="h-fit rounded-full p-2 text-ink/35 hover:bg-red-50 hover:text-red-500" aria-label={`Remove ${item.name_en}`}><Trash2 size={17} /></button>
                  </div>
                  <div className="mt-3 flex w-fit items-center rounded-full border border-forest/15">
                    <button onClick={() => setQty(item.productId, item.qty - 1)} className="px-3 py-1" aria-label="Decrease quantity">−</button>
                    <span className="w-7 text-center text-sm font-bold">{item.qty}</span>
                    <button onClick={() => setQty(item.productId, item.qty + 1)} className="px-3 py-1" aria-label="Increase quantity">+</button>
                  </div>
                  {issue && <p className="mt-2 flex items-center gap-1.5 text-xs font-bold text-red-600"><AlertTriangle size={14} />{issue}</p>}
                </div>
              </article>
            );
          })}
        </div>

        <aside className="h-fit space-y-5 lg:sticky lg:top-28">
          <div className="card p-6">
            <h2 className="text-lg font-bold text-forest">Order summary</h2>
            <div className="mt-5 flex justify-between text-sm text-ink/60"><span>Subtotal</span><span className="font-bold text-ink">{formatBDT(subtotal)}</span></div>
            <div className="mt-2 flex justify-between text-sm text-ink/60"><span>Delivery</span><span>Calculated next</span></div>
            <div className="mt-5 border-t border-forest/10 pt-5">
              <div className="flex justify-between font-bold"><span>Estimated total</span><span className="text-xl text-leaf">{formatBDT(subtotal)}</span></div>
              <p className="mt-1 text-xs text-ink/40">Delivery fee not included. Have a coupon code? Enter it at checkout.</p>
            </div>
            {blocked ? (
              <>
                <button type="button" disabled className="btn-primary mt-6 w-full">Secure checkout <ArrowRight size={17} /></button>
                <p className="mt-2 text-xs font-bold text-red-600">Fix the highlighted items to continue.</p>
              </>
            ) : (
              <Link href="/checkout" className="btn-primary mt-6 w-full">Secure checkout <ArrowRight size={17} /></Link>
            )}
          </div>
          <div className="rounded-2xl bg-sage-100 p-5">
            {remaining > 0 ? <p className="text-sm font-bold text-forest">Add {formatBDT(remaining)} more for free delivery</p> : <p className="text-sm font-bold text-leaf">You unlocked free delivery</p>}
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-leaf" style={{ width: `${Math.min(100, (subtotal / 1500) * 100)}%` }} /></div>
          </div>
          <div className="flex justify-center gap-5 text-xs font-bold text-ink/50">
            <span className="flex items-center gap-1"><ShieldCheck size={15} />Secure checkout</span>
            <span className="flex items-center gap-1"><Truck size={15} />Fast delivery</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
