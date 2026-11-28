"use client";

import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { createWholesaleRequest } from "@/lib/wholesale";
import { normalizePhone } from "@/lib/shop";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Messages go to the same inbox as wholesale requests (Admin -> Wholesale), tagged "Inquiry - <type>".
export default function InquiryForm({ types, whatsappUrl }) {
  const [f, setF] = useState({ name: "", contact: "", type: types[0].id, message: "", website: "" }); // `website` = bot trap
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState("");
  const set = (k) => (e) => {
    setF((v) => ({ ...v, [k]: e.target.value }));
    if (errors[k]) setErrors((v) => ({ ...v, [k]: "" }));
  };

  function validate() {
    const e = {};
    if (f.name.trim().length < 2) e.name = "Please tell us your name.";
    const c = f.contact.trim();
    if (!c) e.contact = "Add a phone number or email so we can reply.";
    else if (!normalizePhone(c) && !EMAIL_RE.test(c)) e.contact = "Enter an 11-digit mobile number (01XXXXXXXXX) or a valid email.";
    if (f.message.trim().length < 10) e.message = "Please write a few words (at least 10 characters).";
    return e;
  }

  async function submit(ev) {
    ev.preventDefault();
    setServerError("");
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    if (f.website) return setSent(true); // a bot filled the hidden field: pretend it worked

    setSending(true);
    try {
      const c = f.contact.trim();
      const label = types.find((t) => t.id === f.type)?.label || "General";
      await createWholesaleRequest({
        name: f.name.trim(),
        company: "",
        phone: normalizePhone(c) || c,
        estimatedQty: "",
        partnershipType: `Inquiry - ${label}`,
        notes: f.message.trim(),
      });
      setSent(true);
    } catch (err) {
      setServerError(err?.message || "We couldn't send your message.");
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <div role="status" className="card flex h-full flex-col items-center justify-center gap-3 p-10 text-center">
        <CheckCircle2 size={44} className="text-leaf" />
        <h3 className="text-xl font-semibold text-forest">Thank you — message received!</h3>
        <p className="font-bangla text-sm text-ink/60">ধন্যবাদ! আমাদের টিম শীঘ্রই আপনার সাথে যোগাযোগ করবে।</p>
        <p className="max-w-xs text-sm text-ink/55">We'll reply on the phone number or email you gave us.</p>
        <button
          type="button"
          onClick={() => { setSent(false); setF({ name: "", contact: "", type: types[0].id, message: "", website: "" }); }}
          className="btn-secondary mt-2"
        >
          Send another message
        </button>
      </div>
    );
  }

  const field = (id) => `input-field mt-1 ${errors[id] ? "!border-red-400" : ""}`;
  const err = (id) => errors[id] && <p id={`${id}-err`} className="mt-1 text-xs font-semibold text-red-600">{errors[id]}</p>;

  return (
    <form onSubmit={submit} noValidate className="card space-y-4 p-6 sm:p-8">
      <div>
        <h3 className="text-xl font-semibold text-forest">Send us a message</h3>
        <p className="font-bangla text-xs text-ink/45">দ্রুত জানতে ফর্মটি পূরণ করুন</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-xs font-semibold text-ink/70">
          Your name *
          <input className={field("name")} value={f.name} onChange={set("name")} autoComplete="name" aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-err" : undefined} />
          {err("name")}
        </label>
        <label className="block text-xs font-semibold text-ink/70">
          Phone or email *
          <input className={field("contact")} value={f.contact} onChange={set("contact")} autoComplete="email" placeholder="01XXXXXXXXX or you@email.com" aria-invalid={!!errors.contact} aria-describedby={errors.contact ? "contact-err" : undefined} />
          {err("contact")}
        </label>
      </div>

      <label className="block text-xs font-semibold text-ink/70">
        What is this about?
        <select className="input-field mt-1" value={f.type} onChange={set("type")}>
          {types.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
      </label>

      <label className="block text-xs font-semibold text-ink/70">
        Message *
        <textarea className={`${field("message")} min-h-32 resize-y`} rows={5} maxLength={1000} value={f.message} onChange={set("message")} aria-invalid={!!errors.message} aria-describedby={errors.message ? "message-err" : undefined} />
        {err("message")}
      </label>

      {/* Bot trap: invisible to people, tempting to scripts. */}
      <div className="hidden" aria-hidden="true">
        <label>Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} /></label>
      </div>

      <div aria-live="polite">
        {serverError && (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {serverError} You can also reach us on{" "}
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline">WhatsApp</a>.
          </p>
        )}
      </div>

      <button type="submit" disabled={sending} className="btn-primary w-full sm:w-auto">
        {sending ? "Sending…" : <>Send message <Send size={16} /></>}
      </button>
    </form>
  );
}
