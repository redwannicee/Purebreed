"use client";

import Image from "next/image";
import { useState } from "react";
import { Banknote, Check, Copy, Download } from "lucide-react";
import { ACCEPTED_LOGOS, ROCKET } from "@/lib/paymentConfig";
import { formatBDT } from "@/lib/utils";

// Order here is the order shown at checkout. The server only accepts what is listed in
// PAYMENT_METHODS (src/lib/shop.js), so change both places together.
const METHODS = [
  { id: "rocket", label: ROCKET.label, sub: "বাংলা QR", logo: ROCKET.logo },
  { id: "cod", label: "Cash on Delivery", sub: "পণ্য হাতে পেয়ে পরিশোধ", Icon: Banknote },
];

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard blocked: the number is still on screen to type or long-press
    }
  }
  return (
    <button type="button" onClick={copy} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-forest/15 bg-white px-3 text-xs font-bold text-forest transition hover:border-leaf">
      {copied ? <Check size={14} className="text-leaf" /> : <Copy size={14} />} {copied ? "Copied" : "Copy"}
    </button>
  );
}

export default function PaymentOptions({ method, total, onMethodChange, transactionId, onTransactionIdChange, senderPhone, onSenderPhoneChange }) {
  const rocketDisplay = ROCKET.accountNumber;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {METHODS.map(({ id, label, sub, Icon, logo }) => (
          <label
            key={id}
            className={`card flex cursor-pointer flex-col items-center justify-center gap-1.5 p-4 text-center transition ${method === id ? "border-leaf ring-2 ring-leaf/15" : "hover:border-leaf/40"}`}
          >
            {logo ? (
              <Image src={logo} alt="" width={40} height={34} className="h-[26px] w-auto rounded" />
            ) : (
              <Icon size={26} className={method === id ? "text-leaf" : "text-forest/55"} />
            )}
            <span className="text-sm font-bold">{label}</span>
            <span className="font-bangla text-[11px] font-semibold text-ink/50">{sub}</span>
            <input type="radio" name="paymentMethod" className="sr-only" checked={method === id} onChange={() => onMethodChange(id)} />
          </label>
        ))}
      </div>

      {method === "rocket" && (
        <div className="card space-y-5 p-4 sm:p-5">
          {/* One QR, any app */}
          <div className="rounded-xl bg-sage-50 p-3 text-center sm:p-4">
            <p className="font-bangla text-sm font-bold leading-7 text-forest sm:text-base">
              যেকোনো মোবাইল ব্যাংকিং (MFS) ও ব্যাংকের অ্যাপ দিয়ে একটি QR স্ক্যান করেই পেমেন্ট করুন
            </p>
            <ul className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-3" aria-label="Supported payment apps and networks">
              {ACCEPTED_LOGOS.map((l) => (
                <li key={l.name}>
                  <Image src={l.src} alt={l.name} width={l.w} height={l.h} className="h-8 w-auto" />
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
            <div className="shrink-0 text-center">
              <div className="rounded-2xl border border-forest/10 bg-white p-2 shadow-card">
                <Image src={ROCKET.qrImage} alt="Bangla QR merchant code for Purebreed" width={300} height={300} className="h-48 w-48 sm:h-52 sm:w-52" />
              </div>
              <a href={ROCKET.qrImage} download="purebreed-bangla-qr.png" className="mt-2 inline-flex min-h-9 items-center gap-1.5 text-xs font-bold text-leaf underline">
                <Download size={14} /> Save QR image
              </a>
            </div>

            <div className="min-w-0 flex-1 space-y-3 text-sm">
              <div className="rounded-xl bg-sage-100 p-3">
                <p className="text-xs font-bold uppercase tracking-wide text-ink/50">Amount to pay</p>
                <p className="font-display text-3xl text-forest">{formatBDT(total)}</p>
                <p className="font-bangla text-xs text-ink/60">QR স্ক্যান করার পর অ্যাপে ঠিক এই পরিমাণ লিখুন।</p>
              </div>

              <p className="font-bangla text-xs leading-6 text-ink/70">
                ১) রকেট বা যেকোনো ব্যাংকিং অ্যাপ দিয়ে এই <strong>QR কোড স্ক্যান</strong> করে পেমেন্ট করুন।<br />
                ২) পেমেন্ট শেষে নিচে <strong>Transaction ID</strong> ও যে নম্বর থেকে পাঠিয়েছেন তা দিন। যাচাইয়ের পর অর্ডার নিশ্চিত করা হবে।
              </p>

              <div className="border-t border-forest/10 pt-3">
                <p className="font-bangla text-xs text-ink/60">অথবা রকেট একাউন্ট থেকে এই নম্বরে পেমেন্ট করুন:</p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="font-mono text-base font-bold tracking-wide text-forest">{rocketDisplay}</span>
                  <CopyButton text={ROCKET.accountNumber} />
                </div>
                <p className="mt-2 text-xs text-ink/50">
                  {ROCKET.merchantName} · {ROCKET.city}
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-ink/70">Transaction ID</label>
              <input className="input-field" value={transactionId} onChange={(e) => onTransactionIdChange(e.target.value)} required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-ink/70">Sender phone number</label>
              <input type="tel" className="input-field" value={senderPhone} onChange={(e) => onSenderPhoneChange(e.target.value)} required />
            </div>
          </div>
        </div>
      )}

      {method === "cod" && <p className="font-bangla card p-4 text-xs text-ink/70">ডেলিভারির সময় পণ্য গ্রহণ করে নগদ পরিশোধ করুন।</p>}
    </div>
  );
}
