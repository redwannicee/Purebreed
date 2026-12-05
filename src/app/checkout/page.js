"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import DeliveryOptions from "@/components/DeliveryOptions";
import PaymentOptions from "@/components/PaymentOptions";
import { AlertTriangle, Tag, X } from "lucide-react";
import { createOrder } from "@/lib/orders";
import { cartHasBlockingIssue, itemIssue, useCartQuote } from "@/lib/useCartQuote";
import { formatBDT } from "@/lib/utils";
import { DELIVERY_FEE_HOME, DELIVERY_FEE_PICKUP, MANUAL_VERIFY_METHODS, normalizePhone } from "@/lib/shop";
import { trackMetaEvent } from "@/lib/metaPixel";

export default function CheckoutPage() {
  const { items, subtotal, clear } = useCart();
  const router = useRouter();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [area, setArea] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState("home_delivery");
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [transactionId, setTransactionId] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const checkoutStartedRef = useRef(false);

  // coupon
  const [couponInput, setCouponInput] = useState("");
  const [appliedCode, setAppliedCode] = useState("");
  const [couponError, setCouponError] = useState("");
  const [applying, setApplying] = useState(false);

  // Live prices/stock/coupon from the server (also refreshes the cart's saved prices).
  const { quote, loading: quoting, priceChanges, dismissPriceChanges, refresh } = useCartQuote(appliedCode);
  const blocked = cartHasBlockingIssue(items);

  // If the coupon stops being valid (e.g. the cart dropped below its minimum), drop it and say why.
  useEffect(() => {
    if (appliedCode && quote && !quote.coupon) {
      setCouponError(quote.couponError || "This coupon is no longer valid.");
      setAppliedCode("");
    }
  }, [quote, appliedCode]);

  async function applyCoupon() {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponError("");
    setApplying(true);
    const data = await refresh(code);
    setApplying(false);
    if (!data) setCouponError("Could not check the coupon right now. Please try again.");
    else if (data.coupon) {
      setAppliedCode(data.coupon.code);
      setCouponInput("");
    } else setCouponError(data.couponError || "This coupon code is not valid.");
  }

  function removeCoupon() {
    setAppliedCode("");
    setCouponError("");
  }

  const deliveryFee = deliveryMethod === "home_delivery" ? DELIVERY_FEE_HOME : DELIVERY_FEE_PICKUP;
  const lineSubtotal = quote?.subtotal ?? subtotal;
  const discount = appliedCode && quote?.coupon ? quote.coupon.discount : 0;
  const total = lineSubtotal - discount + deliveryFee;
  const needsManualVerification = MANUAL_VERIFY_METHODS.includes(paymentMethod);
  useEffect(() => {
    if (!items.length || checkoutStartedRef.current) return;
    checkoutStartedRef.current = true;
    trackMetaEvent("InitiateCheckout", {
      content_ids: items.map((item) => String(item.productId)),
      contents: items.map((item) => ({
        id: String(item.productId),
        quantity: item.qty,
      })),
      num_items: items.reduce((sum, item) => sum + item.qty, 0),
      value: Number(total || 0),
      currency: "BDT",
    });
  }, [items, total]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!name.trim() || !phone.trim()) {
      setError("নাম ও ফোন নম্বর আবশ্যক।");
      return;
    }
    if (!normalizePhone(phone)) {
      setError("সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন 01712345678)।");
      return;
    }
    if (deliveryMethod === "home_delivery" && !address.trim()) {
      setError("হোম ডেলিভারির জন্য ঠিকানা আবশ্যক।");
      return;
    }
    if (needsManualVerification && (!transactionId.trim() || !senderPhone.trim())) {
      setError("পেমেন্ট যাচাইয়ের জন্য Transaction ID ও ফোন নম্বর দিন।");
      return;
    }

    setSubmitting(true);
    try {
      const order = await createOrder({
        customer: { name: name.trim(), phone: phone.trim(), address: address.trim(), area: area.trim() },
        deliveryMethod,
        items: items.map((i) => ({ productId: i.productId, qty: i.qty })), // the server prices everything
        couponCode: appliedCode,
        payment: {
          method: paymentMethod,
          transactionId: needsManualVerification ? transactionId.trim() : null,
          senderPhone: needsManualVerification ? senderPhone.trim() : null,
          verified: false,
        },
        notes,
      });
      const orderEventParams = {
        content_ids: items.map((item) => String(item.productId)),
        contents: items.map((item) => ({
          id: String(item.productId),
          quantity: item.qty,
        })),
        value: Number(order.total || 0),
        currency: "BDT",
      };

      if (paymentMethod === "rocket") {
        trackMetaEvent("OrderPlaced", orderEventParams, {
          custom: true,
          eventID: String(order.orderNumber || order.id),
        });
      } else if (paymentMethod === "cod") {
        trackMetaEvent("Purchase", orderEventParams, {
          eventID: String(order.orderNumber || order.id),
        });
      }
      setConfirmedOrder(order);
      window.localStorage.setItem("purebreed_last_order", JSON.stringify({
        orderNumber: order.orderNumber,
        placedAt: new Date().toISOString(),
        total: order.total ?? total,
      }));
      clear();
    } catch (err) {
      // Show the server's real reason (out of stock, coupon used up, rate limit...).
      setError(err?.message || "অর্ডার সাবমিট করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
      // Stock/availability problems: re-check the cart so the page shows what changed.
      if (err?.status === 409) refresh(appliedCode);
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmedOrder) {
    return (
      <div className="container-px flex flex-col items-center gap-4 py-24 text-center">
        <span className="text-4xl">✅</span>
        <h1 className="text-2xl font-medium">অর্ডার সফল হয়েছে!</h1>
        <p className="text-ink/60">
          Order number: <span className="font-mono font-semibold text-leaf">{confirmedOrder.orderNumber}</span>
        </p>
        {confirmedOrder.total != null && (
          <p className="text-sm text-ink/60">
            Total: <span className="font-semibold text-forest">{formatBDT(confirmedOrder.total)}</span>
            {confirmedOrder.discount > 0 && <span className="text-leaf"> (coupon {confirmedOrder.couponCode} saved you {formatBDT(confirmedOrder.discount)})</span>}
          </p>
        )}
        <p className="max-w-md text-sm text-ink/50">
          আমরা শীঘ্রই আপনার সাথে যোগাযোগ করে অর্ডারটি নিশ্চিত করব। ধন্যবাদ Purebreed-কে বেছে নেওয়ার জন্য।
        </p>
        <Link href="/products" className="btn-primary">
          আরও কেনাকাটা করুন
        </Link>
        <Link href="/track-order" className="btn-secondary">Track this order</Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container-px flex flex-col items-center gap-4 py-24 text-center">
        <p className="text-ink/60">আপনার কার্ট খালি — চেকআউট করার আগে পণ্য যোগ করুন।</p>
        <Link href="/products" className="btn-primary">কেনাকাটা শুরু করুন</Link>
      </div>
    );
  }

  return (
    <div className="container-px py-10">
      <h1 className="mb-8 text-2xl font-medium">Checkout <span className="font-bangla text-base text-ink/50">· চেকআউট</span></h1>

      <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-8">
          <section className="card space-y-4 p-5">
            <h2 className="font-semibold">গ্রাহকের তথ্য</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink/70">Full name *</label>
                <input className="input-field" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink/70">Phone number *</label>
                <input className="input-field" type="tel" inputMode="tel" placeholder="01XXXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} required />
              </div>
            </div>
            {deliveryMethod === "home_delivery" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-ink/70">Address *</label>
                  <input className="input-field" value={address} onChange={(e) => setAddress(e.target.value)} required />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink/70">Area / City</label>
                  <input className="input-field" value={area} onChange={(e) => setArea(e.target.value)} />
                </div>
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="font-semibold">ডেলিভারি অপশন</h2>
            <DeliveryOptions value={deliveryMethod} onChange={setDeliveryMethod} />
          </section>

          <section className="space-y-3">
            <h2 className="font-semibold">পেমেন্ট পদ্ধতি</h2>
            <PaymentOptions
              method={paymentMethod}
              total={total}
              onMethodChange={setPaymentMethod}
              transactionId={transactionId}
              onTransactionIdChange={setTransactionId}
              senderPhone={senderPhone}
              onSenderPhoneChange={setSenderPhone}
            />
          </section>

          <section>
            <label className="mb-1 block text-xs font-semibold text-ink/70">Order notes (optional)</label>
            <textarea className="input-field" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </section>
        </div>

        <div className="card h-fit space-y-3 p-5">
          <h2 className="font-semibold">Order summary</h2>
          {items.map((item) => (
            <div key={item.productId} className="flex items-center justify-between text-sm">
              <span className="truncate pr-2 text-ink/70">{item.name_en} × {item.qty}</span>
              <span className="shrink-0 font-semibold">{formatBDT(item.price * item.qty)}</span>
            </div>
          ))}
          {priceChanges.length > 0 && (
            <div className="flex items-start justify-between gap-2 rounded-lg bg-turmeric-soft p-3 text-xs text-turmeric">
              <div>
                <p className="font-bold">Prices were updated:</p>
                {priceChanges.map((c) => <p key={c.productId}>{c.name}: {formatBDT(c.from)} → <strong>{formatBDT(c.to)}</strong></p>)}
              </div>
              <button type="button" onClick={dismissPriceChanges} aria-label="Dismiss"><X size={14} /></button>
            </div>
          )}
          {items.map((item) => itemIssue(item) && (
            <p key={`issue-${item.productId}`} className="flex items-start gap-1.5 text-xs font-bold text-red-600">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" /><span>{item.name_en}: {itemIssue(item)}</span>
            </p>
          ))}
          {blocked && <Link href="/cart" className="block text-xs font-bold text-leaf underline">Go back to the cart to fix this</Link>}

          <div className="border-t border-forest/10 pt-3">
            {appliedCode && quote?.coupon ? (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-sage-100 px-3 py-2 text-sm">
                <span className="flex items-center gap-2 font-semibold text-forest"><Tag size={15} />{appliedCode} · {quote.coupon.label}</span>
                <button type="button" onClick={removeCoupon} className="text-xs font-bold text-red-600 hover:underline">Remove</button>
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink/70">Coupon code</label>
                <div className="flex gap-2">
                  <input
                    className="input-field uppercase"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyCoupon(); } }}
                    placeholder="Enter code"
                    autoCapitalize="characters"
                    autoComplete="off"
                  />
                  <button type="button" onClick={applyCoupon} disabled={applying || !couponInput.trim()} className="btn-secondary shrink-0 !px-4">
                    {applying ? "…" : "Apply"}
                  </button>
                </div>
                {couponError && <p className="mt-1.5 text-xs font-semibold text-red-600">{couponError}</p>}
              </div>
            )}
          </div>

          <div className="border-t border-forest/10 pt-3 text-sm">
            <div className="flex justify-between text-ink/60">
              <span>Subtotal</span>
              <span>{formatBDT(lineSubtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="mt-1 flex justify-between font-semibold text-leaf">
                <span>Coupon ({appliedCode})</span>
                <span>−{formatBDT(discount)}</span>
              </div>
            )}
            <div className="mt-1 flex justify-between text-ink/60">
              <span>Delivery</span>
              <span>{deliveryFee ? formatBDT(deliveryFee) : "Free"}</span>
            </div>
            <div className="mt-2 flex justify-between text-base font-bold">
              <span>Total</span>
              <span className="text-leaf">{formatBDT(total)}</span>
            </div>
          </div>

          {error && <p className="font-bangla text-xs text-red-600">{error}</p>}

          <button type="submit" disabled={submitting || blocked || quoting} className="btn-primary w-full">
            {submitting ? "সাবমিট হচ্ছে…" : "অর্ডার নিশ্চিত করুন"}
          </button>
        </div>
      </form>
    </div>
  );
}
