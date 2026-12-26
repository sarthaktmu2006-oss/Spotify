"use client";

import { Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward } from "lucide-react";

import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { usePlayer } from "@/store/usePlayer";
import { cn } from "@/lib/utils";

interface PlayerControlsProps {
  size?: "sm" | "lg";
  className?: string;
}

export function PlayerControls({ size = "sm", className }: PlayerControlsProps) {
  const isPlaying = usePlayer((state) => state.isPlaying);
  const isLoading = usePlayer((state) => state.isLoading);
  const shuffle = usePlayer((state) => state.shuffle);
  const repeat = usePlayer((state) => state.repeat);
  const currentTrack = usePlayer((state) => state.currentTrack);
  const togglePlay = usePlayer((state) => state.togglePlay);
  const next = usePlayer((state) => state.next);
  const previous = usePlayer((state) => state.previous);
  const toggleShuffle = usePlayer((state) => state.toggleShuffle);
  const cycleRepeat = usePlayer((state) => state.cycleRepeat);

  const large = size === "lg";
  const iconButton = cn(
    "flex items-center justify-center rounded-full text-secondary transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-40",
    large ? "h-11 w-11" : "h-8 w-8",
  );
  const playButton = cn(
    "flex items-center justify-center rounded-full bg-white text-black transition hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-black disabled:opacity-60",
    large ? "h-16 w-16" : "h-10 w-10",
  );

  return (
    <div className={cn("flex items-center justify-center gap-1 sm:gap-2", className)}>
      <button
        type="button"
        onClick={toggleShuffle}
        aria-label={shuffle ? "Disable shuffle" : "Enable shuffle"}
        aria-pressed={shuffle}
        title="Shuffle"
        className={cn(iconButton, shuffle && "text-accent hover:text-accent")}
      >
        <Shuffle className={large ? "h-5 w-5" : "h-4 w-4"} aria-hidden="true" />
        {shuffle ? <span className="sr-only">Shuffle is on</span> : null}
      </button>

      <button
        type="button"
        onClick={previous}
        aria-label="Previous track"
        title="Previous"
        disabled={!currentTrack}
        className={iconButton}
      >
        <SkipBack className={cn(large ? "h-7 w-7" : "h-5 w-5", "fill-current")} aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={togglePlay}
        aria-label={isPlaying ? "Pause" : "Play"}
        title={isPlaying ? "Pause" : "Play"}
        className={playButton}
        disabled={!currentTrack}
      >
        {isLoading ? (
          <LoadingSpinner size={large ? "lg" : "md"} className="text-black" />
        ) : isPlaying ? (
          <Pause className={cn(large ? "h-7 w-7" : "h-4 w-4", "fill-black")} strokeWidth={0} aria-hidden="true" />
        ) : (
          <Play
            className={cn(large ? "h-7 w-7" : "h-4 w-4", "translate-x-[1px] fill-black")}
            strokeWidth={0}
            aria-hidden="true"
          />
        )}
      </button>

      <button
        type="button"
        onClick={next}
        aria-label="Next track"
        title="Next"
        disabled={!currentTrack}
        className={iconButton}
      >
        <SkipForward
          className={cn(large ? "h-7 w-7" : "h-5 w-5", "fill-current")}
          aria-hidden="true"
        />
      </button>

      <button
        type="button"
        onClick={cycleRepeat}
        aria-label={
          repeat === "off"
            ? "Enable repeat"
            : repeat === "all"
              ? "Enable repeat one"
              : "Disable repeat"
        }
        title={repeat === "one" ? "Repeat one" : repeat === "all" ? "Repeat all" : "Repeat off"}
        aria-pressed={repeat !== "off"}
        className={cn(iconButton, repeat !== "off" && "text-accent hover:text-accent")}
      >
        {repeat === "one" ? (
          <Repeat1 className={large ? "h-5 w-5" : "h-4 w-4"} aria-hidden="true" />
        ) : (
          <Repeat className={large ? "h-5 w-5" : "h-4 w-4"} aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
