"use client";

import { create } from "zustand";

import {
  addTrackToPlaylist as addTrackToPlaylistRequest,
  createPlaylist as createPlaylistRequest,
  DataError,
  deletePlaylist as deletePlaylistRequest,
  fetchLikedTracks,
  fetchPlaylists,
  likeTrack,
  removeTrackFromPlaylist as removeTrackFromPlaylistRequest,
  unlikeTrack,
  updatePlaylist as updatePlaylistRequest,
} from "@/lib/data";
import type { Playlist, Track } from "@/types/music";

export type LoadStatus = "idle" | "loading" | "ready" | "error";

interface LibraryState {
  userId: string | null;
  likedTracks: Track[];
  likedIds: Record<string, boolean>;
  likedStatus: LoadStatus;
  likedError: string | null;
  playlists: Playlist[];
  playlistsStatus: LoadStatus;
  playlistsError: string | null;
  pendingLikeIds: Record<string, boolean>;

  hydrate: (userId: string | null) => void;
  loadLiked: (force?: boolean) => Promise<void>;
  loadPlaylists: (force?: boolean) => Promise<void>;
  toggleLike: (track: Track) => Promise<boolean>;
  isLiked: (trackId: string) => boolean;
  createPlaylist: (input: {
    name: string;
    description?: string | null;
    isPublic?: boolean;
  }) => Promise<Playlist>;
  updatePlaylist: (
    id: string,
    patch: { name?: string; description?: string | null; isPublic?: boolean },
  ) => Promise<Playlist>;
  deletePlaylist: (id: string) => Promise<void>;
  addTrackToPlaylist: (playlistId: string, track: Track) => Promise<void>;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  reset: () => void;
}

const emptyLibrary = {
  likedTracks: [] as Track[],
  likedIds: {} as Record<string, boolean>,
  likedStatus: "idle" as LoadStatus,
  likedError: null,
  playlists: [] as Playlist[],
  playlistsStatus: "idle" as LoadStatus,
  playlistsError: null,
  pendingLikeIds: {} as Record<string, boolean>,
};

export const useLibrary = create<LibraryState>()((set, get) => ({
  userId: null,
  ...emptyLibrary,

  reset: () => set({ userId: null, ...emptyLibrary }),

  hydrate: (userId) => {
    if (userId === get().userId) return;
    if (!userId) {
      set({ userId: null, ...emptyLibrary });
      return;
    }
    set({ userId, ...emptyLibrary });
    void get().loadLiked(true);
    void get().loadPlaylists(true);
  },

  loadLiked: async (force = false) => {
    const { userId, likedStatus } = get();
    if (!userId) return;
    if (likedStatus === "loading" && !force) return;
    set({ likedStatus: "loading", likedError: null });
    try {
      const tracks = await fetchLikedTracks();
      set({
        likedTracks: tracks,
        likedIds: tracks.reduce<Record<string, boolean>>((acc, track) => {
          acc[track.id] = true;
          return acc;
        }, {}),
        likedStatus: "ready",
      });
    } catch (error) {
      set({
        likedStatus: "error",
        likedError: error instanceof Error ? error.message : "Liked songs could not be loaded.",
      });
    }
  },

  loadPlaylists: async (force = false) => {
    const { userId, playlistsStatus } = get();
    if (!userId) return;
    if (playlistsStatus === "loading" && !force) return;
    set({ playlistsStatus: "loading", playlistsError: null });
    try {
      const playlists = await fetchPlaylists(userId);
      set({ playlists, playlistsStatus: "ready" });
    } catch (error) {
      set({
        playlistsStatus: "error",
        playlistsError: error instanceof Error ? error.message : "Playlists could not be loaded.",
      });
    }
  },

  isLiked: (trackId) => Boolean(get().likedIds[trackId]),

  toggleLike: async (track) => {
    const { userId, likedIds, likedTracks } = get();
    if (!userId) {
      throw new DataError("Sign in to save songs to your library.");
    }
    const liked = Boolean(likedIds[track.id]);
    const previousTracks = likedTracks;
    const previousIds = likedIds;

    // Optimistic update.
    const nextLikedIds = { ...likedIds };
    if (liked) delete nextLikedIds[track.id];
    else nextLikedIds[track.id] = true;

    set({
      likedIds: nextLikedIds,
      likedTracks: liked
        ? likedTracks.filter((item) => item.id !== track.id)
        : [track, ...likedTracks],
      pendingLikeIds: { ...get().pendingLikeIds, [track.id]: true },
    });

    try {
      if (liked) await unlikeTrack(userId, track.id);
      else await likeTrack(userId, track);
      return !liked;
    } catch (error) {
      // Roll the optimistic change back to the exact previous snapshot.
      set({ likedIds: previousIds, likedTracks: previousTracks });
      throw error;
    } finally {
      const pending = { ...get().pendingLikeIds };
      delete pending[track.id];
      set({ pendingLikeIds: pending });
    }
  },

  createPlaylist: async (input) => {
    const { userId } = get();
    if (!userId) throw new DataError("Sign in to create playlists.");
    const playlist = await createPlaylistRequest({
      userId,
      name: input.name,
      description: input.description,
      isPublic: input.isPublic,
    });
    set({ playlists: [playlist, ...get().playlists] });
    return playlist;
  },

  updatePlaylist: async (id, patch) => {
    const updated = await updatePlaylistRequest(id, patch);
    set({
      playlists: get().playlists.map((playlist) =>
        playlist.id === id ? { ...playlist, ...updated, trackCount: playlist.trackCount } : playlist,
      ),
    });
    return updated;
  },

  deletePlaylist: async (id) => {
    await deletePlaylistRequest(id);
    set({ playlists: get().playlists.filter((playlist) => playlist.id !== id) });
  },

  addTrackToPlaylist: async (playlistId, track) => {
    await addTrackToPlaylistRequest(playlistId, track);
    set({
      playlists: get().playlists.map((playlist) =>
        playlist.id === playlistId
          ? { ...playlist, trackCount: (playlist.trackCount ?? 0) + 1 }
          : playlist,
      ),
    });
  },

  removeTrackFromPlaylist: async (playlistId, trackId) => {
    await removeTrackFromPlaylistRequest(playlistId, trackId);
    set({
      playlists: get().playlists.map((playlist) =>
        playlist.id === playlistId
          ? { ...playlist, trackCount: Math.max((playlist.trackCount ?? 1) - 1, 0) }
          : playlist,
      ),
    });
  },
}));
