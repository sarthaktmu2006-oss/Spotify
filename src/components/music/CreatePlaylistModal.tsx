"use client";

import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Modal } from "@/components/ui/Modal";
import { useLibrary } from "@/store/useLibrary";
import { useUi } from "@/store/useUi";

const playlistSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Playlist name is required")
    .max(120, "Playlist name must be 120 characters or fewer"),
  description: z.string().trim().max(500, "Description must be 500 characters or fewer").optional(),
});

export function CreatePlaylistModal() {
  const open = useUi((state) => state.createPlaylistOpen);
  const close = useUi((state) => state.closeCreatePlaylist);
  const openAuthModal = useUi((state) => state.openAuthModal);
  const { user } = useAuth();
  const createPlaylist = useLibrary((state) => state.createPlaylist);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function handleClose() {
    setName("");
    setDescription("");
    setIsPublic(false);
    setError(null);
    setPending(false);
    close();
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!user) {
      close();
      openAuthModal("login");
      return;
    }

    const parsed = playlistSchema.safeParse({ name, description });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check the playlist details.");
      return;
    }

    setPending(true);
    try {
      await createPlaylist({
        name: parsed.data.name,
        description: parsed.data.description ?? null,
        isPublic,
      });
      toast.success("Playlist created", { description: parsed.data.name });
      close();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The playlist could not be created.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Create playlist"
      description="Give it a name and decide who can listen."
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={handleClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" form="create-playlist-form" disabled={pending}>
            {pending ? <LoadingSpinner size="sm" className="text-black" /> : "Create"}
          </Button>
        </div>
      }
    >
      <form id="create-playlist-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="playlist-name" className="text-sm font-medium text-white">
            Name
          </label>
          <input
            id="playlist-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={120}
            required
            placeholder="Late night drive"
            className="h-11 w-full rounded-lg border border-white/15 bg-black/40 px-3 text-sm text-white focus:border-white/40 focus:outline-none focus:ring-2 focus:ring-accent/60"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="playlist-description" className="text-sm font-medium text-white">
            Description <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea
            id="playlist-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            maxLength={500}
            placeholder="What is this playlist about?"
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
            <span className="font-medium text-white">Make playlist public</span>
            <span className="mt-0.5 block text-xs text-secondary">
              Anyone with the link can listen. You stay the only one who can edit it.
            </span>
          </span>
        </label>

        {error ? (
          <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
