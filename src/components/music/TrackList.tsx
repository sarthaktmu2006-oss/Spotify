"use client";

import { Clock } from "lucide-react";

import { TrackRow } from "@/components/music/TrackRow";
import type { Track } from "@/types/music";

interface TrackListProps {
  tracks: Track[];
  onRemoveTrack?: (track: Track) => void;
  removeLabel?: string;
  dense?: boolean;
  ariaLabel?: string;
}

export function TrackList({
  tracks,
  onRemoveTrack,
  removeLabel,
  dense = false,
  ariaLabel = "Tracks",
}: TrackListProps) {
  if (tracks.length === 0) return null;

  return (
    <div role="list" aria-label={ariaLabel} className="w-full">
      <div className="mb-1 hidden grid-cols-[1fr_auto_auto_auto] items-center gap-1 border-b border-white/10 px-2 pb-2 text-xs uppercase tracking-wider text-muted sm:grid">
        <span className="pl-9">Title</span>
        <span className="w-8" aria-hidden="true" />
        <span className="flex w-12 items-center justify-end">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="sr-only">Duration</span>
        </span>
        <span className="w-8" aria-hidden="true" />
      </div>
      <div className="space-y-0.5">
        {tracks.map((track, index) => (
          <div role="listitem" key={track.id}>
            <TrackRow
              track={track}
              index={index}
              context={tracks}
              dense={dense}
              removeLabel={removeLabel}
              onRemove={onRemoveTrack ? () => onRemoveTrack(track) : undefined}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
