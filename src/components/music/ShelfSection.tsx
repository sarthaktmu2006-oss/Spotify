"use client";

import { ArrowRight, Music2, Play } from "lucide-react";
import Link from "next/link";

import { SongCard } from "@/components/music/SongCard";
import { ErrorState } from "@/components/ui/ErrorState";
import { ShelfSkeleton } from "@/components/ui/SkeletonLoader";
import type { LoadStatus } from "@/store/useLibrary";
import { cn } from "@/lib/utils";
import type { Track } from "@/types/music";

interface ShelfSectionProps {
  title: string;
  subtitle?: string;
  tracks: Track[];
  status: LoadStatus;
  error?: string | null;
  onRetry?: () => void;
  onPlayAll?: () => void;
  seeAllHref?: string;
  emptyMessage?: string;
  className?: string;
}

export function ShelfSection({
  title,
  subtitle,
  tracks,
  status,
  error,
  onRetry,
  onPlayAll,
  seeAllHref,
  emptyMessage = "Nothing here yet.",
  className,
}: ShelfSectionProps) {
  const showSkeleton = status === "loading" || status === "idle";
  const headingId = `shelf-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <section className={cn("space-y-3", className)} aria-labelledby={headingId}>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id={headingId} className="truncate text-xl font-bold tracking-tight text-white sm:text-2xl">
            {title}
          </h2>
          {subtitle ? <p className="mt-0.5 truncate text-sm text-secondary">{subtitle}</p> : null}
        </div>
        <div className="flex flex-none items-center gap-2">
          {onPlayAll && tracks.length > 0 ? (
            <button
              type="button"
              onClick={onPlayAll}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-accent hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Play all
            </button>
          ) : null}
          {seeAllHref ? (
            <Link
              href={seeAllHref}
              className="inline-flex items-center gap-1 text-xs font-semibold text-secondary transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Show all
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </div>

      {showSkeleton ? (
        <ShelfSkeleton count={5} />
      ) : status === "error" ? (
        <ErrorState
          title={`${title} is unavailable`}
          message={error ?? "The catalog could not be loaded."}
          onRetry={onRetry}
        />
      ) : tracks.length === 0 ? (
        <div className="flex items-center gap-3 rounded-xl border border-dashed border-white/10 bg-elevated/40 px-5 py-6 text-sm text-secondary">
          <Music2 className="h-5 w-5 flex-none text-muted" aria-hidden="true" />
          {emptyMessage}
        </div>
      ) : (
        <div className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2">
          {tracks.map((track) => (
            <div key={track.id} className="snap-start">
              <SongCard track={track} context={tracks} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
