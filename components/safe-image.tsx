"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import { skipOptimization } from "@/lib/images";

// next/image with a safety net for Vercel's free Image Optimization limit
// (5,000 resized copies a month). Past the limit, Vercel refuses to make new
// copies (error 402) and the picture would show only its alt text. When that
// (or any other resize error) happens, this loads the original file straight
// from Supabase instead: a little bigger, but the picture always shows.
// Also skips resizing for SVG, GIF and data: images (see lib/images.ts).
export default function SafeImage({ alt, unoptimized, onError, ...props }: ImageProps) {
  const [fallback, setFallback] = useState(false);
  const src = typeof props.src === "string" ? props.src : undefined;
  const direct = !!unoptimized || fallback || skipOptimization(src);
  return (
    <Image
      {...props}
      alt={alt}
      // A new key makes the browser load the original file fresh
      key={direct ? "direct" : "optimized"}
      unoptimized={direct}
      onError={(event) => {
        if (!direct) setFallback(true);
        onError?.(event);
      }}
    />
  );
}
