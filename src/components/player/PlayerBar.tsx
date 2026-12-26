"use client";

import { Music2, Pause, Play, SkipForward } from "lucide-react";

import { LikeButton } from "@/components/music/LikeButton";
import { PlayerControls } from "@/components/player/PlayerControls";
import { SeekBar } from "@/components/player/SeekBar";
import { VolumeControl } from "@/components/player/VolumeControl";
import { CoverImage } from "@/components/ui/CoverImage";
import { usePlayer } from "@/store/usePlayer";
import { useUi } from "@/store/useUi";
import { cn } from "@/lib/utils";

export function PlayerBar() {
  const currentTrack = usePlayer((state) => state.currentTrack);
  const isPlaying = usePlayer((state) => state.isPlaying);
  const isLoading = usePlayer((state) => state.isLoading);
  const position = usePlayer((state) => state.position);
  const duration = usePlayer((state) => state.duration);
  const error = usePlayer((state) => state.error);
  const togglePlay = usePlayer((state) => state.togglePlay);
  const next = usePlayer((state) => state.next);
  const openNowPlaying = useUi((state) => state.openNowPlaying);

  const progress =
    duration > 0 ? Math.min(100, Math.max(0, (position / duration) * 100)) : 0;

  return (
    <>
      {/* Mobile mini player */}
      {currentTrack ? (
        <div className="relative shrink-0 md:hidden">
          <div className="absolute inset-x-0 top-0 h-0.5 bg-white/15" aria-hidden="true">
            <div
              className="h-full bg-accent transition-[width] duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center gap-1 bg-[#0d0d0d] px-2 py-2">
            <button
              type="button"
              onClick={openNowPlaying}
              aria-label={`Open now playing: ${currentTrack.title}`}
              className="flex min-w-0 flex-1 items-center gap-3 rounded-md p-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <CoverImage
                src={currentTrack.imageUrl}
                alt=""
                className="h-11 w-11 flex-none rounded-md"
                sizes="44px"
              />
              <span className="min-w-0">
                <span
                  className={cn(
                    "block truncate text-sm font-semibold",
                    error ? "text-red-300" : "text-white",
                  )}
                >
                  {currentTrack.title}
                </span>
                <span className="block truncate text-xs text-secondary">
                  {error ?? currentTrack.author}
                </span>
              </span>
            </button>
            <LikeButton track={currentTrack} size="sm" className="flex-none" />
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="flex h-9 w-9 flex-none items-center justify-center rounded-full text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {isPlaying && !isLoading ? (
                <Pause className="h-5 w-5 fill-current" strokeWidth={0} aria-hidden="true" />
              ) : (
                <Play className="h-5 w-5 fill-current" strokeWidth={0} aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next track"
              className="flex h-9 w-9 flex-none items-center justify-center rounded-full text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <SkipForward className="h-5 w-5 fill-current" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {/* Desktop player */}
      <div className="hidden h-[90px] shrink-0 items-center gap-4 border-t border-white/10 bg-black px-4 md:flex">
        <div className="flex w-[28%] min-w-0 items-center gap-3">
          {currentTrack ? (
            <>
              <CoverImage
                src={currentTrack.imageUrl}
                alt={`${currentTrack.title} cover art`}
                className="h-14 w-14 flex-none rounded-md"
                sizes="56px"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{currentTrack.title}</p>
                <p className={cn("truncate text-xs", error ? "text-red-300" : "text-secondary")}>
                  {error ?? currentTrack.author}
                </p>
              </div>
              <LikeButton track={currentTrack} size="sm" className="ml-1 flex-none" />
            </>
          ) : (
            <>
              <div className="flex h-14 w-14 flex-none items-center justify-center rounded-md bg-elevated text-muted">
                <Music2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-secondary">Nothing playing</p>
                <p className="truncate text-xs text-muted">Pick a track to start listening</p>
              </div>
            </>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col items-center gap-1">
          <PlayerControls />
          <SeekBar className="max-w-[620px]" />
        </div>

        <div className="flex w-[28%] items-center justify-end">
          <VolumeControl />
        </div>
      </div>
    </>
  );
}
