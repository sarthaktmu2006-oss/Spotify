export type TrackSource = "jamendo" | "custom";

/**
 * The single track shape used by every part of the UI. Jamendo API responses
 * and Supabase custom songs are both normalised into this interface.
 */
export interface Track {
  /** Namespaced id, e.g. "jamendo:12345" or "custom:<uuid>". */
  id: string;
  title: string;
  author: string;
  imageUrl: string;
  audioUrl: string;
  /** Track length in seconds. */
  duration: number;
  source: TrackSource;
  /** Jamendo public track page (attribution / licensing requirement). */
  shareUrl?: string;
  /** Creative Commons licence deed for the recording. */
  licenseUrl?: string;
  /** Catalogue metadata (Supabase uploads only, Jamendo leaves these empty). */
  album?: string | null;
  genre?: string | null;
  releaseYear?: number | null;
  description?: string | null;
}

/** A row of the Supabase catalogue, enriched with aggregates for the UI. */
export interface CatalogueSong extends Track {
  /** Database uuid of the custom_songs row. */
  dbId: string;
  userId: string;
  album: string | null;
  genre: string | null;
  releaseYear: number | null;
  description: string | null;
  /** Number of users who liked this track (aggregate only, no user ids). */
  likeCount: number;
  createdAt: string;
  updatedAt: string;
}

/** Everything the admin form writes to custom_songs. */
export interface SongPayload {
  title: string;
  author: string | null;
  album: string | null;
  genre: string | null;
  releaseYear: number | null;
  description: string | null;
  audioUrl: string;
  imageUrl: string | null;
  duration: number;
}

export type RepeatMode = "off" | "all" | "one";

export interface Playlist {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  isPublic: boolean;
  createdAt: string;
  trackCount?: number;
}

export interface PlaylistTrack extends Track {
  playlistId: string;
  position: number;
  addedAt: string;
}

export interface LikedSongRow {
  user_id: string;
  track_id: string;
  title: string;
  author: string | null;
  image_url: string | null;
  audio_url: string;
  duration: number;
  created_at: string;
}

export interface CustomSongRow {
  id: string;
  user_id: string;
  title: string;
  author: string | null;
  audio_url: string;
  image_url: string | null;
  duration: number;
  album: string | null;
  genre: string | null;
  release_year: number | null;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface TrackLikeCountRow {
  track_id: string;
  like_count: number;
}

/** Raw Jamendo /tracks payload (only the fields Soundify consumes). */
export interface JamendoApiTrack {
  id: string;
  name: string;
  duration: number;
  artist_name: string;
  image: string;
  album_image?: string;
  audio: string;
  audiodownload?: string;
  audiodownload_allowed?: boolean;
  shareurl?: string;
  license_ccurl?: string;
}

export interface JamendoApiResponse {
  headers: {
    status: string;
    code: number;
    error_message?: string;
    results_count?: number;
    results_fullcount?: number;
  };
  results: JamendoApiTrack[];
}

export interface TracksApiResponse {
  tracks: Track[];
  offset: number;
  limit: number;
  hasMore: boolean;
  total: number | null;
  query: string;
  attribution: {
    provider: "Jamendo";
    url: string;
  };
}

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    status: number;
  };
}
