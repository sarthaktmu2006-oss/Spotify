"use client";

import { create } from "zustand";

import { fetchCommunityTracks } from "@/lib/data";
import type { LoadStatus } from "@/store/useLibrary";
import type { Track } from "@/types/music";

interface CommunityState {
  tracks: Track[];
  status: LoadStatus;
  error: string | null;
  /** Bumped whenever an upload is added so related views can refresh. */
  version: number;
  load: (force?: boolean) => Promise<void>;
  addTrack: (track: Track) => void;
  /** Refetch the shelf and bump `version` so dependent views refresh too. */
  invalidate: () => Promise<void>;
}

export const useCommunity = create<CommunityState>()((set, get) => ({
  tracks: [],
  status: "idle",
  error: null,
  version: 0,

  load: async (force = false) => {
    const { status } = get();
    if (status === "loading") return;
    if (status === "ready" && !force) return;
    set({ status: "loading", error: null });
    try {
      const tracks = await fetchCommunityTracks({ limit: 30 });
      set({ tracks, status: "ready" });
    } catch (error) {
      set({
        status: "error",
        error: error instanceof Error ? error.message : "Community uploads could not be loaded.",
      });
    }
  },

  addTrack: (track) => {
    set({
      tracks: [track, ...get().tracks.filter((item) => item.id !== track.id)],
      status: "ready",
      version: get().version + 1,
    });
  },

  invalidate: async () => {
    set({ version: get().version + 1 });
    await get().load(true);
  },
}));
