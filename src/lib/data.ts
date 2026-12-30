"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  CatalogueSong,
  CustomSongRow,
  LikedSongRow,
  Playlist,
  PlaylistTrack,
  SongPayload,
  Track,
  TrackLikeCountRow,
} from "@/types/music";

export class DataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DataError";
  }
}

function requireClient() {
  const client = getSupabaseBrowserClient();
  if (!client) {
    throw new DataError(
      "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
    );
  }
  return client;
}

function errorMessage(error: { message?: string } | null, fallback: string): string {
  const message = error?.message?.trim();
  return message ? message : fallback;
}

/** Columns selected for every custom_songs read. */
const SONG_COLUMNS =
  "id, user_id, title, author, audio_url, image_url, duration, album, genre, release_year, description, created_at, updated_at";

/** Strips characters that would break PostgREST filter syntax. */
export function sanitizeFilterTerm(term: string): string {
  return term.replace(/[%,()*<!]/g, " ").replace(/\s+/g, " ").trim();
}

/* -------------------------------------------------------------------------- */
/*                                 Mappers                                    */
/* -------------------------------------------------------------------------- */

export function trackFromLikedRow(row: LikedSongRow): Track {
  return {
    id: row.track_id,
    title: row.title,
    author: row.author ?? "Unknown artist",
    imageUrl: row.image_url ?? "",
    audioUrl: row.audio_url,
    duration: row.duration ?? 0,
    source: row.track_id.startsWith("custom:") ? "custom" : "jamendo",
  };
}

export function trackFromCustomRow(row: CustomSongRow): Track {
  return {
    id: `custom:${row.id}`,
    title: row.title,
    author: row.author ?? "Unknown artist",
    imageUrl: row.image_url ?? "",
    audioUrl: row.audio_url,
    duration: row.duration ?? 0,
    source: "custom",
    album: row.album,
    genre: row.genre,
    releaseYear: row.release_year,
    description: row.description,
  };
}

/** Adds the database-only aggregates the catalogue views rely on. */
export function catalogueSongFromRow(row: CustomSongRow, likeCount = 0): CatalogueSong {
  return {
    ...trackFromCustomRow(row),
    dbId: row.id,
    userId: row.user_id,
    album: row.album,
    genre: row.genre,
    releaseYear: row.release_year,
    description: row.description,
    likeCount,
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? row.created_at,
  };
}

function trackFromPlaylistRow(row: PlaylistTrackRow): PlaylistTrack {
  return {
    id: row.track_id,
    title: row.title,
    author: row.author ?? "Unknown artist",
    imageUrl: row.image_url ?? "",
    audioUrl: row.audio_url,
    duration: row.duration ?? 0,
    source: row.source === "custom" ? "custom" : "jamendo",
    playlistId: row.playlist_id,
    position: row.position,
    addedAt: row.created_at,
  };
}

interface PlaylistTrackRow {
  playlist_id: string;
  track_id: string;
  title: string;
  author: string | null;
  image_url: string | null;
  audio_url: string;
  duration: number;
  source: string;
  position: number;
  created_at: string;
}

export interface PlaylistRow {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  is_public: boolean;
  created_at: string;
}

function playlistFromRow(row: PlaylistRow, trackCount?: number): Playlist {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    description: row.description,
    imageUrl: row.image_url,
    isPublic: row.is_public,
    createdAt: row.created_at,
    trackCount,
  };
}

/* -------------------------------------------------------------------------- */
/*                                Community                                   */
/* -------------------------------------------------------------------------- */

export async function fetchCommunityTracks(options: {
  search?: string;
  limit?: number;
} = {}): Promise<Track[]> {
  const supabase = requireClient();
  const limit = Math.min(Math.max(options.limit ?? 24, 1), 100);
  const term = options.search ? sanitizeFilterTerm(options.search) : "";

  let query = supabase
    .from("custom_songs")
    .select(SONG_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (term) {
    query = query.or(`title.ilike.%${term}%,author.ilike.%${term}%`);
  }

  const { data, error } = await query.returns<CustomSongRow[]>();
  if (error) throw new DataError(errorMessage(error, "Community uploads could not be loaded."));

  return (data ?? []).map(trackFromCustomRow);
}

/* -------------------------------------------------------------------------- */
/*                                Liked songs                                 */
/* -------------------------------------------------------------------------- */

export async function fetchLikedTracks(): Promise<Track[]> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("liked_songs")
    .select("user_id, track_id, title, author, image_url, audio_url, duration, created_at")
    .order("created_at", { ascending: false })
    .returns<LikedSongRow[]>();

  if (error) throw new DataError(errorMessage(error, "Your liked songs could not be loaded."));
  return (data ?? []).map(trackFromLikedRow);
}

export async function likeTrack(userId: string, track: Track): Promise<void> {
  const supabase = requireClient();
  // `ignoreDuplicates` issues ON CONFLICT DO NOTHING: liking an already liked
  // song is a no-op instead of requiring an UPDATE policy on this table.
  const { error } = await supabase.from("liked_songs").upsert(
    {
      user_id: userId,
      track_id: track.id,
      title: track.title,
      author: track.author,
      image_url: track.imageUrl || null,
      audio_url: track.audioUrl,
      duration: Math.round(track.duration ?? 0),
    },
    { onConflict: "user_id,track_id", ignoreDuplicates: true },
  );
  if (error) throw new DataError(errorMessage(error, "This song could not be liked."));
}

export async function unlikeTrack(userId: string, trackId: string): Promise<void> {
  const supabase = requireClient();
  const { error } = await supabase
    .from("liked_songs")
    .delete()
    .eq("user_id", userId)
    .eq("track_id", trackId);
  if (error) throw new DataError(errorMessage(error, "This song could not be unliked."));
}

/* -------------------------------------------------------------------------- */
/*                                 Playlists                                  */
/* -------------------------------------------------------------------------- */

export async function fetchPlaylists(userId: string): Promise<Playlist[]> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("playlists")
    .select("id, user_id, name, description, image_url, is_public, created_at, playlist_tracks(count)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw new DataError(errorMessage(error, "Your playlists could not be loaded."));

  type Row = PlaylistRow & { playlist_tracks?: { count: number }[] };
  return ((data ?? []) as unknown as Row[]).map((row) =>
    playlistFromRow(row, row.playlist_tracks?.[0]?.count ?? 0),
  );
}

export async function fetchPlaylistById(playlistId: string): Promise<Playlist> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("playlists")
    .select("id, user_id, name, description, image_url, is_public, created_at")
    .eq("id", playlistId)
    .maybeSingle<PlaylistRow>();

  if (error) throw new DataError(errorMessage(error, "This playlist could not be loaded."));
  if (!data) {
    throw new DataError("This playlist does not exist or is private.");
  }
  return playlistFromRow(data);
}

export async function fetchPlaylistTracks(playlistId: string): Promise<PlaylistTrack[]> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("playlist_tracks")
    .select("playlist_id, track_id, title, author, image_url, audio_url, duration, source, position, created_at")
    .eq("playlist_id", playlistId)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true })
    .returns<PlaylistTrackRow[]>();

  if (error) throw new DataError(errorMessage(error, "The tracks of this playlist could not be loaded."));
  return (data ?? []).map(trackFromPlaylistRow);
}

export async function createPlaylist(input: {
  userId: string;
  name: string;
  description?: string | null;
  isPublic?: boolean;
}): Promise<Playlist> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("playlists")
    .insert({
      user_id: input.userId,
      name: input.name.trim(),
      description: input.description?.trim() || null,
      is_public: Boolean(input.isPublic),
    })
    .select("id, user_id, name, description, image_url, is_public, created_at")
    .single<PlaylistRow>();

  if (error || !data) {
    throw new DataError(errorMessage(error, "The playlist could not be created."));
  }
  return playlistFromRow(data, 0);
}

export async function updatePlaylist(
  playlistId: string,
  patch: { name?: string; description?: string | null; isPublic?: boolean },
): Promise<Playlist> {
  const supabase = requireClient();
  const payload: Record<string, unknown> = {};
  if (patch.name !== undefined) payload.name = patch.name.trim();
  if (patch.description !== undefined) payload.description = patch.description?.trim() || null;
  if (patch.isPublic !== undefined) payload.is_public = patch.isPublic;

  const { data, error } = await supabase
    .from("playlists")
    .update(payload)
    .eq("id", playlistId)
    .select("id, user_id, name, description, image_url, is_public, created_at")
    .single<PlaylistRow>();

  if (error || !data) {
    throw new DataError(errorMessage(error, "The playlist could not be updated."));
  }
  return playlistFromRow(data);
}

export async function deletePlaylist(playlistId: string): Promise<void> {
  const supabase = requireClient();
  const { error } = await supabase.from("playlists").delete().eq("id", playlistId);
  if (error) throw new DataError(errorMessage(error, "The playlist could not be deleted."));
}

export async function addTrackToPlaylist(playlistId: string, track: Track): Promise<void> {
  const supabase = requireClient();

  const { data: lastTrack, error: positionError } = await supabase
    .from("playlist_tracks")
    .select("position")
    .eq("playlist_id", playlistId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle<{ position: number }>();

  if (positionError) {
    throw new DataError(errorMessage(positionError, "The song could not be added."));
  }

  const { error } = await supabase.from("playlist_tracks").insert({
    playlist_id: playlistId,
    track_id: track.id,
    title: track.title,
    author: track.author,
    image_url: track.imageUrl || null,
    audio_url: track.audioUrl,
    duration: Math.round(track.duration ?? 0),
    source: track.source,
    position: (lastTrack?.position ?? -1) + 1,
  });

  if (error) {
    if (error.code === "23505") {
      throw new DataError("That song is already in this playlist.");
    }
    throw new DataError(errorMessage(error, "The song could not be added to the playlist."));
  }
}

export async function removeTrackFromPlaylist(
  playlistId: string,
  trackId: string,
): Promise<void> {
  const supabase = requireClient();
  const { error } = await supabase
    .from("playlist_tracks")
    .delete()
    .eq("playlist_id", playlistId)
    .eq("track_id", trackId);
  if (error) throw new DataError(errorMessage(error, "The song could not be removed."));
}

/* -------------------------------------------------------------------------- */
/*                              Personal uploads                              */
/* -------------------------------------------------------------------------- */

export async function fetchUserUploads(userId: string): Promise<Track[]> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("custom_songs")
    .select(SONG_COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .returns<CustomSongRow[]>();

  if (error) throw new DataError(errorMessage(error, "Your uploads could not be loaded."));
  return (data ?? []).map(trackFromCustomRow);
}

/* -------------------------------------------------------------------------- */
/*                                 Catalogue                                  */
/* -------------------------------------------------------------------------- */

/**
 * Aggregate like counts for every track. Backed by the `track_like_counts()`
 * security-definer function so totals are public without exposing user ids.
 * A failure here must never take the catalogue down, so it degrades to zeros.
 */
export async function fetchLikeCounts(): Promise<Record<string, number>> {
  const supabase = requireClient();
  const { data, error } = await supabase.rpc("track_like_counts");
  if (error) return {};

  const counts: Record<string, number> = {};
  for (const row of (data ?? []) as TrackLikeCountRow[]) {
    counts[row.track_id] = Number(row.like_count) || 0;
  }
  return counts;
}

/** Every published song, newest first, with its like count. */
export async function fetchCatalogue(limit = 300): Promise<CatalogueSong[]> {
  const supabase = requireClient();
  const [songs, likeCounts] = await Promise.all([
    supabase
      .from("custom_songs")
      .select(SONG_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(limit)
      .returns<CustomSongRow[]>(),
    fetchLikeCounts(),
  ]);

  if (songs.error) {
    throw new DataError(errorMessage(songs.error, "The music catalogue could not be loaded."));
  }

  return (songs.data ?? []).map((row) =>
    catalogueSongFromRow(row, likeCounts[`custom:${row.id}`] ?? 0),
  );
}

/* -------------------------------------------------------------------------- */
/*                              Admin operations                              */
/* -------------------------------------------------------------------------- */

async function requireUserId(): Promise<string> {
  const supabase = requireClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new DataError("You need to be signed in to manage the catalogue.");
  }
  return data.user.id;
}

/**
 * Whether the signed-in user is listed in `app_admins`. This is only a UI hint:
 * every write is independently checked by Row Level Security in Postgres.
 */
export async function checkIsAdmin(userId: string): Promise<boolean> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("app_admins")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle<{ user_id: string }>();
  if (error) throw new DataError(errorMessage(error, "Your permissions could not be checked."));
  return Boolean(data);
}

/** Inserts a catalogue row owned by the signed-in administrator. */
export async function createSong(payload: SongPayload): Promise<string> {
  const supabase = requireClient();
  const userId = await requireUserId();

  const { data, error } = await supabase
    .from("custom_songs")
    .insert({
      user_id: userId,
      title: payload.title,
      author: payload.author,
      album: payload.album,
      genre: payload.genre,
      release_year: payload.releaseYear,
      description: payload.description,
      audio_url: payload.audioUrl,
      image_url: payload.imageUrl,
      duration: Math.max(0, Math.round(payload.duration || 0)),
    })
    .select("id")
    .single<{ id: string }>();

  if (error || !data) {
    throw new DataError(errorMessage(error, "The song could not be saved."));
  }
  return data.id;
}

/**
 * Updates a catalogue row. RLS silently filters rows the caller may not touch,
 * so an empty result is reported as a permission error instead of a success.
 */
export async function updateSong(id: string, payload: SongPayload): Promise<void> {
  const supabase = requireClient();

  const { data, error } = await supabase
    .from("custom_songs")
    .update({
      title: payload.title,
      author: payload.author,
      album: payload.album,
      genre: payload.genre,
      release_year: payload.releaseYear,
      description: payload.description,
      audio_url: payload.audioUrl,
      image_url: payload.imageUrl,
      duration: Math.max(0, Math.round(payload.duration || 0)),
    })
    .eq("id", id)
    .select("id");

  if (error) throw new DataError(errorMessage(error, "The song could not be updated."));
  if (!data || data.length === 0) {
    throw new DataError("You do not have permission to edit this song.");
  }
}

/** Deletes a catalogue row; likes and playlist entries are cleaned up by a trigger. */
export async function deleteSong(id: string): Promise<void> {
  const supabase = requireClient();

  const { data, error } = await supabase.from("custom_songs").delete().eq("id", id).select("id");

  if (error) throw new DataError(errorMessage(error, "The song could not be deleted."));
  if (!data || data.length === 0) {
    throw new DataError("You do not have permission to delete this song.");
  }
}
