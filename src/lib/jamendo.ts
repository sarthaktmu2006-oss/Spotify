import type { JamendoApiResponse, JamendoApiTrack, Track } from "@/types/music";

import { dedupeTracks } from "./utils";

/**
 * Jamendo endpoints. `JAMENDO_API_BASE_URL` exists so the integration can be
 * exercised against a proxy or a local stub in CI/staging; production always
 * talks to api.jamendo.com.
 */
export function getJamendoBaseUrl(): string {
  const override = process.env.JAMENDO_API_BASE_URL?.trim();
  return override || "https://api.jamendo.com/v3.0/tracks/";
}

export const JAMENDO_BASE_URL = "https://api.jamendo.com/v3.0/tracks/";
export const JAMENDO_PROVIDER_URL = "https://www.jamendo.com";

/** Jamendo's documented maximum page size for /tracks is 200. */
export const JAMENDO_MAX_LIMIT = 200;

export type JamendoErrorCode =
  | "MISSING_CLIENT_ID"
  | "INVALID_RESPONSE"
  | "RATE_LIMITED"
  | "UPSTREAM_ERROR"
  | "NETWORK_ERROR"
  | "INVALID_QUERY";

export class JamendoError extends Error {
  readonly code: JamendoErrorCode;
  readonly status: number;

  constructor(code: JamendoErrorCode, message: string, status = 502) {
    super(message);
    this.name = "JamendoError";
    this.code = code;
    this.status = status;
  }
}

export interface JamendoQuery {
  limit?: number;
  offset?: number;
  order?: string;
  fuzzytags?: string;
  namesearch?: string;
  artistName?: string;
  /** Seconds for the Next.js data cache. 0 disables caching. */
  revalidate?: number;
}

export interface JamendoPage {
  tracks: Track[];
  total: number | null;
  hasMore: boolean;
}

export function getJamendoClientId(): string | null {
  const id =
    process.env.JAMENDO_CLIENT_ID?.trim() ||
    process.env.NEXT_PUBLIC_JAMENDO_CLIENT_ID?.trim() ||
    "";
  return id || null;
}

export function isJamendoConfigured(): boolean {
  return getJamendoClientId() !== null;
}

function clampLimit(limit: number | undefined): number {
  if (!limit || !Number.isFinite(limit)) return 20;
  return Math.min(Math.max(Math.trunc(limit), 1), JAMENDO_MAX_LIMIT);
}

function normalizeTrack(raw: JamendoApiTrack): Track | null {
  const audioUrl = typeof raw.audio === "string" ? raw.audio.trim() : "";
  // Never surface a track that cannot be played.
  if (!audioUrl || !/^https?:\/\//i.test(audioUrl)) return null;

  const title = (raw.name ?? "").trim();
  const author = (raw.artist_name ?? "").trim();
  if (!title) return null;

  const imageUrl =
    (typeof raw.image === "string" && raw.image.trim()) ||
    (typeof raw.album_image === "string" && raw.album_image.trim()) ||
    "";

  return {
    id: `jamendo:${raw.id}`,
    title,
    author: author || "Unknown artist",
    imageUrl,
    audioUrl,
    duration: Number.isFinite(Number(raw.duration)) ? Number(raw.duration) : 0,
    source: "jamendo",
    shareUrl: raw.shareurl || undefined,
    licenseUrl: raw.license_ccurl || undefined,
  };
}

interface RequestOptions {
  extraParams?: Record<string, string>;
  revalidate: number;
}

async function requestJamendo(
  query: JamendoQuery,
  { extraParams = {}, revalidate }: RequestOptions,
): Promise<JamendoPage> {
  const clientId = getJamendoClientId();
  if (!clientId) {
    throw new JamendoError(
      "MISSING_CLIENT_ID",
      "The Jamendo client id is not configured. Add NEXT_PUBLIC_JAMENDO_CLIENT_ID (or JAMENDO_CLIENT_ID) to your environment and restart the server.",
      503,
    );
  }

  const limit = clampLimit(query.limit);
  const offset = Number.isFinite(query.offset) ? Math.max(0, Math.trunc(query.offset ?? 0)) : 0;

  const params = new URLSearchParams({
    client_id: clientId,
    format: "json",
    limit: String(limit),
    offset: String(offset),
    include: "musicinfo licenses",
    audioformat: "mp32",
    imagesize: "400",
    type: "single+albumtrack",
    fullcount: "true",
    ...extraParams,
  });
  if (query.order) params.set("order", query.order);
  if (query.fuzzytags) params.set("fuzzytags", query.fuzzytags);
  if (query.namesearch) params.set("namesearch", query.namesearch);
  if (query.artistName) params.set("artist_name", query.artistName);

  let response: Response;
  try {
    response = await fetch(`${getJamendoBaseUrl()}?${params.toString()}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(15_000),
      next: revalidate > 0 ? { revalidate } : undefined,
      cache: revalidate > 0 ? undefined : "no-store",
    });
  } catch {
    throw new JamendoError(
      "NETWORK_ERROR",
      "Could not reach the Jamendo catalog. Check the server's network access and try again.",
      502,
    );
  }

  if (response.status === 429) {
    throw new JamendoError(
      "RATE_LIMITED",
      "Jamendo is rate limiting this app right now. Please retry in a moment.",
      429,
    );
  }
  if (!response.ok) {
    throw new JamendoError(
      "UPSTREAM_ERROR",
      `Jamendo responded with HTTP ${response.status}.`,
      502,
    );
  }

  let payload: JamendoApiResponse;
  try {
    payload = (await response.json()) as JamendoApiResponse;
  } catch {
    throw new JamendoError("INVALID_RESPONSE", "Jamendo returned an unreadable response.", 502);
  }

  const status = payload?.headers?.status;
  if (status && status !== "success") {
    const message =
      payload.headers.error_message ??
      "Jamendo rejected the request. Verify the client id and query parameters.";
    const code: JamendoErrorCode =
      /client.?id/i.test(message) ? "MISSING_CLIENT_ID" : "UPSTREAM_ERROR";
    throw new JamendoError(code, message, 502);
  }

  const results = Array.isArray(payload?.results) ? payload.results : [];
  const tracks = dedupeTracks(
    results
      .map(normalizeTrack)
      .filter((track): track is Track => track !== null),
  );

  const total =
    typeof payload?.headers?.results_fullcount === "number"
      ? payload.headers.results_fullcount
      : null;

  return {
    tracks,
    total,
    // Compare against the playable tracks we return, not the raw row count:
    // rows without audio were dropped and must not fake a next page.
    hasMore: total !== null ? offset + tracks.length < total : tracks.length === limit,
  };
}

function cacheSeconds(query: JamendoQuery): number {
  // Searches are user driven, everything else feeds cached shelves.
  if (query.namesearch || query.artistName) return 0;
  return Math.max(0, Math.trunc(query.revalidate ?? 300));
}

/** Fetches one page of Jamendo tracks. */
export async function fetchJamendoTracks(query: JamendoQuery = {}): Promise<JamendoPage> {
  return requestJamendo(query, { revalidate: cacheSeconds(query) });
}

/**
 * Live search. Jamendo exposes `namesearch` (track title) and `artist_name`
 * (artist) as separate documented filters, so both are queried in parallel and
 * merged: title matches first, then artist matches.
 */
export async function searchJamendoTracks(
  term: string,
  options: { limit?: number; offset?: number } = {},
): Promise<JamendoPage> {
  const query = term.trim();
  if (!query) {
    return { tracks: [], total: null, hasMore: false };
  }

  const base: JamendoQuery = {
    limit: options.limit ?? 20,
    offset: options.offset ?? 0,
    order: "relevance",
  };

  const [byName, byArtist] = await Promise.allSettled([
    requestJamendo({ ...base, namesearch: query }, { revalidate: 0 }),
    requestJamendo({ ...base, artistName: query }, { revalidate: 0 }),
  ]);

  if (byName.status === "rejected" && byArtist.status === "rejected") {
    throw byName.reason;
  }

  const primary = byName.status === "fulfilled" ? byName.value : null;
  const secondary = byArtist.status === "fulfilled" ? byArtist.value : null;

  const tracks = dedupeTracks([...(primary?.tracks ?? []), ...(secondary?.tracks ?? [])]);
  const hasMore = tracks.length > 0 && (primary?.hasMore ?? false);

  return {
    tracks,
    total: primary?.total ?? secondary?.total ?? null,
    hasMore,
  };
}

/** Genre browse page (paginated). */
export async function fetchJamendoGenre(
  tag: string,
  options: { limit?: number; offset?: number } = {},
): Promise<JamendoPage> {
  return fetchJamendoTracks({
    fuzzytags: tag,
    limit: options.limit ?? 24,
    offset: options.offset ?? 0,
  });
}
