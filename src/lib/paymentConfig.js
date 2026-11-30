// Rocket merchant details shown at checkout. Edit here if the merchant account or QR ever changes.
// To replace the QR: put the new image at public/images/payments/rocket-merchant-qr.png (same name).
export const ROCKET = {
  label: "Rocket (QR)",
  qrImage: "/images/payments/rocket-merchant-qr.png", // cropped from the Dutch-Bangla Bank merchant poster
  logo: "/images/payments/rocket-logo.png",
  merchantName: "MD. REDWAN RASHID NICE",
  city: "Dinajpur",
  merchantId: "999015702526679",
  accountNumber: "015702526679", // Rocket account number (11-digit mobile + 1 check digit)
};

// Logos shown in the "pay from any app" line under the Rocket option (cropped from the merchant poster).
// Add / remove / reorder freely; `w` and `h` are the image's pixel size.
export const ACCEPTED_LOGOS = [
  { name: "NexusPay", src: "/images/payments/nexuspay.png", w: 148, h: 154 },
  { name: "Bangla QR", src: "/images/payments/bangla-qr.png", w: 107, h: 127 },
  { name: "Rocket", src: "/images/payments/rocket-logo.png", w: 157, h: 133 },
  { name: "NPSB", src: "/images/payments/npsb.png", w: 167, h: 86 },
  { name: "VISA", src: "/images/payments/visa.png", w: 205, h: 73 },
  { name: "Mastercard", src: "/images/payments/mastercard.png", w: 134, h: 87 },
];
