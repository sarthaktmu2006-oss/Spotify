"use client";

import { useCallback, useEffect, useState } from "react";

import { fetchTracksPage, TracksApiError, type TracksQuery } from "@/lib/api-client";
import type { LoadStatus } from "@/store/useLibrary";
import { dedupeTracks } from "@/lib/utils";
import type { Track } from "@/types/music";

interface FetchOutcome {
  key: string;
  status: "ready" | "error";
  tracks: Track[];
  error: string | null;
  errorCode: string | null;
  hasMore: boolean;
  total: number | null;
}

interface UseApiTracksResult {
  tracks: Track[];
  status: LoadStatus;
  error: string | null;
  errorCode: string | null;
  hasMore: boolean;
  total: number | null;
  isLoadingMore: boolean;
  loadMore: () => Promise<void>;
  refresh: () => void;
}

interface Options {
  enabled?: boolean;
  limit?: number;
}

const IDLE_TOTAL = null;

/**
 * Fetches a page of the Jamendo-backed /api/tracks route.
 *
 * Loading state is *derived* from the request key instead of being written in
 * the effect body, so no cascading renders happen when the query changes.
 */
export function useApiTracks(query: TracksQuery, options: Options = {}): UseApiTracksResult {
  const { enabled = true, limit = 20 } = options;
  const [reloadToken, setReloadToken] = useState(0);
  const [outcome, setOutcome] = useState<FetchOutcome | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const isEmptySearch = query.mode === "search" && !query.q?.trim();
  const active = enabled && !isEmptySearch;

  const baseKey = JSON.stringify({
    mode: query.mode,
    shelf: query.shelf ?? null,
    q: query.q ?? null,
    genre: query.genre ?? null,
    limit,
  });
  const requestKey = active ? `${baseKey}|${reloadToken}` : null;

  useEffect(() => {
    if (!requestKey) return;

    const controller = new AbortController();
    const key = requestKey;

    fetchTracksPage({ ...query, limit, offset: 0 }, controller.signal)
      .then((page) => {
        if (controller.signal.aborted) return;
        setOutcome({
          key,
          status: "ready",
          tracks: page.tracks,
          error: null,
          errorCode: null,
          hasMore: page.hasMore,
          total: page.total,
        });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setOutcome({
          key,
          status: "error",
          tracks: [],
          error: error instanceof Error ? error.message : "The catalog could not be loaded.",
          errorCode: error instanceof TracksApiError ? error.code : null,
          hasMore: false,
          total: null,
        });
      });

    return () => controller.abort();
    // The query object is captured via requestKey; re-running on identity would
    // refetch on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);

  const current = outcome && outcome.key === requestKey ? outcome : null;

  const status: LoadStatus = !active ? "idle" : current ? current.status : "loading";
  const tracks = current?.tracks ?? [];
  const error = current?.error ?? null;
  const errorCode = current?.errorCode ?? null;
  const hasMore = current?.hasMore ?? false;
  const total = current?.total ?? IDLE_TOTAL;

  const loadMore = useCallback(async () => {
    if (!requestKey || !current || !current.hasMore || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const page = await fetchTracksPage({
        ...query,
        limit,
        offset: current.tracks.length,
      });
      setOutcome((previous) =>
        previous && previous.key === requestKey
          ? {
              ...previous,
              tracks: dedupeTracks([...previous.tracks, ...page.tracks]),
              hasMore: page.hasMore,
              total: page.total,
            }
          : previous,
      );
    } catch {
      // Surfaced through the retry control of the surrounding view.
    } finally {
      setIsLoadingMore(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey, current, isLoadingMore, limit]);

  const refresh = useCallback(() => {
    setReloadToken((token) => token + 1);
  }, []);

  return { tracks, status, error, errorCode, hasMore, total, isLoadingMore, loadMore, refresh };
}
