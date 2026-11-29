"use client";

import { useEffect, useRef, useState } from "react";
import { Leaf } from "lucide-react";

// A fixed-ratio picture slot. The box reserves its space up front (no layout jump), shows the
// image when the file exists, and falls back to a soft branded placeholder (with the alt text as
// caption) when it doesn't - so the page looks finished before the final illustrations arrive.
export default function ArtImage({ src, alt, ratio = "aspect-[4/3]", fit = "object-cover", rounded = "rounded-xl2", priority = false, className = "" }) {
  const [failed, setFailed] = useState(!src);
  const ref = useRef(null);

  // An <img> that already failed before React attached onError would otherwise stay broken.
  useEffect(() => {
    const el = ref.current;
    if (el && el.complete && el.naturalWidth === 0) setFailed(true);
  }, []);

  return (
    <div className={`relative w-full overflow-hidden border border-forest/10 bg-sage-100 shadow-card ${ratio} ${rounded} ${className}`}>
      {failed ? (
        <div role="img" aria-label={alt} className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-sage-100 via-mint-soft/60 to-turmeric-soft/70 p-6 text-center">
          <span aria-hidden className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-mint/20 blur-2xl" />
          <span aria-hidden className="absolute -bottom-12 -right-8 h-44 w-44 rounded-full bg-turmeric/20 blur-2xl" />
          <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-white/80 text-leaf shadow-card">
            <Leaf size={26} />
          </span>
          <span className="relative max-w-[16rem] text-xs font-semibold leading-relaxed text-forest/60">{alt}</span>
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={ref}
          src={src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          onError={() => setFailed(true)}
          className={`absolute inset-0 h-full w-full ${fit}`}
        />
      )}
    </div>
  );
}
