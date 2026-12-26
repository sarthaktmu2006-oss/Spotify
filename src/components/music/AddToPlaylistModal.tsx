"use client";

import { ListMusic, Loader2, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useLibrary } from "@/store/useLibrary";
import { useUi } from "@/store/useUi";

export function AddToPlaylistModal() {
  const track = useUi((state) => state.addToPlaylistTrack);
  const close = useUi((state) => state.closeAddToPlaylist);
  const openCreatePlaylist = useUi((state) => state.openCreatePlaylist);
  const openAuthModal = useUi((state) => state.openAuthModal);
  const { user } = useAuth();
  const playlists = useLibrary((state) => state.playlists);
  const loadPlaylists = useLibrary((state) => state.loadPlaylists);
  const addTrackToPlaylist = useLibrary((state) => state.addTrackToPlaylist);
  const [pendingId, setPendingId] = useState<string | null>(null);

  useEffect(() => {
    if (!track) return;
    if (!user) {
      close();
      openAuthModal("login");
      return;
    }
    void loadPlaylists();
  }, [track, user, close, openAuthModal, loadPlaylists]);

  if (!track) return null;

  async function handleAdd(playlistId: string) {
    if (!track) return;
    setPendingId(playlistId);
    try {
      await addTrackToPlaylist(playlistId, track);
      toast.success("Added to playlist", { description: track.title });
      close();
    } catch (error) {
      toast.error("Could not add the song", {
        description: error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setPendingId(null);
    }
  }

  return (
    <Modal
      open={Boolean(track)}
      onClose={close}
      title="Add to playlist"
      description={track.title}
      footer={
        <Button variant="ghost" size="sm" onClick={openCreatePlaylist} className="w-full">
          <Plus className="h-4 w-4" aria-hidden="true" /> New playlist
        </Button>
      }
    >
      {playlists.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-white/10 px-4 py-10 text-center">
          <ListMusic className="h-8 w-8 text-muted" aria-hidden="true" />
          <p className="text-sm text-secondary">
            You do not have any playlists yet. Create one to start collecting songs.
          </p>
          <Button
            size="sm"
            onClick={() => {
              close();
              openCreatePlaylist();
            }}
          >
            Create playlist
          </Button>
        </div>
      ) : (
        <ul className="space-y-1">
          {playlists.map((playlist) => (
            <li key={playlist.id}>
              <button
                type="button"
                onClick={() => handleAdd(playlist.id)}
                disabled={pendingId !== null}
                className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60"
              >
                <span className="flex h-10 w-10 flex-none items-center justify-center rounded bg-surface text-secondary">
                  <ListMusic className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-white">
                    {playlist.name}
                  </span>
                  <span className="block truncate text-xs text-secondary">
                    {playlist.trackCount ?? 0} song{(playlist.trackCount ?? 0) === 1 ? "" : "s"}
                  </span>
                </span>
                {pendingId === playlist.id ? (
                  <Loader2 className="h-4 w-4 animate-spin text-accent" aria-hidden="true" />
                ) : (
                  <Plus className="h-4 w-4 text-secondary" aria-hidden="true" />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
