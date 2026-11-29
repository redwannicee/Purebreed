/** @type {import('next').NextConfig} */
const nextConfig = {
  // The storefront is 100% client-side (product/order data comes from our own /api backend),
  // so it ships as plain static files that Cloudflare Pages serves for free.
  // The only server code lives in /functions (Cloudflare Pages Functions).
  output: "export",
  turbopack: {
    root: process.cwd(),
  },
  images: {
    // Static export has no image optimizer. Product images are remote URLs anyway.
    unoptimized: true,
  },
};

export default nextConfig;
