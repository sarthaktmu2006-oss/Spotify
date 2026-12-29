"use client";

import { ArrowLeft, Play } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { CatalogSetupNotice } from "@/components/music/CatalogSetupNotice";
import { TrackList } from "@/components/music/TrackList";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { TrackListSkeleton } from "@/components/ui/SkeletonLoader";
import { useApiTracks } from "@/hooks/useApiTracks";
import { useJamendoStatus } from "@/hooks/useJamendoStatus";
import { findGenre } from "@/lib/constants";
import { usePlayer } from "@/store/usePlayer";

export default function GenrePage() {
  const params = useParams<{ slug: string | string[] }>();
  const slug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug;
  const genre = findGenre(slug);
  const jamendoConfigured = useJamendoStatus();

  const { tracks, status, error, hasMore, loadMore, isLoadingMore, refresh, total } = useApiTracks(
    { mode: "genre", genre: slug ?? "" },
    { enabled: Boolean(genre) && jamendoConfigured !== false, limit: 24 },
  );
  const playQueue = usePlayer((state) => state.playQueue);

  if (!genre) {
    return (
      <div className="py-10">
        <EmptyState
          title="Unknown genre"
          description="That genre does not exist in Soundify."
          action={
            <Link href="/search">
              <Button>Browse genres</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-6">
      <header
        className={`rounded-xl bg-gradient-to-br ${genre.gradient} px-5 py-7 sm:px-8 sm:py-10`}
      >
        <Link
          href="/search"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/85 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> All genres
        </Link>
        <h1 className="mt-3 text-4xl font-black tracking-tight text-white sm:text-6xl">
          {genre.label}
        </h1>
        <p className="mt-2 text-sm text-white/85">
          {total ? `${total}+ tracks` : "Tracks"} curated with Jamendo&apos;s fuzzy tag search.
        </p>
      </header>

      {jamendoConfigured === false ? <CatalogSetupNotice /> : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          size="lg"
          onClick={() => playQueue(tracks)}
          disabled={tracks.length === 0 || jamendoConfigured === false}
          aria-label={`Play ${genre.label} tracks`}
        >
          <Play className="h-5 w-5 fill-current" strokeWidth={0} aria-hidden="true" />
          Play all
        </Button>
      </div>

      {jamendoConfigured === false ? null : status === "loading" ? (
        <TrackListSkeleton rows={10} />
      ) : status === "error" ? (
        <ErrorState
          title={`${genre.label} is unavailable`}
          message={error ?? "The catalog could not be loaded."}
          onRetry={refresh}
        />
      ) : tracks.length === 0 ? (
        <EmptyState
          title="No tracks in this genre yet"
          description="Jamendo returned no results for this tag. Try another genre."
        />
      ) : (
        <>
          <TrackList tracks={tracks} ariaLabel={`${genre.label} tracks`} />
          {hasMore ? (
            <div className="flex justify-center pt-2">
              <Button variant="outline" onClick={() => void loadMore()} disabled={isLoadingMore}>
                {isLoadingMore ? (
                  <>
                    <LoadingSpinner size="sm" /> Loading…
                  </>
                ) : (
                  "Load more tracks"
                )}
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
