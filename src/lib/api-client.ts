"use client";

import type { ApiErrorPayload, TracksApiResponse } from "@/types/music";

export class TracksApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "TracksApiError";
    this.code = code;
    this.status = status;
  }
}

export interface TracksQuery {
  mode: "shelf" | "search" | "genre";
  shelf?: string;
  q?: string;
  genre?: string;
  offset?: number;
  limit?: number;
}

export async function fetchTracksPage(
  query: TracksQuery,
  signal?: AbortSignal,
): Promise<TracksApiResponse> {
  const params = new URLSearchParams({ mode: query.mode });
  if (query.shelf) params.set("shelf", query.shelf);
  if (query.q) params.set("q", query.q);
  if (query.genre) params.set("genre", query.genre);
  if (typeof query.offset === "number") params.set("offset", String(query.offset));
  if (typeof query.limit === "number") params.set("limit", String(query.limit));

  const response = await fetch(`/api/tracks?${params.toString()}`, {
    signal,
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    let payload: ApiErrorPayload | null = null;
    try {
      payload = (await response.json()) as ApiErrorPayload;
    } catch {
      payload = null;
    }
    throw new TracksApiError(
      payload?.error?.code ?? "UPSTREAM_ERROR",
      payload?.error?.message ?? `The catalog request failed (HTTP ${response.status}).`,
      response.status,
    );
  }

  return (await response.json()) as TracksApiResponse;
}
