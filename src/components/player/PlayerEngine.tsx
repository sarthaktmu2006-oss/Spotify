"use client";

import { useEffect } from "react";
import { toast } from "sonner";

import { getAudioElement } from "@/lib/audio";
import { usePlayer } from "@/store/usePlayer";

/**
 * Wires the single global <audio> element to the Zustand player store, adds
 * keyboard shortcuts and Media Session metadata. Mounted once in the root
 * layout so playback survives route changes.
 */
export function PlayerEngine() {
  useEffect(() => {
    const audio = getAudioElement();
    if (!audio) return;

    const store = usePlayer.getState;

    const handleTimeUpdate = () => store().syncPosition(audio.currentTime);
    const handleDurationChange = () => store().syncDuration(audio.duration);
    const handleLoadedMetadata = () => {
      store().syncDuration(audio.duration);
      store().setLoading(false);
    };
    const handlePlay = () => store().setPlaying(true);
    const handlePause = () => store().setPlaying(false);
    const handleWaiting = () => store().setLoading(true);
    const handlePlaying = () => store().setLoading(false);
    const handleCanPlay = () => store().setLoading(false);
    const handleEnded = () => store().handleEnded();
    const handleError = () => store().handlePlaybackError();
    const handleVolumeChange = () => {
      const state = store();
      if (audio.muted !== state.muted) {
        usePlayer.setState({ muted: audio.muted });
      }
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("durationchange", handleDurationChange);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("waiting", handleWaiting);
    audio.addEventListener("playing", handlePlaying);
    audio.addEventListener("canplay", handleCanPlay);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);
    audio.addEventListener("volumechange", handleVolumeChange);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("durationchange", handleDurationChange);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("waiting", handleWaiting);
      audio.removeEventListener("playing", handlePlaying);
      audio.removeEventListener("canplay", handleCanPlay);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
      audio.removeEventListener("volumechange", handleVolumeChange);
    };
  }, []);

  const error = usePlayer((state) => state.error);

  useEffect(() => {
    usePlayer.getState().restoreVolume();
  }, []);

  useEffect(() => {
    if (!error) return;
    toast.error("Playback problem", { description: error, id: "playback-error" });
  }, [error]);

  // Media Session metadata keeps OS-level controls in sync.
  const currentTrack = usePlayer((state) => state.currentTrack);
  const isPlaying = usePlayer((state) => state.isPlaying);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const session = navigator.mediaSession;

    if (currentTrack) {
      session.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.author,
        album: "Soundify",
        artwork: currentTrack.imageUrl
          ? [{ src: currentTrack.imageUrl, sizes: "400x400", type: "image/jpeg" }]
          : [],
      });
      session.playbackState = isPlaying ? "playing" : "paused";
    } else {
      session.metadata = null;
      session.playbackState = "none";
    }
  }, [currentTrack, isPlaying]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const session = navigator.mediaSession;
    const handlers: Array<[MediaSessionAction, MediaSessionActionHandler]> = [
      ["play", () => usePlayer.getState().togglePlay()],
      ["pause", () => usePlayer.getState().pause()],
      ["nexttrack", () => usePlayer.getState().next()],
      ["previoustrack", () => usePlayer.getState().previous()],
    ];
    for (const [action, handler] of handlers) {
      try {
        session.setActionHandler(action, handler);
      } catch {
        // Unsupported action on this browser.
      }
    }
    return () => {
      for (const [action] of handlers) {
        try {
          session.setActionHandler(action, null);
        } catch {
          // Ignore.
        }
      }
    };
  }, []);

  useEffect(() => {
    function isTypingTarget(target: EventTarget | null): boolean {
      const element = target as HTMLElement | null;
      if (!element) return false;
      const tag = element.tagName;
      return (
        element.isContentEditable ||
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        element.closest("[role='textbox']") !== null
      );
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;

      const player = usePlayer.getState();
      const hasTrack = Boolean(player.currentTrack);

      switch (event.code) {
        case "Space": {
          if (!hasTrack) return;
          event.preventDefault();
          player.togglePlay();
          break;
        }
        case "ArrowLeft": {
          if (!hasTrack) return;
          event.preventDefault();
          player.seek(player.position - 5);
          break;
        }
        case "ArrowRight": {
          if (!hasTrack) return;
          event.preventDefault();
          player.seek(player.position + 5);
          break;
        }
        case "KeyM": {
          if (!hasTrack) return;
          event.preventDefault();
          player.toggleMute();
          toast(usePlayer.getState().muted ? "Muted" : "Unmuted", { duration: 1200 });
          break;
        }
        default:
          break;
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return null;
}
