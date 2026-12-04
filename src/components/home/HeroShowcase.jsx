"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { formatBDT } from "@/lib/utils";

// ── HOW THIS WORKS ───────────────────────────────────────────────────────────
// The slideshow shows the products the admin ticked "Show in homepage hero slideshow" for
// (Admin -> Products -> edit a product). Up to 6 rotate, using each product's own photo.
// If nothing has been ticked yet (or the shop can't be reached), these three jar images are
// shown instead. Swap them by dropping new transparent PNGs into public/images/home/.
const FALLBACK_SLIDES = [
  { id: "garlic", name: "Garlic Paste", name_bn: "রসুন পেস্ট", image: "/images/home/garlic-paste.png", tile: "#D6EBD3", href: "/products?category=paste" },
  { id: "chili", name: "Chili Paste", name_bn: "মরিচ পেস্ট", image: "/images/home/chili-paste.png", tile: "#F5A093", href: "/products?category=paste" },
  { id: "ginger", name: "Ginger Paste", name_bn: "আদা পেস্ট", image: "/images/home/ginger-paste.png", tile: "#F6C879", href: "/products?category=paste" },
];
const SLIDE_MS = 3800; // how long each product stays on screen
// ─────────────────────────────────────────────────────────────────────────────

function toSlide(p) {
  const hasDiscount = p.discountPrice && p.discountPrice < p.price;
  return {
    id: p.id,
    name: p.name_en,
    name_bn: p.name_bn,
    image: p.imageUrl,
    price: hasDiscount ? p.discountPrice : p.price,
    photo: true, // a real shop photo: fill the whole tile
    tile: "#D6EBD3",
    href: `/product?slug=${encodeURIComponent(p.slug)}`,
  };
}

// Rotates through the slides on its own. Pauses while hovered or focused, and does not
// auto-advance for visitors who prefer reduced motion (they can still use the dots).
export default function HeroShowcase({ products = [], loading = false }) {
  const real = products.filter((p) => p.imageUrl).slice(0, 6).map(toSlide);
  const slides = real.length ? real : FALLBACK_SLIDES;
  const n = slides.length;
  const dataKey = slides.map((s) => s.id).join("|");

  const [pos, setPos] = useState({ index: 0, prev: -1 });
  const [paused, setPaused] = useState(false);
  const [calm, setCalm] = useState(false);

  useEffect(() => {
    setCalm(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  useEffect(() => setPos({ index: 0, prev: -1 }), [dataKey]); // start over when the product list changes

  useEffect(() => {
    if (n < 2 || paused || calm) return;
    const id = setInterval(() => setPos((p) => ({ index: (p.index + 1) % n, prev: p.index })), SLIDE_MS);
    return () => clearInterval(id);
  }, [n, paused, calm]);

  const show = (i) => setPos((p) => (i === p.index ? p : { index: i, prev: p.index }));

  if (loading) {
    return <div className="mx-auto aspect-[4/4.4] w-full max-w-[26rem] animate-pulse rounded-[2rem] bg-white/40 lg:max-w-[30rem]" aria-hidden="true" />;
  }

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label="Featured products"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="mx-auto w-full max-w-[26rem] lg:max-w-[30rem]"
    >
      <div className="relative aspect-[4/4.4] w-full">
        {slides.map((s, i) => {
          const state = i === pos.index ? "active" : i === pos.prev ? "prev" : "idle";
          const motion =
            state === "active" ? "z-10 translate-x-0 scale-100 opacity-100" : state === "prev" ? "-translate-x-10 scale-95 opacity-0" : "translate-x-10 scale-95 opacity-0";
          return (
            <div
              key={s.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${n}: ${s.name}`}
              aria-hidden={state !== "active"}
              inert={state !== "active"}
              style={{ background: s.tile }}
              className={`absolute inset-0 overflow-hidden rounded-[2rem] border-[6px] border-white shadow-2xl transition-all duration-700 ease-out motion-reduce:transition-none ${motion}`}
            >
              <Link href={s.href} className="block h-full w-full">
                {s.photo ? (
                  <Image src={s.image} alt={s.name} fill sizes="(max-width: 1024px) 80vw, 420px" priority={i === 0} className="object-cover" />
                ) : (
                  <>
                    <span aria-hidden className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-white/40 blur-2xl" />
                    <span aria-hidden className="absolute bottom-24 left-1/2 h-6 w-1/2 -translate-x-1/2 rounded-[50%] bg-forest/20 blur-md" />
                    <Image src={s.image} alt={`${s.name} jar`} fill sizes="(max-width: 1024px) 80vw, 420px" priority={i === 0} className="object-contain px-8 pb-24 pt-8 drop-shadow-xl" />
                  </>
                )}
                <span className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-2xl bg-white/95 px-4 py-3 shadow-lg">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold text-forest">{s.name}</span>
                    {s.name_bn && <span className="block truncate font-bangla text-xs text-ink/50">{s.name_bn}</span>}
                  </span>
                  <span className="flex shrink-0 items-center gap-2 text-sm font-bold text-leaf">
                    {s.price != null && <span className="font-extrabold">{formatBDT(s.price)}</span>}
                    <ArrowRight size={16} />
                  </span>
                </span>
              </Link>
            </div>
          );
        })}
      </div>

      {n > 1 && (
        <div className="mt-4 flex items-center justify-center">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => show(i)}
              aria-label={`Show ${s.name}`}
              aria-current={i === pos.index}
              className="group flex h-8 w-8 items-center justify-center"
            >
              <span className={`block h-2.5 rounded-full bg-forest transition-all duration-300 ${i === pos.index ? "w-7 opacity-100" : "w-2.5 opacity-30 group-hover:opacity-60"}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
