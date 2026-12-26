"use client";

import { Play } from "lucide-react";

import { EqualizerBars } from "@/components/music/EqualizerBars";
import { LikeButton } from "@/components/music/LikeButton";
import { TrackMenu } from "@/components/music/TrackMenu";
import { CoverImage } from "@/components/ui/CoverImage";
import { usePlayer } from "@/store/usePlayer";
import { cn, formatTime } from "@/lib/utils";
import type { Track } from "@/types/music";

interface TrackRowProps {
  track: Track;
  index: number;
  context: Track[];
  onRemove?: () => void;
  removeLabel?: string;
  dense?: boolean;
}

export function TrackRow({
  track,
  index,
  context,
  onRemove,
  removeLabel,
  dense = false,
}: TrackRowProps) {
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
    <div
      className={cn(
        "group grid grid-cols-[1fr_auto_auto_auto] items-center gap-1 rounded-md px-2 transition",
        "hover:bg-white/10 focus-within:bg-white/10",
        isCurrent && "bg-white/[0.07]",
        dense ? "py-1.5" : "py-2",
      )}
    >
      <button
        type="button"
        data-track-row="play"
        onClick={handlePlay}
        aria-label={
          showPause
            ? `Pause ${track.title} by ${track.author}`
            : `Play ${track.title} by ${track.author}`
        }
        className="flex min-w-0 items-center gap-3 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <span className="flex w-6 flex-none items-center justify-center">
          {isCurrent ? (
            <EqualizerBars playing={isPlaying} />
          ) : (
            <>
              <span className="text-xs tabular-nums text-secondary group-hover:hidden">
                {index + 1}
              </span>
              <Play
                className="hidden h-3.5 w-3.5 fill-white text-white group-hover:block"
                aria-hidden="true"
              />
            </>
          )}
        </span>

        <CoverImage
          src={track.imageUrl}
          alt=""
          className="h-10 w-10 flex-none rounded"
          sizes="40px"
        />

        <span className="min-w-0 flex-1">
          <span
            className={cn(
              "block truncate text-sm font-medium",
              isCurrent ? "text-accent" : "text-white",
            )}
          >
            {track.title}
          </span>
          <span className="mt-0.5 block truncate text-xs text-secondary">{track.author}</span>
        </span>
      </button>

      <LikeButton
        track={track}
        size="sm"
        className="md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
      />

      <span className="hidden w-12 text-right text-xs tabular-nums text-secondary sm:block">
        {formatTime(track.duration)}
      </span>

      <TrackMenu
        track={track}
        onRemove={onRemove}
        removeLabel={removeLabel}
        className="md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100"
      />
    </div>
  );
}
