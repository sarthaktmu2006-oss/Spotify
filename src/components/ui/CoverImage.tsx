"use client";

import { Music2 } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

interface CoverImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}

/**
 * Artwork renderer with a graceful fallback: Jamendo occasionally returns
 * tracks without album art and uploaded covers are optional.
 */
export function CoverImage({ src, alt, className, sizes, priority = false }: CoverImageProps) {
  // Track the exact src that failed so a new cover automatically retries.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showFallback = !src || failedSrc === src;

  return (
    <div className={cn("relative overflow-hidden bg-surface", className)}>
      {showFallback ? (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-white/12 via-white/[0.06] to-transparent">
          <Music2 className="h-1/3 w-1/3 text-white/25" aria-hidden="true" />
        </div>
      ) : (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={src ?? ""}
          alt={alt}
          sizes={sizes}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          onError={() => setFailedSrc(src ?? null)}
          className="h-full w-full object-cover"
        />
      )}
    </div>
  );
}
