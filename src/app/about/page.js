import { ArrowRight, CheckCircle2, ClipboardCheck, Clock, ExternalLink, Factory, Globe2, Heart, Mail, MapPin, MessageCircle, Phone, ShieldCheck, Sprout } from "lucide-react";
import ArtImage from "@/components/about/ArtImage";
import PartnerLogo from "@/components/about/PartnerLogo";
import InquiryForm from "@/components/about/InquiryForm";
import Reveal from "@/components/about/Reveal";
import { BRAND_INTRO, CONTACT, HERO, INQUIRY_TYPES, JOURNEY, PARTNERS, PARTNERS_SECTION, STORY_STEPS, TEAM, TEAM_SECTION, TRUST_STATS } from "@/lib/aboutData";

// All copy, numbers, people, partners and image paths live in src/lib/aboutData.js.
export const metadata = {
  title: "About Us — Purebreed",
  description: "Pure, chemical-free food from rural Bangladesh to your table. Meet the farmers, the QA team and the people behind Purebreed.",
};

const TRUST_ICONS = { sprout: Sprout, shield: ShieldCheck, clipboard: ClipboardCheck, heart: Heart };

function SectionHead({ eyebrow, title, title_bn, intro, align = "center" }) {
  return (
    <div className={`max-w-2xl ${align === "center" ? "mx-auto text-center" : ""}`}>
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="section-title mt-2">{title}</h2>
      {title_bn && <p className="font-bangla mt-2 text-sm text-ink/50">{title_bn}</p>}
      {intro && <p className="mt-4 text-sm leading-relaxed text-ink/60 sm:text-base">{intro}</p>}
    </div>
  );
}

export default function AboutPage() {
  const waDigits = CONTACT.whatsapp.replace(/[^0-9]/g, "");
  const waUrl = `https://wa.me/${waDigits}`;

  // Only real, filled-in contact details become rows (blank ones in aboutData.js are hidden).
  const contactRows = [
    CONTACT.whatsapp && { icon: MessageCircle, label: "WhatsApp", value: CONTACT.whatsapp, href: waUrl, external: true },
    CONTACT.phone && { icon: Phone, label: "Phone", value: CONTACT.phone, href: `tel:${CONTACT.phone.replace(/[^+\d]/g, "")}` },
    CONTACT.email && { icon: Mail, label: "Email", value: CONTACT.email, href: `mailto:${CONTACT.email}` },
    CONTACT.address && { icon: MapPin, label: "Address", value: CONTACT.address },
    CONTACT.factoryAddress && { icon: Factory, label: "Factory location", value: CONTACT.factoryAddress, href: CONTACT.factoryMapUrl, external: true },
    CONTACT.hours && { icon: Clock, label: "Business hours", value: CONTACT.hours },
    CONTACT.facebook && { icon: Globe2, label: "Facebook", value: "facebook.com/pureebreed", href: CONTACT.facebook, external: true },
  ].filter(Boolean);

  const partners = PARTNERS.filter((p) => PARTNERS_SECTION.showEmptySlots || p.name || p.logo);

  return (
    <>
      {/* ───────────── 1. HERO ───────────── */}
      <section className="relative overflow-hidden bg-gradient-to-b from-sage-50 to-[#fbfcf9]">
        <span aria-hidden className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-mint/15 blur-3xl" />
        <span aria-hidden className="pointer-events-none absolute -right-16 bottom-0 h-72 w-72 rounded-full bg-turmeric/15 blur-3xl" />
        <div className="container-px relative grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-2 lg:gap-14 lg:py-20">
          <Reveal>
            <span className="leaf-badge inline-flex items-center gap-2 bg-mint px-3 py-1 text-xs font-bold text-forest">
              {HERO.badge} <span className="font-bangla font-semibold text-forest/70">· {HERO.badge_bn}</span>
            </span>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.1] text-forest sm:text-5xl lg:text-6xl">{HERO.title}</h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink/70 sm:text-lg">{HERO.subtitle}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={HERO.primaryCta.href} className="btn-primary">{HERO.primaryCta.label} <ArrowRight size={17} /></a>
              <a href={HERO.secondaryCta.href} className="btn-secondary">{HERO.secondaryCta.label}</a>
            </div>
            {HERO.tagline && <p className="font-bangla mt-6 text-sm italic text-leaf">{HERO.tagline}</p>}
          </Reveal>

          <Reveal delay={120}>
            <div className="relative mx-auto w-full max-w-xl">
              <span aria-hidden className="absolute -bottom-4 -right-4 h-full w-full rounded-xl2 bg-mint-soft/70" />
              <ArtImage src={HERO.image} alt={HERO.imageAlt} ratio="aspect-[5/4]" priority className="relative" />
              {HERO.chip && (
                <span className="absolute -bottom-3 left-4 flex items-center gap-2 rounded-full border border-forest/10 bg-white px-4 py-2 text-xs font-bold text-forest shadow-card">
                  <ShieldCheck size={15} className="text-leaf" /> {HERO.chip}
                </span>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ───────────── 2. FARM-TO-TABLE JOURNEY ───────────── */}
      <section className="container-px py-16 sm:py-24">
        <Reveal><SectionHead eyebrow={JOURNEY.eyebrow} title={JOURNEY.title} title_bn={JOURNEY.title_bn} /></Reveal>

        <div className="relative mt-14 sm:mt-20">
          {/* soft dashed connector running through the step numbers (desktop) */}
          <div aria-hidden className="absolute bottom-0 left-1/2 top-0 hidden -translate-x-1/2 border-l-2 border-dashed border-leaf/25 [mask-image:linear-gradient(to_bottom,transparent,black_8%,black_92%,transparent)] md:block" />

          <ol className="space-y-16 md:space-y-28">
            {STORY_STEPS.map((step, i) => {
              const textLeft = i % 2 === 0; // zig-zag: text left on 1 & 3, right on 2 & 4
              return (
                <li key={step.title} className="relative grid items-center gap-8 md:grid-cols-2 md:gap-24">
                  <span aria-hidden className="absolute left-1/2 top-1/2 z-10 hidden h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-leaf bg-white font-display text-lg font-semibold text-leaf shadow-card md:flex">
                    {i + 1}
                  </span>

                  <Reveal className={textLeft ? "md:order-2" : ""} delay={60}>
                    <div className="relative">
                      <span aria-hidden className={`absolute -bottom-3 h-full w-full rounded-xl2 bg-sage-100 ${textLeft ? "-left-3" : "-right-3"}`} />
                      <ArtImage src={step.image} alt={step.imageAlt} className="relative" />
                    </div>
                  </Reveal>

                  <Reveal className={textLeft ? "md:order-1" : ""} delay={140}>
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-leaf font-display text-base font-semibold text-white md:hidden" aria-hidden>{i + 1}</span>
                    <p className="eyebrow mt-3 md:mt-0">Step {i + 1}</p>
                    <h3 className="mt-2 text-2xl font-semibold leading-snug text-forest sm:text-3xl">{step.title}</h3>
                    <p className="font-bangla mt-1 text-sm text-ink/45">{step.title_bn}</p>
                    <p className="mt-4 text-base leading-relaxed text-ink/70">{step.body}</p>
                    {step.points.length > 0 && (
                      <ul className="mt-5 flex flex-wrap gap-2">
                        {step.points.map((p) => (
                          <li key={p} className="flex items-center gap-1.5 rounded-full bg-sage-100 px-3 py-1.5 text-xs font-bold text-forest">
                            <CheckCircle2 size={14} className="text-leaf" /> {p}
                          </li>
                        ))}
                      </ul>
                    )}
                  </Reveal>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* ───────────── 3. TRUST & IMPACT STRIP ───────────── */}
      <section className="bg-sage-50 py-14 sm:py-16">
        <div className="container-px">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {TRUST_STATS.map((s, i) => {
              const Icon = TRUST_ICONS[s.icon] || ShieldCheck;
              return (
                <Reveal key={s.label} delay={i * 80}>
                  <div className="card group h-full p-5 text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-forest/10 sm:p-6">
                    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-mint-soft text-leaf transition-transform duration-300 group-hover:scale-110">
                      <Icon size={22} />
                    </span>
                    <p className="mt-4 font-display text-2xl font-semibold text-forest sm:text-3xl">{s.value}</p>
                    <p className="mt-1 text-sm font-bold text-ink">{s.label}</p>
                    {s.note && <p className="mt-1 text-xs text-ink/50">{s.note}</p>}
                  </div>
                </Reveal>
              );
            })}
          </div>
          {BRAND_INTRO && (
            <Reveal>
              <p className="font-bangla mx-auto mt-10 max-w-3xl whitespace-pre-line text-center text-sm leading-relaxed text-ink/60">{BRAND_INTRO}</p>
            </Reveal>
          )}
        </div>
      </section>

      {/* ───────────── 4. TEAM ───────────── */}
      <section id="team" className="container-px scroll-mt-28 py-16 sm:py-24">
        <Reveal><SectionHead eyebrow={TEAM_SECTION.eyebrow} title={TEAM_SECTION.title} title_bn={TEAM_SECTION.title_bn} /></Reveal>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {TEAM.map((m, i) => (
            <Reveal key={`${m.role}-${i}`} delay={i * 80}>
              <article className="card group flex h-full flex-col items-center gap-4 p-6 text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-forest/10">
                {/* Portrait: a photo or cartoon avatar if `image` is set, otherwise tinted initials */}
                <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-mint-soft to-sage-100 ring-4 ring-white shadow-card transition-transform duration-300 group-hover:scale-105">
                  <span aria-hidden className="absolute inset-0 flex items-center justify-center font-display text-2xl font-semibold text-forest/60">{m.initials}</span>
                  {m.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.image} alt={`Portrait of ${m.name}`} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                  )}
                </div>
                <div>
                  <h3 className="font-body text-base font-bold text-ink">{m.name}</h3>
                  <p className="mt-0.5 text-sm font-semibold text-leaf">{m.role}</p>
                  <p className="font-bangla text-xs text-ink/45">{m.role_bn}</p>
                </div>
                <p className="text-sm leading-relaxed text-ink/60">{m.bio}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ───────────── 5. PARTNERS ───────────── */}
      <section className="bg-sage-50 py-16 sm:py-24">
        <div className="container-px">
          <Reveal><SectionHead eyebrow={PARTNERS_SECTION.eyebrow} title={PARTNERS_SECTION.title} title_bn={PARTNERS_SECTION.title_bn} intro={PARTNERS_SECTION.intro} /></Reveal>
          <div className="mx-auto mt-12 grid max-w-5xl grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {partners.map((p, i) => {
              const Tile = p.link ? "a" : "div";
              const linkProps = p.link ? { href: p.link, target: "_blank", rel: "noopener noreferrer", "aria-label": p.name || p.kind } : {};
              return (
                <Reveal key={i} delay={(i % 4) * 70}>
                  <Tile {...linkProps} className="card group flex h-full flex-col items-center gap-3 p-5 text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-forest/10">
                    <div className="relative flex h-20 w-full items-center justify-center overflow-hidden rounded-lg bg-sage-50">
                      <PartnerLogo src={p.logo} alt={p.name || p.kind} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-ink">{p.name || <span className="text-ink/30">Your partner here</span>}</p>
                      <p className="mt-0.5 text-xs text-ink/45">{p.kind}</p>
                    </div>
                    {p.link && <ExternalLink size={12} className="text-leaf opacity-60 transition-opacity group-hover:opacity-100" aria-hidden />}
                  </Tile>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ───────────── 6. CONTACT + QUICK INQUIRY ───────────── */}
      <section id="contact" className="container-px scroll-mt-28 py-16 sm:py-24">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.15fr] lg:gap-12">
          <Reveal>
            <SectionHead align="left" eyebrow={CONTACT.eyebrow} title={CONTACT.title} title_bn={CONTACT.title_bn} intro={CONTACT.intro} />
            <ul className="mt-8 space-y-3">
              {contactRows.map((r) => {
                const body = (
                  <>
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-mint-soft text-leaf transition-transform duration-300 group-hover:scale-110"><r.icon size={20} /></span>
                    <span className="min-w-0">
                      <span className="block text-xs font-bold uppercase tracking-wide text-ink/40">{r.label}</span>
                      <span className="block break-words text-sm font-semibold text-forest">{r.value}</span>
                    </span>
                  </>
                );
                return (
                  <li key={r.label}>
                    {r.href ? (
                      <a href={r.href} {...(r.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="card group flex items-center gap-4 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-leaf hover:shadow-lg hover:shadow-forest/10">{body}</a>
                    ) : (
                      <div className="card flex items-center gap-4 p-4">{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Reveal>

          <Reveal delay={120}>
            <InquiryForm types={INQUIRY_TYPES} whatsappUrl={waUrl} />
          </Reveal>
        </div>
      </section>
    </>
  );
}
