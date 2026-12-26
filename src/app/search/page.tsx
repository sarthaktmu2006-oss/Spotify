"use client";

import { Search as SearchIcon, TriangleAlert, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { GenreCard } from "@/components/music/GenreCard";
import { TrackList } from "@/components/music/TrackList";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { TrackListSkeleton } from "@/components/ui/SkeletonLoader";
import { useApiTracks } from "@/hooks/useApiTracks";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { GENRES } from "@/lib/constants";
import { fetchCommunityTracks } from "@/lib/data";
import { dedupeTracks } from "@/lib/utils";
import type { LoadStatus } from "@/store/useLibrary";
import type { Track } from "@/types/music";

interface CommunityOutcome {
  term: string;
  tracks: Track[];
  error: string | null;
}

export default function SearchPage() {
  const [term, setTerm] = useState("");
  const debounced = useDebouncedValue(term.trim(), 350);
  const resultsRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const {
    tracks: jamendoTracks,
    status: jamendoStatus,
    error: jamendoError,
    refresh: refreshJamendo,
  } = useApiTracks(
    { mode: "search", q: debounced },
    { enabled: debounced.length > 0, limit: 24 },
  );

  const [communityOutcome, setCommunityOutcome] = useState<CommunityOutcome | null>(null);
  const [communityRetry, setCommunityRetry] = useState(0);

  useEffect(() => {
    const term = debounced;
    if (!term) return;
    let active = true;

    fetchCommunityTracks({ search: term, limit: 24 })
      .then((tracks) => {
        if (active) setCommunityOutcome({ term, tracks, error: null });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setCommunityOutcome({
          term,
          tracks: [],
          error:
            error instanceof Error ? error.message : "Community uploads could not be searched.",
        });
      });

    return () => {
      active = false;
    };
  }, [debounced, communityRetry]);

  const communityMatch = communityOutcome?.term === debounced ? communityOutcome : null;
  const communityError = communityMatch?.error ?? null;
  const communityStatus: LoadStatus = !debounced
    ? "idle"
    : communityMatch
      ? communityMatch.error
        ? "error"
        : "ready"
      : "loading";

  const results = useMemo(
    () =>
      dedupeTracks([
        ...jamendoTracks,
        ...(communityOutcome?.term === debounced ? communityOutcome.tracks : []),
      ]),
    [jamendoTracks, communityOutcome, debounced],
  );
  const isSearching = debounced.length > 0;
  const isLoading =
    isSearching && (jamendoStatus === "loading" || communityStatus === "loading" || jamendoStatus === "idle");
  const bothFailed =
    isSearching && jamendoStatus === "error" && communityStatus === "error";

  function handleResultsKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const rows = Array.from(
      resultsRef.current?.querySelectorAll<HTMLElement>("[data-track-row]") ?? [],
    );
    if (rows.length === 0) return;
    event.preventDefault();
    const currentIndex = rows.indexOf(document.activeElement as HTMLElement);
    if (currentIndex === -1) {
      rows[0].focus();
      return;
    }
    const nextIndex =
      event.key === "ArrowDown"
        ? Math.min(currentIndex + 1, rows.length - 1)
        : Math.max(currentIndex - 1, 0);
    rows[nextIndex].focus();
  }

  return (
    <div className="space-y-7 pb-6">
      <div className="space-y-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Search</h1>
        <div className="relative max-w-xl">
          <SearchIcon
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" && results.length > 0) {
                event.preventDefault();
                resultsRef.current
                  ?.querySelector<HTMLElement>("[data-track-row]")
                  ?.focus();
              }
            }}
            placeholder="What do you want to listen to?"
            aria-label="Search songs and artists"
            autoComplete="off"
            className="h-11 w-full rounded-full border border-white/10 bg-surface pl-10 pr-10 text-sm text-white transition placeholder:text-muted focus:border-white/30 focus:outline-none focus:ring-2 focus:ring-accent/60 [&::-webkit-search-cancel-button]:hidden"
          />
          {term ? (
            <button
              type="button"
              onClick={() => {
                setTerm("");
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-secondary transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <p className="text-xs text-muted">
          Titles and artists from the Jamendo catalog plus every community upload. Use ↑ and ↓ to
          move through results.
        </p>
      </div>

      {!isSearching ? (
        <section aria-labelledby="browse-heading" className="space-y-3">
          <h2 id="browse-heading" className="text-xl font-bold text-white">
            Browse all
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {GENRES.map((genre) => (
              <GenreCard key={genre.slug} genre={genre} />
            ))}
          </div>
        </section>
      ) : (
        <section aria-labelledby="results-heading" className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="results-heading"
              className="min-w-0 truncate text-lg font-bold text-white sm:text-xl"
            >
              Results for “{debounced}”
            </h2>
            {isLoading ? <LoadingSpinner size="sm" label="Searching" /> : null}
          </div>

          {jamendoStatus === "error" && communityStatus !== "error" ? (
            <div className="flex items-start gap-2 rounded-lg border border-amber-400/25 bg-amber-400/10 px-3 py-2 text-xs text-amber-100">
              <TriangleAlert className="mt-0.5 h-4 w-4 flex-none" aria-hidden="true" />
              <p>
                The Jamendo catalog could not be searched right now. Showing community uploads only.
              </p>
            </div>
          ) : null}

          {bothFailed ? (
            <ErrorState
              title="Search is unavailable"
              message={jamendoError ?? communityError ?? "Please try again in a moment."}
              onRetry={() => {
                refreshJamendo();
                setCommunityRetry((count) => count + 1);
              }}
            />
          ) : isLoading ? (
            <TrackListSkeleton rows={6} />
          ) : results.length === 0 ? (
            <EmptyState
              icon={SearchIcon}
              title="No results found"
              description={`We could not find anything for “${debounced}”. Try a different spelling or browse by genre.`}
            />
          ) : (
            <div
              ref={resultsRef}
              onKeyDown={handleResultsKeyDown}
              className="animate-fade-in"
            >
              <p className="mb-2 text-xs uppercase tracking-wider text-muted">
                {results.length} song{results.length === 1 ? "" : "s"}
              </p>
              <TrackList tracks={results} ariaLabel={`Search results for ${debounced}`} />
            </div>
          )}

          {isSearching && communityStatus === "error" && jamendoStatus !== "error" ? (
            <p className="text-xs text-muted">Community uploads could not be searched.</p>
          ) : null}
        </section>
      )}
    </div>
  );
}
