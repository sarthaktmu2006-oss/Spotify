"use client";

import { Globe, Lock, Pencil, Play, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/AuthProvider";
import { TrackList } from "@/components/music/TrackList";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Modal } from "@/components/ui/Modal";
import { TrackListSkeleton } from "@/components/ui/SkeletonLoader";
import { fetchPlaylistById, fetchPlaylistTracks } from "@/lib/data";
import { useLibrary, type LoadStatus } from "@/store/useLibrary";
import { usePlayer } from "@/store/usePlayer";
import { formatLongDuration, initials } from "@/lib/utils";
import type { Playlist, PlaylistTrack, Track } from "@/types/music";

interface PlaylistData {
  id: string;
  playlist: Playlist;
  tracks: PlaylistTrack[];
}

interface PlaylistFailure {
  id: string;
  message: string;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function PlaylistPage() {
  const params = useParams<{ id: string | string[] }>();
  const playlistId = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const router = useRouter();
  const { user } = useAuth();
  const playQueue = usePlayer((state) => state.playQueue);
  const updatePlaylistInStore = useLibrary((state) => state.updatePlaylist);
  const deletePlaylistInStore = useLibrary((state) => state.deletePlaylist);
  const removeTrackFromPlaylist = useLibrary((state) => state.removeTrackFromPlaylist);

  const [data, setData] = useState<PlaylistData | null>(null);
  const [failure, setFailure] = useState<PlaylistFailure | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const validId = Boolean(playlistId && UUID_PATTERN.test(playlistId));

  useEffect(() => {
    if (!playlistId || !UUID_PATTERN.test(playlistId)) return;
    const id = playlistId;
    let active = true;

    Promise.all([fetchPlaylistById(id), fetchPlaylistTracks(id)])
      .then(([playlist, tracks]) => {
        if (active) {
          setData({ id, playlist, tracks });
          setFailure(null);
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        setData(null);
        setFailure({
          id,
          message: error instanceof Error ? error.message : "This playlist could not be loaded.",
        });
      });

    return () => {
      active = false;
    };
  }, [playlistId, refreshToken]);

  const current = data?.id === playlistId ? data : null;
  const error = !validId
    ? "This playlist does not exist. The link may be incomplete."
    : failure?.id === playlistId
      ? failure.message
      : null;
  const status: LoadStatus = error ? "error" : current ? "ready" : "loading";
  const playlist = current?.playlist ?? null;
  const tracks = current?.tracks ?? [];
  const isOwner = Boolean(user && playlist && playlist.userId === user.id);
  const totalDuration = tracks.reduce((sum, track) => sum + (track.duration ?? 0), 0);

  function openEditDialog() {
    if (!playlist) return;
    setName(playlist.name);
    setDescription(playlist.description ?? "");
    setIsPublic(playlist.isPublic);
    setEditOpen(true);
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!playlist) return;
    if (!name.trim()) {
      toast.error("Playlist name cannot be empty");
      return;
    }
    setSaving(true);
    try {
      const updated = await updatePlaylistInStore(playlist.id, { name, description, isPublic });
      setData((previous) =>
        previous
          ? {
              ...previous,
              playlist: {
                ...previous.playlist,
                name: updated.name,
                description: updated.description,
                isPublic: updated.isPublic,
              },
            }
          : previous,
      );
      toast.success("Playlist updated");
      setEditOpen(false);
    } catch (err) {
      toast.error("Could not update the playlist", {
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!playlist) return;
    try {
      await deletePlaylistInStore(playlist.id);
      toast.success("Playlist deleted", { description: playlist.name });
      router.push("/library");
    } catch (err) {
      toast.error("Could not delete the playlist", {
        description: err instanceof Error ? err.message : "Please try again.",
      });
    }
  }

  async function handleRemoveTrack(track: Track) {
    if (!playlist) return;
    setRemovingId(track.id);
    try {
      await removeTrackFromPlaylist(playlist.id, track.id);
      setData((previous) =>
        previous
          ? { ...previous, tracks: previous.tracks.filter((item) => item.id !== track.id) }
          : previous,
      );
      toast.success("Removed from playlist", { description: track.title });
    } catch (err) {
      toast.error("Could not remove the song", {
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setRemovingId(null);
    }
  }

  if (status === "loading") {
    return (
      <div className="space-y-6 pb-6">
        <div className="h-48 animate-pulse rounded-xl bg-white/5 sm:h-56" />
        <TrackListSkeleton rows={8} />
      </div>
    );
  }

  if (status === "error" || !playlist) {
    return (
      <div className="space-y-4 py-8">
        <ErrorState
          title="Playlist unavailable"
          message={error ?? "This playlist does not exist or is private."}
          onRetry={() => setRefreshToken((token) => token + 1)}
        />
        <div className="text-center">
          <Link
            href="/library"
            className="text-sm font-semibold text-secondary underline decoration-white/30 underline-offset-2 transition hover:text-white"
          >
            Back to your library
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-6">
      <header className="relative overflow-hidden rounded-xl bg-gradient-to-b from-[#3a3a3a]/90 via-elevated to-panel px-5 py-6 sm:px-8 sm:py-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
          <div className="flex h-28 w-28 flex-none items-center justify-center rounded-lg bg-gradient-to-br from-surface via-elevated to-black text-3xl font-black text-white/70 shadow-2xl sm:h-40 sm:w-40">
            {initials(playlist.name)}
          </div>
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/80">
              {playlist.isPublic ? (
                <>
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" /> Public playlist
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Private playlist
                </>
              )}
            </p>
            <h1 className="mt-1 break-words text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              {playlist.name}
            </h1>
            {playlist.description ? (
              <p className="mt-2 max-w-2xl text-sm text-white/80">{playlist.description}</p>
            ) : null}
            <p className="mt-2 text-sm text-white/70">
              {isOwner ? "You" : "A Soundify listener"} · {tracks.length} song
              {tracks.length === 1 ? "" : "s"}
              {totalDuration > 0 ? ` · ${formatLongDuration(totalDuration)}` : ""}
            </p>
          </div>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="lg"
          onClick={() => playQueue(tracks)}
          disabled={tracks.length === 0}
          aria-label="Play playlist"
        >
          <Play className="h-5 w-5 fill-current" strokeWidth={0} aria-hidden="true" />
          Play
        </Button>
        {isOwner ? (
          <>
            <Button variant="outline" onClick={openEditDialog}>
              <Pencil className="h-4 w-4" aria-hidden="true" /> Edit details
            </Button>
            <Link
              href="/search"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-white/25 px-4 text-sm font-semibold text-white transition hover:border-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Plus className="h-4 w-4" aria-hidden="true" /> Add songs
            </Link>
            <Button variant="danger" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
            </Button>
          </>
        ) : null}
      </div>

      {removingId ? (
        <p className="flex items-center gap-2 text-xs text-secondary">
          <LoadingSpinner size="sm" /> Updating playlist…
        </p>
      ) : null}

      {tracks.length === 0 ? (
        <EmptyState
          title="This playlist is empty"
          description={
            isOwner
              ? "Search for songs or your own uploads and add them with the track menu."
              : "The owner has not added any songs yet."
          }
          action={
            isOwner ? (
              <Link href="/search">
                <Button>Find songs</Button>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <TrackList
          tracks={tracks}
          onRemoveTrack={isOwner ? handleRemoveTrack : undefined}
          removeLabel="Remove from playlist"
          ariaLabel={`Tracks in ${playlist.name}`}
        />
      )}

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit playlist"
        description="Update the name, description and visibility."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="edit-playlist-form" disabled={saving}>
              {saving ? <LoadingSpinner size="sm" className="text-black" /> : "Save changes"}
            </Button>
          </div>
        }
      >
        <form id="edit-playlist-form" onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="edit-name" className="text-sm font-medium text-white">
              Name
            </label>
            <input
              id="edit-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={120}
              required
              className="h-11 w-full rounded-lg border border-white/15 bg-black/40 px-3 text-sm text-white focus:border-white/40 focus:outline-none focus:ring-2 focus:ring-accent/60"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="edit-description" className="text-sm font-medium text-white">
              Description
            </label>
            <textarea
              id="edit-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              maxLength={500}
              className="w-full resize-none rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white focus:border-white/40 focus:outline-none focus:ring-2 focus:ring-accent/60"
            />
          </div>
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-white/10 bg-black/25 p-3">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(event) => setIsPublic(event.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#1ed760]"
            />
            <span className="text-sm">
              <span className="font-medium text-white">Public playlist</span>
              <span className="mt-0.5 block text-xs text-secondary">
                Anyone with the link can listen, but only you can edit.
              </span>
            </span>
          </label>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete playlist?"
        description={`“${playlist.name}” and its ${tracks.length} song${
          tracks.length === 1 ? "" : "s"
        } will be removed permanently.`}
        confirmLabel="Delete playlist"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
