"use client";

import Link from "next/link";
import Image from "next/image";
import { useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronDown, MessageCircle } from "lucide-react";
import { CONTACT_INFO, POLICY_SECTIONS } from "@/lib/policyContent";

// lucide has no brand icons, so Facebook's "f" is drawn here.
function FacebookIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.7V21h2.8z" />
    </svg>
  );
}

function AccordionItem({ section, isOpen, onToggle }) {
  return (
    <div className="border-b border-white/10">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between py-3 text-left font-bangla text-sm font-semibold text-white/90 hover:text-mint"
        aria-expanded={isOpen}
      >
        {section.title_bn}
        <span className="ml-3 text-mint" aria-hidden="true">{isOpen ? "−" : "+"}</span>
      </button>
      {isOpen && <p className="pb-4 font-bangla text-sm leading-relaxed text-white/60">{section.body_bn}</p>}
    </div>
  );
}

const QUICK_LINKS = [
  ["/products", "Products"],
  ["/wholesale", "Wholesale"],
  ["/about", "About Us"],
  ["/terms", "Terms & Conditions"],
  ["/privacy", "Privacy Policy"],
  ["/contact", "Contact"],
  ["/faq", "Help & FAQs"],
  ["/track-order", "Track order"],
  ["/admin/login", "Admin"],
];

export default function Footer() {
  const [openId, setOpenId] = useState(null);
  const [more, setMore] = useState(false);
  const panelRef = useRef(null);
  const pathname = usePathname();

  if (pathname.startsWith("/admin")) return null;

  const whatsappUrl = `https://wa.me/${CONTACT_INFO.whatsapp.replace(/[^0-9]/g, "")}`;

  function toggleMore() {
    const next = !more;
    setMore(next);
    if (next) {
      // Bring the opened menu into view once it has grown.
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setTimeout(() => panelRef.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "nearest" }), 350);
    }
  }

  const socialBtn =
    "inline-flex min-h-11 items-center gap-2 rounded-full bg-mint px-5 py-2.5 text-sm font-bold text-forest transition hover:-translate-y-0.5 hover:bg-white";

  return (
    <footer className="mt-8 bg-forest text-cream">
      <div className="container-px py-10">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <Image src="/logo-purebreed-dark.png" alt="Purebreed" width={150} height={95} className="h-14 w-auto" />
            <p className="mt-3 max-w-xs font-bangla text-sm leading-relaxed text-white/70">{CONTACT_INFO.tagline}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a href={CONTACT_INFO.facebook} target="_blank" rel="noopener noreferrer" className={socialBtn}>
              <FacebookIcon className="h-[18px] w-[18px]" /> Facebook
            </a>
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={socialBtn}>
              <MessageCircle size={18} /> WhatsApp
            </a>
            <button
              type="button"
              onClick={toggleMore}
              aria-expanded={more}
              aria-controls="footer-more"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 px-5 py-2.5 text-sm font-bold transition hover:border-mint hover:text-mint"
            >
              More links &amp; policies
              <ChevronDown size={18} className={`transition-transform duration-300 ${more ? "rotate-180" : ""}`} />
            </button>
          </div>
        </div>

        {/* Dropdown: everything that used to sit in the footer (links, contact details, policies). */}
        <div
          id="footer-more"
          ref={panelRef}
          inert={!more}
          aria-hidden={!more}
          className={`grid transition-[grid-template-rows] duration-500 ease-out ${more ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
        >
          <div className="overflow-hidden">
            <div className="grid gap-10 border-t border-white/10 pt-10 mt-8 lg:grid-cols-[1fr_1.2fr]">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-mint">Quick links</h3>
                <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm text-white/70">
                  {QUICK_LINKS.map(([href, label]) => (
                    <li key={href}>
                      <Link href={href} className="hover:text-white">{label}</Link>
                    </li>
                  ))}
                </ul>
                <div className="mt-6 text-sm text-white/70">
                  <p>WhatsApp: {CONTACT_INFO.whatsapp}</p>
                  <p className="mt-1">
                    Factory:{" "}
                    <a href={CONTACT_INFO.factoryMapUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-white/30 underline-offset-2 hover:text-mint">
                      {CONTACT_INFO.factoryAddress}
                    </a>
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-mint">নীতিমালা</h3>
                <div className="mt-2">
                  {POLICY_SECTIONS.map((section) => (
                    <AccordionItem
                      key={section.id}
                      section={section}
                      isOpen={openId === section.id}
                      onToggle={() => setOpenId(openId === section.id ? null : section.id)}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-5 text-center text-xs text-white/50">
        © {new Date().getFullYear()} Purebreed. All rights reserved.
      </div>
    </footer>
  );
}
