"use client";

import { Pause, Play } from "lucide-react";

import { CoverImage } from "@/components/ui/CoverImage";
import { usePlayer } from "@/store/usePlayer";
import { cn } from "@/lib/utils";
import type { Track } from "@/types/music";

interface SongCardProps {
  track: Track;
  /** Tracks used as the playback queue when this card is clicked. */
  context?: Track[];
}

export function SongCard({ track, context }: SongCardProps) {
  const currentTrack = usePlayer((state) => state.currentTrack);
  const isPlaying = usePlayer((state) => state.isPlaying);
  const playTrack = usePlayer((state) => state.playTrack);
  const togglePlay = usePlayer((state) => state.togglePlay);

  const isCurrent = currentTrack?.id === track.id;
  const showPause = isCurrent && isPlaying;

  function handlePlay() {
    if (isCurrent) togglePlay();
    else playTrack(track, context);
  }

  return (
    <div className="group w-[156px] flex-none sm:w-[180px]">
      <button
        type="button"
        onClick={handlePlay}
        aria-label={
          showPause
            ? `Pause ${track.title} by ${track.author}`
            : `Play ${track.title} by ${track.author}`
        }
        className="relative block h-full w-full rounded-xl bg-elevated/70 p-3 text-left transition duration-300 hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <div className="relative mb-3">
          <CoverImage
            src={track.imageUrl}
            alt={`${track.title} cover art`}
            className="aspect-square w-full rounded-lg shadow-[0_12px_30px_-16px_rgba(0,0,0,0.9)]"
            sizes="180px"
          />
          <span
            aria-hidden="true"
            className={cn(
              "absolute bottom-2 right-2 flex h-11 w-11 items-center justify-center rounded-full bg-accent text-black shadow-xl",
              "transition duration-200 ease-out",
              "opacity-100 sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100",
              "sm:group-focus-visible:translate-y-0 sm:group-focus-visible:opacity-100",
              isCurrent && "sm:translate-y-0 sm:opacity-100",
            )}
          >
            {showPause ? (
              <Pause className="h-5 w-5 fill-black" strokeWidth={0} />
            ) : (
              <Play className="h-5 w-5 translate-x-[1px] fill-black" strokeWidth={0} />
            )}
          </span>
        </div>
        <span
          className={cn(
            "block truncate text-sm font-semibold",
            isCurrent ? "text-accent" : "text-white",
          )}
        >
          {track.title}
        </span>
        <span className="mt-0.5 block truncate text-xs text-secondary">{track.author}</span>
      </button>
    </div>
  );
}
