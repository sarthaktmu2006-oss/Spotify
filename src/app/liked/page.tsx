"use client";

import { Heart, Play, Search as SearchIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo } from "react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/AuthProvider";
import { TrackList } from "@/components/music/TrackList";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { TrackListSkeleton } from "@/components/ui/SkeletonLoader";
import { useLibrary } from "@/store/useLibrary";
import { usePlayer } from "@/store/usePlayer";
import { useUi } from "@/store/useUi";
import { formatLongDuration } from "@/lib/utils";
import type { Track } from "@/types/music";

export default function LikedSongsPage() {
  const { user, loading } = useAuth();
  const likedTracks = useLibrary((state) => state.likedTracks);
  const likedStatus = useLibrary((state) => state.likedStatus);
  const likedError = useLibrary((state) => state.likedError);
  const loadLiked = useLibrary((state) => state.loadLiked);
  const toggleLike = useLibrary((state) => state.toggleLike);
  const playQueue = usePlayer((state) => state.playQueue);
  const openAuthModal = useUi((state) => state.openAuthModal);

  useEffect(() => {
    if (!loading && !user) openAuthModal("login");
  }, [loading, user, openAuthModal]);

  const totalDuration = useMemo(
    () => likedTracks.reduce((sum, track) => sum + (track.duration ?? 0), 0),
    [likedTracks],
  );

  async function handleRemove(track: Track) {
    try {
      await toggleLike(track);
      toast.success("Removed from Liked Songs", { description: track.title });
    } catch (error) {
      toast.error("Could not update Liked Songs", {
        description: error instanceof Error ? error.message : "Please try again.",
      });
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 pb-6">
        <div className="h-48 animate-pulse rounded-xl bg-white/5 sm:h-56" />
        <TrackListSkeleton rows={8} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="py-10">
        <EmptyState
          icon={Heart}
          title="Liked Songs live in your account"
          description="Log in to see every song you have saved. Your likes sync across devices through Supabase."
          action={
            <Button onClick={() => openAuthModal("login")} size="md">
              Log in to continue
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-6">
      <header className="relative overflow-hidden rounded-xl bg-gradient-to-b from-indigo-700/80 via-purple-700/50 to-panel px-5 py-6 sm:px-8 sm:py-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
          <div className="flex h-28 w-28 flex-none items-center justify-center rounded-lg bg-gradient-to-br from-indigo-400 via-purple-500 to-pink-400 shadow-2xl sm:h-40 sm:w-40">
            <Heart className="h-12 w-12 fill-white text-white sm:h-16 sm:w-16" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-white/80">Playlist</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              Liked Songs
            </h1>
            <p className="mt-2 text-sm text-white/80">
              {user.email} · {likedTracks.length} song{likedTracks.length === 1 ? "" : "s"}
              {totalDuration > 0 ? ` · ${formatLongDuration(totalDuration)}` : ""}
            </p>
          </div>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          size="lg"
          onClick={() => playQueue(likedTracks, 0)}
          disabled={likedTracks.length === 0}
          aria-label="Play all liked songs"
        >
          <Play className="h-5 w-5 fill-current" strokeWidth={0} aria-hidden="true" />
          Play all
        </Button>
        <Link
          href="/search"
          className="inline-flex h-12 items-center gap-2 rounded-full border border-white/20 px-5 text-sm font-semibold text-white transition hover:border-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <SearchIcon className="h-4 w-4" aria-hidden="true" />
          Find more songs
        </Link>
      </div>

      {likedStatus === "error" ? (
        <ErrorState
          title="Liked Songs could not be loaded"
          message={likedError ?? "Please try again."}
          onRetry={() => void loadLiked(true)}
        />
      ) : likedStatus === "loading" && likedTracks.length === 0 ? (
        <TrackListSkeleton rows={8} />
      ) : likedTracks.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Songs you like will appear here"
          description="Tap the heart on any track to save it to your Liked Songs."
          action={
            <Link
              href="/search"
              className="inline-flex h-10 items-center rounded-full bg-white px-4 text-sm font-semibold text-black transition hover:scale-105"
            >
              Find songs
            </Link>
          }
        />
      ) : (
        <TrackList
          tracks={likedTracks}
          onRemoveTrack={handleRemove}
          removeLabel="Remove from Liked Songs"
          ariaLabel="Liked songs"
        />
      )}
    </div>
  );
}
