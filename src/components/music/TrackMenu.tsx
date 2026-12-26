"use client";

import { ExternalLink, ListPlus, MoreHorizontal, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useUi } from "@/store/useUi";
import { cn } from "@/lib/utils";
import type { Track } from "@/types/music";

interface TrackMenuProps {
  track: Track;
  onRemove?: () => void;
  removeLabel?: string;
  className?: string;
}

export function TrackMenu({ track, onRemove, removeLabel = "Remove", className }: TrackMenuProps) {
  const openAddToPlaylist = useUi((state) => state.openAddToPlaylist);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: MouseEvent | TouchEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          setOpen((value) => !value);
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`More options for ${track.title}`}
        className="flex h-8 w-8 items-center justify-center rounded-full text-secondary transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-9 z-50 w-52 overflow-hidden rounded-lg border border-white/10 bg-elevated py-1 shadow-2xl animate-fade-in"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              openAddToPlaylist(track);
            }}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-secondary transition hover:bg-white/10 hover:text-white"
          >
            <ListPlus className="h-4 w-4" aria-hidden="true" /> Add to playlist
          </button>
          {onRemove ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onRemove();
              }}
              className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-secondary transition hover:bg-white/10 hover:text-white"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" /> {removeLabel}
            </button>
          ) : null}
          {track.shareUrl ? (
            <a
              role="menuitem"
              href={track.shareUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-secondary transition hover:bg-white/10 hover:text-white"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" /> Open on Jamendo
            </a>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
