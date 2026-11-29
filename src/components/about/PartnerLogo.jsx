"use client";

import { useEffect, useRef, useState } from "react";
import { Building2 } from "lucide-react";

// Partner logo: muted grey until hovered (the parent card needs the `group` class), full colour on hover.
// A missing or broken logo quietly falls back to a neutral icon instead of a broken-image mark.
export default function PartnerLogo({ src, alt }) {
  const [failed, setFailed] = useState(!src);
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (el && el.complete && el.naturalWidth === 0) setFailed(true);
  }, []);

  if (failed) return <Building2 className="text-ink/20" size={28} aria-label={alt} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className="absolute inset-0 h-full w-full object-contain p-3 opacity-60 grayscale transition duration-300 group-hover:opacity-100 group-hover:grayscale-0"
    />
  );
}
