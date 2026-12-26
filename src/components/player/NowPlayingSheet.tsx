"use client";

import { ChevronDown, ExternalLink, ListMusic } from "lucide-react";
import { useEffect } from "react";

import { LikeButton } from "@/components/music/LikeButton";
import { PlayerControls } from "@/components/player/PlayerControls";
import { SeekBar } from "@/components/player/SeekBar";
import { VolumeControl } from "@/components/player/VolumeControl";
import { CoverImage } from "@/components/ui/CoverImage";
import { usePlayer } from "@/store/usePlayer";
import { useUi } from "@/store/useUi";
import { formatTime } from "@/lib/utils";

export function NowPlayingSheet() {
  const open = useUi((state) => state.nowPlayingOpen);
  const close = useUi((state) => state.closeNowPlaying);
  const currentTrack = usePlayer((state) => state.currentTrack);
  const queue = usePlayer((state) => state.queue);
  const index = usePlayer((state) => state.index);
  const isLoading = usePlayer((state) => state.isLoading);
  const error = usePlayer((state) => state.error);
  const jumpTo = usePlayer((state) => state.jumpTo);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, close]);

  if (!open || !currentTrack) return null;

  const upNext = queue.slice(index + 1, index + 6);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Now playing"
      className="fixed inset-0 z-[75] flex flex-col bg-gradient-to-b from-[#262626] via-[#0b0b0b] to-black md:hidden"
    >
      <div className="flex items-center justify-between px-4 pb-2 pt-[max(1rem,env(safe-area-inset-top))]">
        <button
          type="button"
          onClick={close}
          aria-label="Close now playing"
          className="flex h-10 w-10 items-center justify-center rounded-full text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <ChevronDown className="h-6 w-6" aria-hidden="true" />
        </button>
        <div className="text-center">
          <p className="text-[11px] uppercase tracking-[0.18em] text-secondary">Playing from</p>
          <p className="text-sm font-semibold text-white">Your queue</p>
        </div>
        <span className="flex h-10 w-10 items-center justify-center text-secondary">
          <ListMusic className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>

      <div className="scrollbar-thin flex-1 overflow-y-auto px-5 pb-8">
        <div className="mx-auto w-full max-w-sm">
          <CoverImage
            src={currentTrack.imageUrl}
            alt={`${currentTrack.title} cover art`}
            priority
            className="mt-4 aspect-square w-full rounded-2xl shadow-[0_30px_60px_-25px_rgba(0,0,0,0.95)]"
            sizes="(max-width: 768px) 90vw, 360px"
          />

          <div className="mt-6 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="truncate text-2xl font-bold text-white">{currentTrack.title}</h2>
              <p className="mt-1 truncate text-sm text-secondary">{currentTrack.author}</p>
              {error ? (
                <p role="alert" className="mt-2 text-xs text-red-300">
                  {error}
                </p>
              ) : null}
            </div>
            <LikeButton track={currentTrack} size="lg" className="mt-1 flex-none" />
          </div>

          <div className="mt-5">
            <SeekBar large />
          </div>

          <div className="mt-3 flex justify-center">
            <PlayerControls size="lg" />
          </div>

          <div className="mt-4 flex items-center justify-between rounded-xl bg-white/5 px-3 py-2">
            <VolumeControl />
            <span className="text-xs text-secondary">
              {isLoading ? "Buffering…" : formatTime(currentTrack.duration)}
            </span>
          </div>

          {currentTrack.shareUrl ? (
            <a
              href={currentTrack.shareUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="mt-3 inline-flex items-center gap-1.5 text-xs text-secondary transition hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              {currentTrack.source === "jamendo"
                ? `Music by ${currentTrack.author} — listen on Jamendo`
                : "Open track source"}
            </a>
          ) : null}

          {upNext.length > 0 ? (
            <div className="mt-8">
              <h3 className="mb-2 text-sm font-bold text-white">Up next</h3>
              <ul className="space-y-1">
                {upNext.map((track, offset) => {
                  const targetIndex = index + 1 + offset;
                  return (
                    <li key={track.id}>
                      <button
                        type="button"
                        onClick={() => jumpTo(targetIndex)}
                        className="flex w-full items-center gap-3 rounded-lg p-1.5 text-left transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <CoverImage
                          src={track.imageUrl}
                          alt=""
                          className="h-10 w-10 flex-none rounded"
                          sizes="40px"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-white">
                            {track.title}
                          </span>
                          <span className="block truncate text-xs text-secondary">
                            {track.author}
                          </span>
                        </span>
                        <span className="text-xs tabular-nums text-muted">
                          {formatTime(track.duration)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
