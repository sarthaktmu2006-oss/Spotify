"use client";

import { Heart, Library, ListMusic, Music2, Plus, Upload } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { useAuth } from "@/components/auth/AuthProvider";
import { PlaylistCard } from "@/components/music/PlaylistCard";
import { TrackList } from "@/components/music/TrackList";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { TrackListSkeleton } from "@/components/ui/SkeletonLoader";
import { fetchUserUploads } from "@/lib/data";
import { useCommunity } from "@/store/useCommunity";
import { useLibrary, type LoadStatus } from "@/store/useLibrary";
import { usePlayer } from "@/store/usePlayer";
import { useUi } from "@/store/useUi";
import type { Track } from "@/types/music";

interface UploadsOutcome {
  key: string;
  tracks: Track[];
  error: string | null;
}

export default function LibraryPage() {
  const { user, loading } = useAuth();
  const playlists = useLibrary((state) => state.playlists);
  const playlistsStatus = useLibrary((state) => state.playlistsStatus);
  const playlistsError = useLibrary((state) => state.playlistsError);
  const loadPlaylists = useLibrary((state) => state.loadPlaylists);
  const likedCount = useLibrary((state) => state.likedTracks.length);
  const openCreatePlaylist = useUi((state) => state.openCreatePlaylist);
  const openUploadModal = useUi((state) => state.openUploadModal);
  const openAuthModal = useUi((state) => state.openAuthModal);
  const playQueue = usePlayer((state) => state.playQueue);
  const uploadVersion = useCommunity((state) => state.version);

  const [uploadsOutcome, setUploadsOutcome] = useState<UploadsOutcome | null>(null);
  const [uploadsRetry, setUploadsRetry] = useState(0);

  const uploadsKey = user ? `${user.id}|${uploadVersion}|${uploadsRetry}` : null;
  const userId = user?.id;

  useEffect(() => {
    if (!userId || !uploadsKey) return;
    let active = true;

    fetchUserUploads(userId)
      .then((tracks) => {
        if (active) setUploadsOutcome({ key: uploadsKey, tracks, error: null });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setUploadsOutcome({
          key: uploadsKey,
          tracks: [],
          error: error instanceof Error ? error.message : "Your uploads could not be loaded.",
        });
      });

    return () => {
      active = false;
    };
  }, [userId, uploadsKey]);

  const uploadsMatch = uploadsOutcome?.key === uploadsKey ? uploadsOutcome : null;
  const uploads = uploadsMatch?.tracks ?? [];
  const uploadsError = uploadsMatch?.error ?? null;
  const uploadsStatus: LoadStatus = !user ? "idle" : uploadsMatch ? (uploadsMatch.error ? "error" : "ready") : "loading";

  if (loading) {
    return (
      <div className="space-y-6 pb-6">
        <div className="h-10 w-48 animate-pulse rounded bg-white/10" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="h-56 animate-pulse rounded-xl bg-white/5" />
          ))}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="py-10">
        <EmptyState
          icon={Library}
          title="Your library is waiting"
          description="Log in to keep your playlists, liked songs and uploads in one place."
          action={
            <Button onClick={() => openAuthModal("login")}>Log in to Soundify</Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Your Library
          </h1>
          <p className="mt-1 text-sm text-secondary">
            {playlists.length} playlist{playlists.length === 1 ? "" : "s"} · {likedCount} liked song
            {likedCount === 1 ? "" : "s"} · {uploads.length} upload{uploads.length === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={openCreatePlaylist}>
            <Plus className="h-4 w-4" aria-hidden="true" /> New playlist
          </Button>
          <Button size="sm" onClick={openUploadModal}>
            <Upload className="h-4 w-4" aria-hidden="true" /> Upload
          </Button>
        </div>
      </header>

      <section className="space-y-3" aria-labelledby="library-liked">
        <h2 id="library-liked" className="text-lg font-bold text-white">
          Saved music
        </h2>
        <Link
          href="/liked"
          className="flex items-center gap-3 rounded-lg bg-white/[0.06] p-3 transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span className="flex h-12 w-12 flex-none items-center justify-center rounded-md bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-400">
            <Heart className="h-5 w-5 fill-white text-white" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-white">Liked Songs</span>
            <span className="block truncate text-xs text-secondary">
              Playlist · {likedCount} song{likedCount === 1 ? "" : "s"}
            </span>
          </span>
        </Link>
      </section>

      <section className="space-y-3" aria-labelledby="library-playlists">
        <h2 id="library-playlists" className="text-lg font-bold text-white">
          Playlists
        </h2>

        {playlistsStatus === "error" ? (
          <ErrorState
            title="Playlists could not be loaded"
            message={playlistsError ?? "Please try again."}
            onRetry={() => void loadPlaylists(true)}
          />
        ) : playlistsStatus === "loading" && playlists.length === 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="h-56 animate-pulse rounded-xl bg-white/5" />
            ))}
          </div>
        ) : playlists.length === 0 ? (
          <EmptyState
            icon={ListMusic}
            title="No playlists yet"
            description="Create a playlist to collect tracks from the catalog and your own uploads."
            action={<Button onClick={openCreatePlaylist}>Create playlist</Button>}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {playlists.map((playlist) => (
              <PlaylistCard key={playlist.id} playlist={playlist} />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3" aria-labelledby="library-uploads">
        <div className="flex items-center justify-between gap-3">
          <h2 id="library-uploads" className="text-lg font-bold text-white">
            Your uploads
          </h2>
          {uploads.length > 0 ? (
            <Button variant="ghost" size="sm" onClick={() => playQueue(uploads)}>
              Play all
            </Button>
          ) : null}
        </div>

        {uploadsStatus === "error" ? (
          <ErrorState
            title="Uploads could not be loaded"
            message={uploadsError ?? "Please try again."}
            onRetry={() => setUploadsRetry((count) => count + 1)}
          />
        ) : uploadsStatus === "loading" && uploads.length === 0 ? (
          <TrackListSkeleton rows={3} />
        ) : uploads.length === 0 ? (
          <EmptyState
            icon={Music2}
            title="You have not uploaded any music yet"
            description="Upload an MP3 to share it with everyone browsing Soundify."
            action={<Button onClick={openUploadModal}>Upload music</Button>}
          />
        ) : (
          <TrackList tracks={uploads} ariaLabel="Your uploads" />
        )}
      </section>
    </div>
  );
}
