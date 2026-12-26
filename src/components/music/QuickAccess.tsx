"use client";

import { Heart, ListMusic, Plus } from "lucide-react";
import Link from "next/link";

import { useAuth } from "@/components/auth/AuthProvider";
import { PlaylistTile } from "@/components/music/PlaylistCard";
import { useLibrary } from "@/store/useLibrary";
import { useUi } from "@/store/useUi";

export function QuickAccess() {
  const { user } = useAuth();
  const likedCount = useLibrary((state) => state.likedTracks.length);
  const playlists = useLibrary((state) => state.playlists);
  const playlistsStatus = useLibrary((state) => state.playlistsStatus);
  const openCreatePlaylist = useUi((state) => state.openCreatePlaylist);
  const openAuthModal = useUi((state) => state.openAuthModal);

  const recentPlaylists = playlists.slice(0, 5);

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
      <Link
        href="/liked"
        className="group flex items-center gap-3 overflow-hidden rounded-lg bg-gradient-to-r from-indigo-600/90 to-purple-500/70 pr-3 transition hover:from-indigo-500 hover:to-purple-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <span className="flex h-16 w-16 flex-none items-center justify-center bg-black/25">
          <Heart className="h-6 w-6 fill-white text-white" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold text-white">Liked Songs</span>
          <span className="block truncate text-xs text-white/80">
            {user ? `${likedCount} song${likedCount === 1 ? "" : "s"}` : "Sign in to sync"}
          </span>
        </span>
      </Link>

      {recentPlaylists.map((playlist) => (
        <PlaylistTile key={playlist.id} playlist={playlist} />
      ))}

      {user && playlistsStatus !== "loading"
        ? recentPlaylists.length < 2 && (
            <button
              type="button"
              onClick={openCreatePlaylist}
              className="flex items-center gap-3 overflow-hidden rounded-lg border border-dashed border-white/15 pr-3 text-left transition hover:border-white/30 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span className="flex h-16 w-16 flex-none items-center justify-center bg-white/5 text-secondary">
                <Plus className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1 text-sm font-semibold text-white">
                Create your first playlist
              </span>
            </button>
          )
        : null}

      {!user ? (
        <button
          type="button"
          onClick={() => openAuthModal("login")}
          className="flex items-center gap-3 overflow-hidden rounded-lg bg-white/[0.06] pr-3 text-left transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span className="flex h-16 w-16 flex-none items-center justify-center bg-white/5 text-secondary">
            <ListMusic className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-white">
              Log in to build playlists
            </span>
            <span className="block truncate text-xs text-secondary">Free account, instant access</span>
          </span>
        </button>
      ) : null}
    </div>
  );
}
