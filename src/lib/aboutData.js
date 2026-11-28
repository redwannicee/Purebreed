// ─────────────────────────────────────────────────────────────────────────────
//  /about PAGE CONTENT  —  edit this file to change text, numbers, people & images.
//  No code knowledge needed: change the quoted text, save, done.
//
//  ILLUSTRATION FILES — drop your cartoon images into  public/images/about/  using
//  EXACTLY these names (PNG, JPG or WebP all work if you change the extension below).
//  Until a file exists, a tidy placeholder with the caption is shown automatically.
//
//    hero-farm-to-table.png   ~1500 x 1200 px (5:4)   rural farming -> happy family meal
//    story-1-farmers.png      ~1200 x  900 px (4:3)   smiling farmers harvesting crops
//    story-2-organic.png      ~1200 x  900 px (4:3)   natural ingredients + "100% Chemical-Free" badge
//    story-3-qa.png           ~1200 x  900 px (4:3)   QA team in aprons/gloves/hairnets sealing packs
//    story-4-family.png       ~1200 x  900 px (4:3)   happy Bangladeshi family sharing a meal
//    team-*.png               ~ 600 x  600 px (1:1)   portraits or cartoon avatars (see TEAM below)
//    partners/*.png           ~ 400 x  200 px         partner logos, transparent background is best
// ─────────────────────────────────────────────────────────────────────────────
import { CONTACT_INFO } from "@/lib/policyContent";

// ── 1. HERO ──────────────────────────────────────────────────────────────────
export const HERO = {
  badge: "Our Story",
  badge_bn: "আমাদের গল্প",
  title: "Pure by Nature, Honest by Promise",
  // Two or three short lines works best.
  subtitle:
    "Purebreed brings 100% pure, chemical-free food from the villages of rural Bangladesh to your table in the city. No shortcuts, no middlemen, no mystery ingredients — just honest food you can trust your family with.",
  tagline: CONTACT_INFO.tagline, // shown under the buttons (comes from policyContent.js)
  image: "/images/about/hero-farm-to-table.png",
  imageAlt: "Illustration: rural Bangladeshi farmland turning into a happy family meal at the table",
  chip: "100% chemical-free", // small floating label on the hero image ("" to hide)
  primaryCta: { label: "Shop our products", href: "/products" },
  secondaryCta: { label: "Meet our team", href: "#team" }, // "#contact" also works
};

// ── 2. FARM-TO-TABLE JOURNEY (4 zig-zag steps) ───────────────────────────────
export const JOURNEY = {
  eyebrow: "How it reaches you",
  title: "Our Farm-to-Table Journey",
  title_bn: "খামার থেকে আপনার টেবিলে",
};

export const STORY_STEPS = [
  {
    title: "Direct From Rural Bangladesh Farmers",
    title_bn: "গ্রামবাংলার কৃষকের কাছ থেকে সরাসরি",
    body: "We work hand in hand with dedicated farmers in villages across rural Bangladesh. With no middlemen between us, farmers are paid fairly and the honest, time-tested ways of growing food stay alive.",
    points: ["No middlemen", "Fair pay for farmers"], // small tick-chips ([] to hide)
    image: "/images/about/story-1-farmers.png",
    imageAlt: "Illustration: smiling Bangladeshi farmers harvesting fresh crops in the field",
  },
  {
    title: "100% Organic & Chemical-Free Guarantee",
    title_bn: "১০০% রাসায়নিকমুক্ত অঙ্গীকার",
    body: "Our standard has no exceptions: no harmful pesticides, no artificial colours, no preservatives and no adulteration. What you taste is the real flavour and goodness of the ingredient, just as nature made it.",
    points: ["No pesticides", "No artificial colours", "No preservatives"],
    image: "/images/about/story-2-organic.png",
    imageAlt: "Illustration: pure natural ingredients with a glowing 100% Chemical-Free badge",
  },
  {
    title: "Strict QA, Hygiene & Safe Packaging",
    title_bn: "কঠোর মান নিয়ন্ত্রণ ও নিরাপদ প্যাকেজিং",
    body: "Our Quality Assurance team checks every batch with care. Food-grade hygiene is the rule in our kitchen — aprons, gloves and hairnets — and each order is sealed in clean, tamper-proof packaging before it leaves us.",
    points: ["Every batch inspected", "Tamper-proof sealing"],
    image: "/images/about/story-3-qa.png",
    imageAlt: "Illustration: QA team in aprons, gloves and hairnets checking quality and sealing Purebreed packs",
  },
  {
    title: "Fresh to Your Family's Table",
    title_bn: "আপনার পরিবারের টেবিলে তাজা",
    body: "Every jar, bottle and pack is made so you never have to wonder what is on your dining table. Cook, share and eat with complete peace of mind — that is the whole reason Purebreed exists.",
    points: [],
    image: "/images/about/story-4-family.png",
    imageAlt: "Illustration: a happy Bangladeshi family sharing a wholesome meal together",
  },
];

// ── 3. TRUST & IMPACT STRIP (4 cards) ────────────────────────────────────────
// ⚠ Replace the "placeholder" numbers with REAL, verifiable figures before you
//   publish — customers (and consumer-protection rules) expect claims to be true.
//   `icon` options: "sprout" | "shield" | "clipboard" | "heart"
export const TRUST_STATS = [
  { icon: "sprout", value: "50+", label: "Partner farmers", note: "Our direct rural farm network", placeholder: true },
  { icon: "shield", value: "100%", label: "Chemical & preservative free", note: "Our promise on every product" },
  { icon: "clipboard", value: "Every batch", label: "QA & hygiene checked", note: "Multi-step quality checks" },
  { icon: "heart", value: "1,000+", label: "Families trust us", note: "And growing every week", placeholder: true },
];

// Kept from the original About page (legal/compliance statement). Shown quietly under the strip.
export { BRAND_INTRO } from "@/lib/policyContent";

// ── 4. TEAM ──────────────────────────────────────────────────────────────────
// `image`: "/images/about/team-yourname.png" (photo or cartoon avatar), or "" to show initials.
// The bios are warm role descriptions — rewrite each with the person's real story.
export const TEAM_SECTION = {
  eyebrow: "Meet our team",
  title: "The People Behind the Purity",
  title_bn: "যাদের হাত ধরে Purebreed আজকের জায়গায়",
};

export const TEAM = [
  {
    name: "Md Redwan Rashid Nice",
    role: "Founder & CEO",
    role_bn: "প্রতিষ্ঠাতা ও সিইও",
    bio: "Started Purebreed to put honest, chemical-free food on every Bangladeshi table.",
    initials: "RN",
    image: "",
  },
  {
    name: "Team Member Name", // ← replace
    role: "Head of Operations",
    role_bn: "অপারেশন প্রধান",
    bio: "Keeps every order moving smoothly from our kitchen to your door.",
    initials: "TM",
    image: "",
  },
  {
    name: "Team Member Name", // ← replace
    role: "Sourcing & Farmer Relations Lead",
    role_bn: "সোর্সিং ও কৃষক সম্পর্ক প্রধান",
    bio: "Walks the fields with our partner farmers and keeps those relationships strong and fair.",
    initials: "TM",
    image: "",
  },
  {
    name: "Team Member Name", // ← replace
    role: "Quality Assurance Lead",
    role_bn: "মান নিয়ন্ত্রণ প্রধান",
    bio: "Checks every batch so only food we would serve our own families leaves the door.",
    initials: "TM",
    image: "",
  },
];

// ── 5. PARTNERS ──────────────────────────────────────────────────────────────
// `logo`: "/images/about/partners/xyz.png" or a full https:// image link, "" = no logo yet.
// `link`: optional website / Facebook page ("" = tile is not clickable).
export const PARTNERS_SECTION = {
  eyebrow: "Who we work with",
  title: "Our Partner Brands & Collaborators",
  title_bn: "আমাদের অংশীদারগণ",
  intro: "Farming collectives, logistics partners and fellow brands who share our belief in honest food.",
  // true  = show the empty "your partner here" slots (good while you build the list)
  // false = hide every partner that has no logo/name yet (recommended at launch)
  showEmptySlots: true,
};

export const PARTNERS = [
  {
    name: "কৃষিসম্ভার অর্গানিক ফুড", // real partner, kept from the previous page
    kind: "Partner brand",
    logo: "https://lh3.googleusercontent.com/d/1N25dRly16F7uUdzBaSuyol-eEKYyWQnw",
    link: "https://www.facebook.com/BHMVANDER",
  },
  { name: "", kind: "Farming collective", logo: "", link: "" },
  { name: "", kind: "Farming collective", logo: "", link: "" },
  { name: "", kind: "Logistics partner", logo: "", link: "" },
  { name: "", kind: "Logistics partner", logo: "", link: "" },
  { name: "", kind: "Partner brand", logo: "", link: "" },
  { name: "", kind: "Partner brand", logo: "", link: "" },
  { name: "", kind: "Partner brand", logo: "", link: "" },
];

// ── 6. CONTACT ───────────────────────────────────────────────────────────────
// WhatsApp, Facebook and the factory location come from the site-wide CONTACT_INFO,
// so they always match the footer. Anything left "" is simply hidden.
export const CONTACT = {
  eyebrow: "Get in touch",
  title: "We'd love to hear from you",
  title_bn: "আমাদের সাথে যোগাযোগ করুন",
  intro: "Questions about our products, feedback, or a bulk or partnership idea? Message us — a real person will reply.",
  whatsapp: CONTACT_INFO.whatsapp,
  facebook: CONTACT_INFO.facebook,
  factoryAddress: CONTACT_INFO.factoryAddress,
  factoryMapUrl: CONTACT_INFO.factoryMapUrl,
  phone: "", //  e.g. "+880 1XXX-XXXXXX"  (adds a tap-to-call row)
  email: "", //  e.g. "hello@purebreed.com.bd" (adds a mailto row)
  hours: "", //  e.g. "Sat–Thu, 9:00 am – 8:00 pm" (adds a business-hours row)
  address: "", // street address, if you want one shown
};

// Inquiry form dropdown. `label` is what the customer sees.
export const INQUIRY_TYPES = [
  { id: "general", label: "General" },
  { id: "bulk", label: "Bulk & Partnership" },
  { id: "feedback", label: "Feedback" },
];
