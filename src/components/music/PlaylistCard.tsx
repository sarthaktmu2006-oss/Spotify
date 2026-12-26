"use client";

import { ListMusic } from "lucide-react";
import Link from "next/link";

import { CoverImage } from "@/components/ui/CoverImage";
import { initials } from "@/lib/utils";
import type { Playlist } from "@/types/music";

export function PlaylistCard({ playlist }: { playlist: Playlist }) {
  return (
    <div className="group relative w-[156px] flex-none sm:w-[180px]">
      <Link
        href={`/playlist/${playlist.id}`}
        className="block rounded-xl bg-elevated/70 p-3 transition hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <div className="relative mb-3">
          {playlist.imageUrl ? (
            <CoverImage
              src={playlist.imageUrl}
              alt={`${playlist.name} cover`}
              className="aspect-square w-full rounded-lg"
              sizes="180px"
            />
          ) : (
            <div className="flex aspect-square w-full items-center justify-center rounded-lg bg-gradient-to-br from-surface via-elevated to-black">
              <span className="text-2xl font-black tracking-tight text-white/70">
                {initials(playlist.name)}
              </span>
            </div>
          )}
        </div>
        <span className="block truncate text-sm font-semibold text-white">{playlist.name}</span>
        <span className="mt-0.5 block truncate text-xs text-secondary">
          {playlist.isPublic ? "Public playlist" : "Private playlist"} ·{" "}
          {playlist.trackCount ?? 0} song{(playlist.trackCount ?? 0) === 1 ? "" : "s"}
        </span>
      </Link>

    </div>
  );
}

export function PlaylistTile({ playlist }: { playlist: Playlist }) {
  return (
    <Link
      href={`/playlist/${playlist.id}`}
      className="group flex items-center gap-3 overflow-hidden rounded-lg bg-white/[0.07] pr-3 transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <span className="flex h-16 w-16 flex-none items-center justify-center bg-gradient-to-br from-surface to-black">
        {playlist.imageUrl ? (
          <CoverImage src={playlist.imageUrl} alt="" className="h-full w-full" sizes="64px" />
        ) : (
          <ListMusic className="h-6 w-6 text-secondary" aria-hidden="true" />
        )}
      </span>
      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white">
        {playlist.name}
      </span>
    </Link>
  );
}
