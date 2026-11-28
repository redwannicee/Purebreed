"use client";

import { useEffect, useState } from "react";
import { Pencil, Plus, Tag, Trash2 } from "lucide-react";
import { createCoupon, deleteCoupon, getCoupons, updateCoupon } from "@/lib/coupons";
import { formatBDT } from "@/lib/utils";

const EMPTY = { code: "", type: "percent", value: "", minSubtotal: "", maxDiscount: "", usageLimit: "", startsAt: "", expiresAt: "", note: "", isActive: true };

const dhakaToday = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);

function statusOf(c) {
  const today = dhakaToday();
  if (!c.isActive) return ["Inactive", "bg-ink/10 text-ink/60"];
  if (c.expiresAt && today > c.expiresAt) return ["Expired", "bg-red-50 text-red-600"];
  if (c.startsAt && today < c.startsAt) return ["Scheduled", "bg-sage-100 text-forest-400"];
  if (c.usageLimit != null && c.usedCount >= c.usageLimit) return ["Used up", "bg-turmeric-soft text-turmeric"];
  return ["Active", "bg-forest-50 text-forest-700"];
}

const describe = (c) => (c.type === "percent" ? `${c.value}% off${c.maxDiscount ? ` (max ${formatBDT(c.maxDiscount)})` : ""}` : `${formatBDT(c.value)} off`);

function CouponForm({ initial, onSaved, onCancel }) {
  const [f, setF] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const editing = Boolean(initial.id);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const data = { ...f, code: f.code.trim().toUpperCase() };
      if (editing) await updateCoupon(initial.id, data);
      else await createCoupon(data);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-5">
      <h2 className="font-semibold">{editing ? `Edit ${initial.code}` : "New coupon"}</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="text-xs font-semibold text-ink/70">Code *
          <input className="input-field mt-1 font-mono uppercase" value={f.code} onChange={set("code")} placeholder="WELCOME10" required />
        </label>
        <label className="text-xs font-semibold text-ink/70">Discount type
          <select className="input-field mt-1" value={f.type} onChange={set("type")}>
            <option value="percent">Percentage (%)</option>
            <option value="fixed">Fixed amount (৳)</option>
          </select>
        </label>
        <label className="text-xs font-semibold text-ink/70">{f.type === "percent" ? "Percent off *" : "Taka off *"}
          <input className="input-field mt-1" type="number" min="0" step="any" value={f.value} onChange={set("value")} required />
        </label>
        <label className="text-xs font-semibold text-ink/70">Minimum cart subtotal (৳)
          <input className="input-field mt-1" type="number" min="0" step="any" value={f.minSubtotal} onChange={set("minSubtotal")} placeholder="0 = none" />
        </label>
        {f.type === "percent" && (
          <label className="text-xs font-semibold text-ink/70">Maximum discount (৳)
            <input className="input-field mt-1" type="number" min="0" step="any" value={f.maxDiscount} onChange={set("maxDiscount")} placeholder="empty = no cap" />
          </label>
        )}
        <label className="text-xs font-semibold text-ink/70">Total uses allowed
          <input className="input-field mt-1" type="number" min="1" step="1" value={f.usageLimit} onChange={set("usageLimit")} placeholder="empty = unlimited" />
        </label>
        <label className="text-xs font-semibold text-ink/70">Starts on
          <input className="input-field mt-1" type="date" value={f.startsAt} onChange={set("startsAt")} />
        </label>
        <label className="text-xs font-semibold text-ink/70">Last valid day
          <input className="input-field mt-1" type="date" value={f.expiresAt} onChange={set("expiresAt")} />
        </label>
        <label className="text-xs font-semibold text-ink/70 sm:col-span-3">Internal note (customers never see this)
          <input className="input-field mt-1" value={f.note} onChange={set("note")} maxLength={200} />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="h-4 w-4 accent-leaf" checked={f.isActive} onChange={set("isActive")} /> Active (customers can use it)</label>
      <p className="text-xs text-ink/50">The discount applies to the product subtotal only — never to the delivery fee. Dates are Bangladesh dates.</p>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className="btn-primary !py-2 !px-5 text-sm">{saving ? "Saving…" : "Save coupon"}</button>
        <button type="button" onClick={onCancel} disabled={saving} className="btn-secondary !py-2 !px-5 text-sm">Cancel</button>
      </div>
    </form>
  );
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null); // null | form values

  async function load() {
    try {
      setCoupons(await getCoupons());
      setError("");
    } catch (err) {
      setError(err.message || "Could not load coupons. (Has migration 0002 been run? See DEPLOY.md.)");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  const toForm = (c) => ({
    id: c.id, code: c.code, type: c.type, value: c.value, minSubtotal: c.minSubtotal || "", maxDiscount: c.maxDiscount ?? "",
    usageLimit: c.usageLimit ?? "", startsAt: c.startsAt || "", expiresAt: c.expiresAt || "", note: c.note || "", isActive: c.isActive,
  });

  async function toggle(c) {
    try {
      await updateCoupon(c.id, { ...toForm(c), isActive: !c.isActive });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(c) {
    if (!window.confirm(`Delete coupon ${c.code}? Past orders keep their discount.`)) return;
    try {
      await deleteCoupon(c.id);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-medium">Coupons</h1>
          <p className="text-sm text-ink/50">Create discount codes customers can enter at checkout. Each code can have its own discount, limits and dates.</p>
        </div>
        {!editing && <button type="button" onClick={() => setEditing({ ...EMPTY })} className="btn-primary !py-2 !px-5 text-sm"><Plus size={16} /> New coupon</button>}
      </div>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      {editing && (
        <div className="mt-6">
          <CouponForm key={editing.id || "new"} initial={editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />
        </div>
      )}

      <div className="mt-6 space-y-3">
        {loading ? (
          <p className="text-sm text-ink/50">Loading…</p>
        ) : coupons.length === 0 && !error ? (
          <p className="text-sm text-ink/50">No coupons yet.</p>
        ) : (
          coupons.map((c) => {
            const [label, style] = statusOf(c);
            return (
              <article key={c.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2">
                    <Tag size={16} className="text-leaf" />
                    <span className="font-mono text-base font-bold text-forest">{c.code}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${style}`}>{label}</span>
                  </p>
                  <p className="mt-1 text-sm font-semibold">{describe(c)}{c.minSubtotal > 0 ? ` · min cart ${formatBDT(c.minSubtotal)}` : ""}</p>
                  <p className="mt-0.5 text-xs text-ink/50">
                    Used {c.usedCount}{c.usageLimit != null ? ` / ${c.usageLimit}` : " (no limit)"}
                    {c.startsAt ? ` · from ${c.startsAt}` : ""}{c.expiresAt ? ` · until ${c.expiresAt}` : ""}
                  </p>
                  {c.note && <p className="mt-0.5 text-xs text-ink/40">{c.note}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => toggle(c)} className="btn-secondary !py-1.5 !px-3 text-xs">{c.isActive ? "Deactivate" : "Activate"}</button>
                  <button type="button" onClick={() => setEditing(toForm(c))} className="rounded-full p-2 text-ink/50 hover:bg-sage-100" aria-label={`Edit ${c.code}`}><Pencil size={16} /></button>
                  <button type="button" onClick={() => remove(c)} className="rounded-full p-2 text-ink/40 hover:bg-red-50 hover:text-red-500" aria-label={`Delete ${c.code}`}><Trash2 size={16} /></button>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
