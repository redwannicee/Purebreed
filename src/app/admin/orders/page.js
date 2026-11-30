"use client";

import { useEffect, useState } from "react";
import { Receipt, RefreshCw, Truck } from "lucide-react";
import { getOrders, setPaymentVerified, updateOrderStatus } from "@/lib/orders";
import { formatBDT, ORDER_STATUSES, STATUS_LABELS, STATUS_STYLES } from "@/lib/utils";
import ReceiptModal from "@/components/ReceiptModal";
import { bookSteadfast, checkSteadfast, syncSteadfast } from "@/lib/courier";
import { courierStatusLabel, courierStatusTone } from "@/lib/steadfastStatus";

const PAYMENT_LABELS = {
  rocket: "Rocket (QR)",
  bkash: "bKash",
  nagad: "Nagad",
  bank_transfer: "Bank Transfer",
  cod: "Cash on Delivery",
};


const TONE_STYLES = {
  good: "bg-forest-50 text-forest-700",
  info: "bg-sage-100 text-forest-400",
  warn: "bg-turmeric-soft text-turmeric",
  bad: "bg-red-50 text-red-600",
};

// Sends one order to Steadfast and shows/syncs its parcel status. The keys never
// reach the browser: everything goes through /api/steadfast/*.
function CourierPanel({ order, onPatch }) {
  const [formOpen, setFormOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isCod = order.payment?.method === "cod";
  const [form, setForm] = useState({
    recipient_name: order.customer?.name || "",
    recipient_phone: order.customer?.phone || "",
    recipient_address: [order.customer?.address, order.customer?.area].filter(Boolean).join(", "),
    cod_amount: isCod ? order.total : 0,
    note: order.notes || "",
  });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const courier = order.courier;

  if (order.deliveryMethod !== "home_delivery") {
    return <p className="text-sm text-ink/50">Pickup order — no courier needed.</p>;
  }

  async function handleBook() {
    setError("");
    const cod = Number(form.cod_amount) || 0;
    const ok = window.confirm(
      `Book this parcel with Steadfast?\n\nCustomer: ${form.recipient_name} (${form.recipient_phone})\nCash to collect: ${formatBDT(cod)}`
    );
    if (!ok) return;
    setBusy(true);
    try {
      const data = await bookSteadfast(order.id, form);
      onPatch(order.id, { courier: data.courier, status: data.status });
      setFormOpen(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSync() {
    setError("");
    setBusy(true);
    try {
      const data = await syncSteadfast(order.id);
      onPatch(order.id, {
        courier: { ...order.courier, status: data.courierStatus, lastSyncedAt: data.lastSyncedAt },
        status: data.status,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (courier?.consignmentId) {
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${TONE_STYLES[courierStatusTone(courier.status)]}`}>
            {courierStatusLabel(courier.status)}
          </span>
          <button type="button" onClick={handleSync} disabled={busy} className="btn-secondary !py-1.5 !px-3 text-xs">
            <RefreshCw size={13} className={busy ? "animate-spin" : ""} /> Sync status
          </button>
        </div>
        <p className="font-mono text-xs text-ink/60">
          Consignment {courier.consignmentId} · Tracking {courier.trackingCode}
          {courier.trackingLink && (
            <>
              {" · "}
              <a href={courier.trackingLink} target="_blank" rel="noreferrer" className="text-leaf underline">
                Track on Steadfast
              </a>
            </>
          )}
        </p>
        <p className="text-xs text-ink/45">COD to collect: {formatBDT(courier.codAmount || 0)}</p>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {!formOpen ? (
        <button type="button" onClick={() => setFormOpen(true)} className="btn-primary !py-1.5 !px-4 text-xs">
          <Truck size={14} /> Send to Steadfast
        </button>
      ) : (
        <div className="space-y-3 rounded-xl border border-forest/10 p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-ink/70">Recipient name
              <input className="input-field mt-1" value={form.recipient_name} onChange={set("recipient_name")} />
            </label>
            <label className="text-xs font-semibold text-ink/70">Phone (11 digits, starts 01)
              <input className="input-field mt-1" value={form.recipient_phone} onChange={set("recipient_phone")} />
            </label>
          </div>
          <label className="block text-xs font-semibold text-ink/70">Address
            <input className="input-field mt-1" value={form.recipient_address} onChange={set("recipient_address")} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-ink/70">
              Cash to collect (৳) {isCod ? "— full order total" : "— prepaid, so 0"}
              <input className="input-field mt-1" type="number" min="0" value={form.cod_amount} onChange={set("cod_amount")} />
            </label>
            <label className="text-xs font-semibold text-ink/70">Note for rider
              <input className="input-field mt-1" value={form.note} onChange={set("note")} />
            </label>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={handleBook} disabled={busy} className="btn-primary !py-1.5 !px-4 text-xs">
              {busy ? "Booking…" : "Book parcel"}
            </button>
            <button type="button" onClick={() => setFormOpen(false)} disabled={busy} className="btn-secondary !py-1.5 !px-4 text-xs">
              Cancel
            </button>
          </div>
        </div>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

function OrderRow({ order, onStatusChange, onPatch, onViewReceipt }) {
  const [open, setOpen] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [statusError, setStatusError] = useState("");

  async function handleStatus(status) {
    if (status === "cancelled" && !window.confirm("Cancel this order? Its stock (and coupon use) will be returned, and a cancelled order can't be reopened.")) return;
    setUpdating(true);
    setStatusError("");
    try {
      await updateOrderStatus(order.id, status);
      onStatusChange(order.id, status);
    } catch (err) {
      setStatusError(err.message);
    } finally {
      setUpdating(false);
    }
  }

  async function handleVerify(verified) {
    setUpdating(true);
    setStatusError("");
    try {
      await setPaymentVerified(order.id, verified);
      onPatch(order.id, { payment: { ...order.payment, verified } });
    } catch (err) {
      setStatusError(err.message);
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="card overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full flex-wrap items-center justify-between gap-3 p-4 text-left"
      >
        <div>
          <p className="font-mono text-xs text-ink/50">{order.orderNumber}</p>
          <p className="text-sm font-semibold">{order.customer?.name} · {order.customer?.phone}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold">{formatBDT(order.total)}</span>
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[order.status]}`}>
            {STATUS_LABELS[order.status]}
          </span>
          <span className="text-ink/40">{open ? "▲" : "▼"}</span>
        </div>
      </button>

      {open && (
        <div className="space-y-4 border-t border-forest/10 p-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => onViewReceipt(order)}
              className="btn-secondary !py-1.5 !px-4 text-xs"
            >
              <Receipt size={14} /> View / Print Receipt
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase text-ink/40">Delivery</p>
              <p className="text-sm">{order.deliveryMethod === "home_delivery" ? "Home delivery" : "Pickup"}</p>
              {order.customer?.address && <p className="text-sm text-ink/60">{order.customer.address} {order.customer.area}</p>}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-ink/40">Payment</p>
              <p className="text-sm">{PAYMENT_LABELS[order.payment?.method] || order.payment?.method}</p>
              {order.payment?.transactionId && (
                <p className="font-mono text-xs text-ink/60">
                  TxID: {order.payment.transactionId} · {order.payment.senderPhone}
                </p>
              )}
              {order.payment?.method && order.payment.method !== "cod" && (
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${order.payment.verified ? "bg-forest-50 text-forest-700" : "bg-turmeric-soft text-turmeric"}`}>
                    {order.payment.verified ? "Payment verified" : "Payment not verified"}
                  </span>
                  <button type="button" disabled={updating} onClick={() => handleVerify(!order.payment.verified)} className="text-xs font-bold text-leaf underline disabled:opacity-50">
                    {order.payment.verified ? "Undo" : "Mark as verified"}
                  </button>
                </div>
              )}
            </div>
          </div>

          <div>
            <p className="mb-1 text-xs font-semibold uppercase text-ink/40">Items</p>
            <div className="space-y-1">
              {order.items?.map((item, i) => (
                <div key={i} className="flex justify-between text-sm">
                  <span>{item.name_en} × {item.qty}</span>
                  <span className="font-semibold">{formatBDT(item.subtotal)}</span>
                </div>
              ))}
              {order.discount > 0 && (
                <div className="flex justify-between border-t border-forest/10 pt-1 text-sm text-leaf">
                  <span>Coupon {order.couponCode}</span>
                  <span className="font-semibold">−{formatBDT(order.discount)}</span>
                </div>
              )}
            </div>
          </div>

          {order.notes && (
            <div>
              <p className="text-xs font-semibold uppercase text-ink/40">Notes</p>
              <p className="text-sm text-ink/70">{order.notes}</p>
            </div>
          )}

          <div>
            <p className="mb-1 text-xs font-semibold uppercase text-ink/40">Courier (Steadfast)</p>
            <CourierPanel order={order} onPatch={onPatch} />
          </div>

          <div>
            <p className="mb-1 text-xs font-semibold uppercase text-ink/40">Update status</p>
            <div className="flex flex-wrap gap-2">
              {ORDER_STATUSES.map((s) => (
                <button
                  key={s}
                  disabled={updating || order.status === s}
                  onClick={() => handleStatus(s)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-40 ${
                    order.status === s ? "border-leaf bg-leaf text-white" : "border-forest/15 hover:border-leaf hover:text-leaf"
                  }`}
                >
                  {STATUS_LABELS[s]}
                </button>
              ))}
            </div>
            {statusError && <p className="mt-2 text-sm text-red-600">{statusError}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [receiptOrder, setReceiptOrder] = useState(null);
  const [checking, setChecking] = useState(false);
  const [checkResult, setCheckResult] = useState(null);

  async function handleCheck() {
    setChecking(true);
    setCheckResult(null);
    try {
      const r = await checkSteadfast();
      setCheckResult({
        good: r.keysValid,
        text: r.keysValid
          ? `${r.message}${r.balance != null ? ` Balance owed to you: ${formatBDT(r.balance)}.` : ""}`
          : r.message,
      });
    } catch (err) {
      setCheckResult({ good: false, text: err.message });
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    getOrders({ status: statusFilter, pageLimit: 100 })
      .then((data) => active && setOrders(data))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [statusFilter]);

  function handleLocalStatusChange(id, status) {
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
  }

  // Merge fields returned by the courier routes into the local list.
  function handlePatch(id, patch) {
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
  }

  return (
    <div>
      <h1 className="text-2xl font-medium">Orders</h1>
      <p className="text-sm text-ink/50">Track and update incoming customer orders.</p>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" onClick={handleCheck} disabled={checking} className="btn-secondary !py-1.5 !px-4 text-xs">
          <Truck size={14} /> {checking ? "Checking…" : "Test Steadfast connection"}
        </button>
        {checkResult && (
          <span className={`text-sm ${checkResult.good ? "text-forest-700" : "text-red-600"}`}>{checkResult.text}</span>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {["all", ...ORDER_STATUSES].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
              statusFilter === s ? "border-leaf bg-leaf text-white" : "border-forest/15 bg-white hover:border-leaf"
            }`}
          >
            {s === "all" ? "All" : STATUS_LABELS[s]}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-3">
        {loading ? (
          <p className="text-sm text-ink/50">Loading…</p>
        ) : orders.length === 0 ? (
          <p className="text-sm text-ink/50">No orders found.</p>
        ) : (
          orders.map((order) => (
            <OrderRow
              key={order.id}
              order={order}
              onStatusChange={handleLocalStatusChange}
              onPatch={handlePatch}
              onViewReceipt={setReceiptOrder}
            />
          ))
        )}
      </div>

      {receiptOrder && <ReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />}
    </div>
  );
}
