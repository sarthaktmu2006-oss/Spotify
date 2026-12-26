import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { findGenre, HOME_SHELVES } from "@/lib/constants";
import {
  fetchJamendoTracks,
  JAMENDO_PROVIDER_URL,
  JamendoError,
  searchJamendoTracks,
} from "@/lib/jamendo";
import type { ApiErrorPayload, TracksApiResponse } from "@/types/music";

const querySchema = z.object({
  mode: z.enum(["shelf", "search", "genre"]).default("shelf"),
  shelf: z.string().trim().max(60).optional(),
  q: z.string().trim().max(120).optional(),
  genre: z.string().trim().max(60).optional(),
  offset: z.coerce.number().int().min(0).max(5000).default(0),
  limit: z.coerce.number().int().min(1).max(40).default(20),
});

function fail(code: string, message: string, status: number) {
  return NextResponse.json<ApiErrorPayload>({ error: { code, message, status } }, { status });
}

function ok(payload: TracksApiResponse, cacheSeconds: number) {
  return NextResponse.json(payload, {
    status: 200,
    headers: {
      "Cache-Control": cacheSeconds
        ? `public, s-maxage=${cacheSeconds}, stale-while-revalidate=${cacheSeconds * 2}`
        : "no-store",
    },
  });
}

export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams.entries()),
  );

  if (!parsed.success) {
    return fail("INVALID_QUERY", parsed.error.issues[0]?.message ?? "Invalid query", 400);
  }

  const { mode, shelf, q, genre, offset, limit } = parsed.data;
  const attribution = { provider: "Jamendo" as const, url: JAMENDO_PROVIDER_URL };

  try {
    if (mode === "search") {
      if (!q) {
        return NextResponse.json<TracksApiResponse>({
          tracks: [],
          offset,
          limit,
          hasMore: false,
          total: 0,
          query: "",
          attribution,
        });
      }
      const page = await searchJamendoTracks(q, { limit, offset });
      return ok(
        { tracks: page.tracks, offset, limit, hasMore: page.hasMore, total: page.total, query: q, attribution },
        0,
      );
    }

    if (mode === "genre") {
      const definition = findGenre(genre);
      if (!definition) {
        return fail("UNKNOWN_GENRE", `Unknown genre "${genre ?? ""}".`, 400);
      }
      const page = await fetchJamendoTracks({
        fuzzytags: definition.tag,
        limit,
        offset,
      });
      return ok(
        {
          tracks: page.tracks,
          offset,
          limit,
          hasMore: page.hasMore,
          total: page.total,
          query: definition.tag,
          attribution,
        },
        300,
      );
    }

    const shelfDefinition = HOME_SHELVES.find((item) => item.id === shelf);
    if (!shelfDefinition) {
      return fail("UNKNOWN_SHELF", `Unknown shelf "${shelf ?? ""}".`, 400);
    }
    if (shelfDefinition.source === "community") {
      return fail(
        "WRONG_SOURCE",
        "Community uploads are stored in Supabase and served from the client.",
        400,
      );
    }

    const page = await fetchJamendoTracks({
      fuzzytags: shelfDefinition.fuzzytags,
      order: shelfDefinition.order,
      limit,
      offset,
    });

    return ok(
      {
        tracks: page.tracks,
        offset,
        limit,
        hasMore: page.hasMore,
        total: page.total,
        query: shelfDefinition.id,
        attribution,
      },
      300,
    );
  } catch (error) {
    if (error instanceof JamendoError) {
      return fail(error.code, error.message, error.status);
    }
    console.error("[api/tracks] unexpected error", error);
    return fail(
      "UPSTREAM_ERROR",
      "The music catalog could not be loaded. Please try again.",
      502,
    );
  }
}
