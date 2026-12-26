"use client";

import { create } from "zustand";

import { describeAudioError, getAudioElement } from "@/lib/audio";
import { clamp, safeLocalStorage } from "@/lib/utils";
import type { RepeatMode, Track } from "@/types/music";

const VOLUME_STORAGE_KEY = "soundify:volume";

function readStoredVolume(): number {
  const storage = safeLocalStorage();
  const raw = storage?.getItem(VOLUME_STORAGE_KEY);
  const parsed = raw === null || raw === undefined ? Number.NaN : Number(raw);
  return Number.isFinite(parsed) ? clamp(parsed, 0, 1) : 0.8;
}

export interface PlayerState {
  currentTrack: Track | null;
  queue: Track[];
  index: number;
  isPlaying: boolean;
  isLoading: boolean;
  position: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  error: string | null;
  /** True once a track has ever been started (used for mini-player visibility). */
  hasStarted: boolean;
}

export interface PlayerActions {
  playQueue: (tracks: Track[], startIndex?: number) => void;
  playTrack: (track: Track, context?: Track[]) => void;
  jumpTo: (index: number) => void;
  togglePlay: () => void;
  pause: () => void;
  next: () => void;
  previous: () => void;
  seek: (seconds: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  removeFromQueue: (trackId: string) => void;
  closePlayer: () => void;
  restoreVolume: () => void;
  handleEnded: () => void;
  handlePlaybackError: (message?: string) => void;
  syncPosition: (seconds: number) => void;
  syncDuration: (seconds: number) => void;
  setPlaying: (playing: boolean) => void;
  setLoading: (loading: boolean) => void;
  clearError: () => void;
}

const initialState: PlayerState = {
  currentTrack: null,
  queue: [],
  index: -1,
  isPlaying: false,
  isLoading: false,
  position: 0,
  duration: 0,
  volume: 0.8,
  muted: false,
  shuffle: false,
  repeat: "off",
  error: null,
  hasStarted: false,
};

function pickShuffledIndex(length: number, exclude: number): number {
  if (length <= 1) return exclude;
  let candidate = exclude;
  while (candidate === exclude) {
    candidate = Math.floor(Math.random() * length);
  }
  return candidate;
}

export const usePlayer = create<PlayerState & PlayerActions>()((set, get) => {
  function applyOutput(audio: HTMLAudioElement) {
    const { volume, muted } = get();
    audio.volume = volume;
    audio.muted = muted;
  }

  function startTrack(index: number, autoplay = true) {
    const { queue } = get();
    const track = queue[index];
    if (!track) return;

    const audio = getAudioElement();
    if (!audio) return;

    audio.pause();
    audio.src = track.audioUrl;
    applyOutput(audio);
    audio.currentTime = 0;

    set({
      currentTrack: track,
      index,
      position: 0,
      duration: track.duration > 0 ? track.duration : 0,
      error: null,
      isLoading: autoplay,
      isPlaying: autoplay,
      hasStarted: true,
    });

    if (autoplay) {
      const promise = audio.play();
      if (promise) {
        promise.catch(() => {
          set({
            isPlaying: false,
            isLoading: false,
            error: "Playback could not start. The audio may be unavailable or blocked.",
          });
        });
      }
    }
  }

  return {
    ...initialState,

    playQueue: (tracks, startIndex = 0) => {
      const playable = tracks.filter((track) => Boolean(track?.audioUrl));
      if (playable.length === 0) {
        set({ error: "There is nothing playable in this collection yet." });
        return;
      }
      const safeIndex = clamp(startIndex, 0, playable.length - 1);
      set({ queue: playable, index: safeIndex });
      startTrack(safeIndex, true);
    },

    playTrack: (track, context) => {
      if (!track?.audioUrl) {
        set({ error: "This track has no playable audio." });
        return;
      }
      const { queue } = get();
      const existingIndex = queue.findIndex((item) => item.id === track.id);

      if (context && context.length > 0) {
        const nextQueue = context.filter((item) => Boolean(item?.audioUrl));
        let index = nextQueue.findIndex((item) => item.id === track.id);
        if (index === -1) {
          // The clicked track was filtered out of the context (or belongs to
          // another list); prepend it so the right song always plays.
          nextQueue.unshift(track);
          index = 0;
        }
        set({ queue: nextQueue, index });
        startTrack(index, true);
        return;
      }

      if (existingIndex >= 0) {
        set({ index: existingIndex });
        startTrack(existingIndex, true);
        return;
      }

      const nextQueue = [...queue, track];
      const index = nextQueue.length - 1;
      set({ queue: nextQueue, index });
      startTrack(index, true);
    },

    jumpTo: (index) => {
      const { queue } = get();
      if (index < 0 || index >= queue.length) return;
      set({ index });
      startTrack(index, true);
    },

    togglePlay: () => {
      const { currentTrack, isPlaying, queue, index } = get();
      const audio = getAudioElement();
      if (!audio) return;

      if (!currentTrack) {
        if (queue.length > 0) startTrack(Math.max(index, 0), true);
        return;
      }

      if (isPlaying) {
        audio.pause();
        return;
      }

      if (audio.src !== currentTrack.audioUrl) {
        startTrack(Math.max(index, 0), true);
        return;
      }

      set({ error: null, isLoading: true });
      const promise = audio.play();
      if (promise) {
        promise.catch(() => {
          set({
            isPlaying: false,
            isLoading: false,
            error: "Playback could not resume. Please try the track again.",
          });
        });
      }
    },

    pause: () => {
      getAudioElement()?.pause();
      set({ isPlaying: false });
    },

    next: () => {
      const { queue, index, repeat, shuffle } = get();
      if (queue.length === 0) return;

      if (shuffle) {
        startTrack(pickShuffledIndex(queue.length, index), true);
        return;
      }
      if (index < queue.length - 1) {
        startTrack(index + 1, true);
        return;
      }
      if (repeat === "all" && queue.length > 0) {
        startTrack(0, true);
      }
    },

    previous: () => {
      const { queue, index, position, shuffle } = get();
      const audio = getAudioElement();
      if (queue.length === 0) return;

      // Restart the current track when we are more than 3s in.
      if (position > 3 && audio) {
        audio.currentTime = 0;
        set({ position: 0 });
        return;
      }
      if (shuffle) {
        startTrack(pickShuffledIndex(queue.length, index), true);
        return;
      }
      if (index > 0) {
        startTrack(index - 1, true);
      } else {
        startTrack(0, get().isPlaying);
      }
    },

    seek: (seconds) => {
      const audio = getAudioElement();
      const { duration } = get();
      if (!audio) return;
      const target = clamp(seconds, 0, duration || audio.duration || 0);
      try {
        audio.currentTime = target;
        set({ position: target });
      } catch {
        set({ error: "This track cannot be seeked right now." });
      }
    },

    setVolume: (volume) => {
      const next = clamp(volume, 0, 1);
      const audio = getAudioElement();
      if (audio) {
        audio.volume = next;
        audio.muted = next === 0 ? true : false;
      }
      safeLocalStorage()?.setItem(VOLUME_STORAGE_KEY, String(next));
      set({ volume: next, muted: next === 0 });
    },

    toggleMute: () => {
      const { muted } = get();
      const audio = getAudioElement();
      const nextMuted = !muted;
      if (audio) audio.muted = nextMuted;
      set({ muted: nextMuted });
    },

    toggleShuffle: () => set({ shuffle: !get().shuffle }),

    cycleRepeat: () => {
      const order: RepeatMode[] = ["off", "all", "one"];
      const current = get().repeat;
      const nextMode = order[(order.indexOf(current) + 1) % order.length];
      set({ repeat: nextMode });
    },

    removeFromQueue: (trackId) => {
      const { queue, index } = get();
      const removeIndex = queue.findIndex((track) => track.id === trackId);
      if (removeIndex === -1) return;
      const nextQueue = queue.filter((track) => track.id !== trackId);

      if (removeIndex === index) {
        if (nextQueue.length === 0) {
          const audio = getAudioElement();
          audio?.pause();
          if (audio) audio.removeAttribute("src");
          set({ ...initialState, volume: get().volume, muted: get().muted });
          return;
        }
        const nextIndex = Math.min(index, nextQueue.length - 1);
        set({ queue: nextQueue, index: nextIndex });
        startTrack(nextIndex, get().isPlaying);
        return;
      }

      set({
        queue: nextQueue,
        index: removeIndex < index ? index - 1 : index,
      });
    },

    restoreVolume: () => {
      // Read after mount so the server-rendered markup and the first client
      // render agree on the default volume.
      const stored = readStoredVolume();
      const audio = getAudioElement();
      if (audio) {
        audio.volume = stored;
        audio.muted = get().muted;
      }
      set({ volume: stored });
    },

    closePlayer: () => {
      const audio = getAudioElement();
      audio?.pause();
      if (audio) {
        audio.removeAttribute("src");
        audio.load();
      }
      set({
        ...initialState,
        volume: get().volume,
        muted: get().muted,
        repeat: get().repeat,
        shuffle: get().shuffle,
      });
    },

    handleEnded: () => {
      const { queue, index, repeat, shuffle } = get();

      if (repeat === "one") {
        const audio = getAudioElement();
        if (audio) {
          audio.currentTime = 0;
          void audio.play().catch(() => set({ isPlaying: false }));
        }
        return;
      }

      if (shuffle && queue.length > 1) {
        startTrack(pickShuffledIndex(queue.length, index), true);
        return;
      }

      if (index < queue.length - 1) {
        startTrack(index + 1, true);
        return;
      }

      if (repeat === "all" && queue.length > 0) {
        startTrack(0, true);
        return;
      }

      set({ isPlaying: false, position: 0 });
    },

    handlePlaybackError: (message) => {
      const audio = getAudioElement();
      set({
        isPlaying: false,
        isLoading: false,
        error: message ?? (audio ? describeAudioError(audio) : "Playback failed."),
      });
    },

    syncPosition: (seconds) => set({ position: Number.isFinite(seconds) ? seconds : 0 }),
    syncDuration: (seconds) =>
      set({
        duration:
          Number.isFinite(seconds) && seconds > 0 ? seconds : get().currentTrack?.duration ?? 0,
      }),
    setPlaying: (playing) => set({ isPlaying: playing, isLoading: playing ? get().isLoading : false }),
    setLoading: (loading) => set({ isLoading: loading }),
    clearError: () => set({ error: null }),
  };
});
