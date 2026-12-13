"use client";

import { useState, type ImgHTMLAttributes } from "react";

interface PhotoProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "width"> {
  src: string;
  alt: string;
  /** Rendered width in CSS pixels; Unsplash resizes to twice this. */
  width?: number;
}

function sized(src: string, width: number): string {
  return src.startsWith("https://images.unsplash.com/")
    ? src.replace(/([?&]w=)\d+/, `$1${width * 2}`)
    : src;
}

/**
 * A photo that fades in once loaded and never shows as broken. It's a plain <img> because hosts can
 * paste links to any site, and next/image would then have to proxy any URL.
 */
export function Photo({ src, alt, width = 400, className = "", ...props }: PhotoProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const fallback = `https://picsum.photos/seed/${encodeURIComponent(src.slice(-24))}/800/600`;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={failedSrc === src ? fallback : sized(src, width)}
      alt={alt}
      // A cached photo can finish before React attaches onLoad, so check here too.
      ref={(img) => { if (img?.complete) setLoaded(true); }}
      onLoad={() => setLoaded(true)}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setFailedSrc(src)}
      className={`object-cover ${loaded ? "animate-fade" : "opacity-0"} ${className}`}
      {...props}
    />
  );
}
