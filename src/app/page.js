"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, FlaskConical, Leaf, PackageCheck, ShieldCheck, Sprout, Truck } from "lucide-react";
import ProductGrid from "@/components/ProductGrid";
import PartnersSection from "@/components/PartnersSection";
import HeroShowcase from "@/components/home/HeroShowcase";
import ShowcaseVideo from "@/components/home/ShowcaseVideo";
import { getActiveProducts, getHeroProducts } from "@/lib/products";

const BENEFITS = [
  [Leaf, "Chemical-free"],
  [FlaskConical, "No preservatives"],
  [ShieldCheck, "Quality checked"],
  [PackageCheck, "Safely sealed"],
  [Truck, "Fast delivery"],
];

const CATEGORY_LINKS = [
  ["spices", "Everyday spices", "Freshly ground, deeply aromatic", "bg-pistachio"],
  ["oil", "Cold-pressed oils", "Pure flavour, careful extraction", "bg-mint-soft"],
  ["pickle", "Small-batch pickles", "Bright, bold family recipes", "bg-[#9BE3B9]"],
];

const INGREDIENTS = [
  [Sprout, "Farm direct", "Bought straight from partner farmers, with no middlemen."],
  [Leaf, "Natural, nothing added", "No artificial colours, no preservatives, no shortcuts."],
  [ShieldCheck, "Checked batch by batch", "Inspected for quality and hygiene before it ships."],
];

const ArrowBtn = <ArrowRight size={17} />;

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [heroProducts, setHeroProducts] = useState([]);
  const [heroLoading, setHeroLoading] = useState(true);

  useEffect(() => {
    getActiveProducts().then((items) => setProducts(items.slice(0, 8))).catch(() => setProducts([])).finally(() => setLoading(false));
    // The hero slideshow shows whichever products the admin ticked in Admin -> Products.
    getHeroProducts().then(setHeroProducts).catch(() => setHeroProducts([])).finally(() => setHeroLoading(false));
  }, []);

  return (
    <div className="overflow-hidden">
      {/* ───── Hero ───── */}
      <section className="container-px pt-2 sm:pt-4">
        <div className="relative grid items-center gap-8 overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-[#D5F7E1] via-mint-soft to-[#6FDB9B] px-6 py-10 sm:px-12 sm:py-14 lg:grid-cols-[1.05fr_0.95fr]">
          <span aria-hidden className="absolute right-[6%] top-[4%] hidden h-20 w-20 rounded-full bg-forest/90 sm:block" />
          <span aria-hidden className="absolute bottom-[8%] left-[44%] hidden h-10 w-10 rounded-full bg-leaf lg:block" />
          <span aria-hidden className="absolute left-[40%] top-[10%] hidden h-6 w-6 rounded-full bg-white lg:block" />

          <div className="relative z-10">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-forest">Real food. Real farms.</p>
            <h1 className="mt-4 text-[clamp(3.4rem,8vw,6.75rem)] leading-[0.98] text-forest">
              Pure spice,<br /><span className="text-forest-400">honest food.</span>
            </h1>
            <p className="mt-6 max-w-md text-base leading-7 text-forest/80 sm:text-lg">
              Chemical-free spices, oils and pastes from the villages of rural Bangladesh — packed with care for your family’s table.
            </p>
            <p className="font-bangla mt-2 text-sm font-semibold italic text-forest/70">বিশুদ্ধ স্বাদ, নিশ্চিন্ত প্রতিদিন।</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/products" className="btn-primary">Shop now {ArrowBtn}</Link>
              <Link href="/about" className="btn-secondary">Why Purebreed</Link>
            </div>
          </div>

          <div className="relative z-10"><HeroShowcase products={heroProducts} loading={heroLoading} /></div>
        </div>
      </section>

      {/* ───── Benefit strip ───── */}
      <section aria-label="Why Purebreed" className="container-px">
        <ul className="grid grid-cols-2 gap-y-6 py-9 text-center sm:grid-cols-5 sm:divide-x sm:divide-forest/10">
          {BENEFITS.map(([Icon, label]) => (
            <li key={label} className="flex flex-col items-center gap-3 px-2 text-sm font-semibold text-forest">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-forest text-mint"><Icon size={24} /></span>
              {label}
            </li>
          ))}
        </ul>
      </section>

      {/* ───── Favourites ───── */}
      <section className="container-px">
        <div className="rounded-[1.75rem] bg-sage-100 p-5 sm:p-9">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-forest">Our favourites</p>
              <h2 className="section-title mt-1">Food you’ll love</h2>
            </div>
            <Link href="/products" className="flex min-h-11 shrink-0 items-center gap-1 whitespace-nowrap text-sm font-bold text-forest hover:text-leaf">View all <ArrowRight size={17} /></Link>
          </div>
          <ProductGrid products={products} loading={loading} />
        </div>
      </section>

      {/* ───── Shop by need ───── */}
      <section className="container-px py-16 sm:py-20">
        <div className="mb-8"><p className="eyebrow">Shop by pantry need</p><h2 className="section-title mt-2">Everyday essentials, made better</h2></div>
        <div className="grid gap-5 md:grid-cols-3">
          {CATEGORY_LINKS.map(([id, title, subtitle, tile], index) => (
            <Link key={id} href={`/products?category=${id}`} className={`group relative min-h-60 overflow-hidden rounded-[1.75rem] ${tile} p-7 transition hover:-translate-y-1 hover:shadow-xl`}>
              <span className="text-xs font-extrabold uppercase tracking-widest text-forest/60">0{index + 1}</span>
              <h3 className="mt-10 font-display text-3xl font-normal uppercase leading-none text-forest">{title}</h3>
              <p className="mt-3 text-sm text-forest/75">{subtitle}</p>
              <span className="absolute bottom-6 right-6 flex h-11 w-11 items-center justify-center rounded-full bg-white text-forest transition group-hover:bg-forest group-hover:text-white"><ArrowRight size={18} /></span>
            </Link>
          ))}
        </div>
      </section>

      {/* ───── Good ingredients ───── */}
      <section className="container-px grid items-center gap-10 pb-16 sm:pb-20 lg:grid-cols-[1fr_2fr]">
        <div>
          <h2 className="font-display text-[clamp(2.75rem,5.5vw,4.5rem)] font-normal uppercase leading-[1.02] text-forest">Good ingredients.<br />Great taste.</h2>
          <div className="mt-5 h-2 w-36 -rotate-2 rounded-full bg-mint" />
        </div>
        <div className="grid gap-8 text-center sm:grid-cols-3">
          {INGREDIENTS.map(([Icon, title, body]) => (
            <div key={title}>
              <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-pistachio text-leaf"><Icon size={36} /></span>
              <h3 className="mt-4 text-xs font-extrabold uppercase tracking-[0.14em] text-forest">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-ink/65">{body}</p>
            </div>
          ))}
          <div className="sm:col-span-3"><Link href="/about" className="btn-primary">Our story</Link></div>
        </div>
      </section>

      {/* ───── Video + wholesale ───── */}
      <section className="container-px pb-16 sm:pb-20">
        <div className="grid gap-5 md:grid-cols-2">
          <ShowcaseVideo src="/hero-showcase.mp4" label="Purebreed products showcase video" />
          <div className="flex flex-col justify-center gap-4 rounded-[1.5rem] bg-pistachio p-8 sm:p-12">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-forest">Bulk &amp; wholesale</p>
            <h2 className="font-display text-[clamp(2.4rem,4.4vw,3.6rem)] font-normal uppercase leading-[1.02] text-forest">Pure, honest,<br />straight from the farm</h2>
            <p className="max-w-md text-base leading-7 text-forest/80">Stocking a shop or running a kitchen? Talk to us about bulk orders and partnerships.</p>
            <div className="pt-1"><Link href="/wholesale" className="btn-primary">Wholesale enquiries {ArrowBtn}</Link></div>
          </div>
        </div>
      </section>

      {/* ───── Promise ───── */}
      <section className="container-px pb-16 sm:pb-20">
        <div className="grid overflow-hidden rounded-[2rem] bg-forest text-white lg:grid-cols-2">
          <div className="p-8 sm:p-12"><p className="eyebrow !text-mint">The Purebreed promise</p><h2 className="mt-4 font-display text-4xl font-normal uppercase leading-[1.02] sm:text-5xl">Food should be easy to trust.</h2><p className="mt-5 max-w-lg leading-7 text-white/70">We keep labels clear, source carefully and pack every batch with the same attention we expect for our own families.</p><Link href="/about" className="btn-secondary mt-8 !border-white/20 !bg-white/10 !text-white">Meet Purebreed {ArrowBtn}</Link></div>
          <div className="grid grid-cols-2 border-l border-white/10">
            {[["100%", "transparent ingredient focus"], ["1–5", "business days delivery"], ["24h", "issue reporting support"], ["COD", "cash on delivery available"]].map(([big, small], i) => (
              <div key={big} className={`p-8 ${i % 2 === 0 ? "border-r border-white/10" : ""} ${i < 2 ? "border-b border-white/10" : ""}`}>
                <p className="font-display text-4xl text-mint">{big}</p>
                <p className="mt-2 text-sm text-white/60">{small}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <PartnersSection />
    </div>
  );
}
