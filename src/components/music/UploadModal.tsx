"use client";

import { ImagePlus, Music, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Modal } from "@/components/ui/Modal";
import {
  AUDIO_MAX_BYTES,
  AUDIO_MIME_TYPES,
  IMAGE_MAX_BYTES,
  IMAGE_MIME_TYPES,
} from "@/lib/constants";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useCommunity } from "@/store/useCommunity";
import { usePlayer } from "@/store/usePlayer";
import { useUi } from "@/store/useUi";
import { formatTime } from "@/lib/utils";
import type { Track } from "@/types/music";

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${Math.round((bytes / (1024 * 1024)) * 10) / 10} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function extensionFor(file: File, fallback: string): string {
  const fromName = file.name.split(".").pop()?.toLowerCase();
  if (fromName && /^[a-z0-9]{2,5}$/.test(fromName)) return fromName;
  const fromType = file.type.split("/").pop()?.toLowerCase();
  return fromType || fallback;
}

export function UploadModal() {
  const open = useUi((state) => state.uploadModalOpen);
  const close = useUi((state) => state.closeUploadModal);
  const openAuthModal = useUi((state) => state.openAuthModal);
  const { user } = useAuth();
  const addCommunityTrack = useCommunity((state) => state.addTrack);
  const playTrack = usePlayer((state) => state.playTrack);

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusLabel, setStatusLabel] = useState<string | null>(null);

  const busy = statusLabel !== null;

  function handleClose() {
    setTitle("");
    setAuthor("");
    setAudioFile(null);
    setCoverFile(null);
    setDuration(0);
    setAudioError(null);
    setCoverError(null);
    setFormError(null);
    setStatusLabel(null);
    close();
  }

  // Read the duration locally so the catalog row is accurate before upload.
  useEffect(() => {
    if (!audioFile) return;
    const objectUrl = URL.createObjectURL(audioFile);
    const audio = new Audio();
    audio.preload = "metadata";
    audio.src = objectUrl;

    const handleLoaded = () => {
      const value = Math.round(Number.isFinite(audio.duration) ? audio.duration : 0);
      setDuration(value > 0 ? value : 0);
    };
    audio.addEventListener("loadedmetadata", handleLoaded);

    return () => {
      audio.removeEventListener("loadedmetadata", handleLoaded);
      audio.src = "";
      URL.revokeObjectURL(objectUrl);
    };
  }, [audioFile]);

  function handleAudioChange(file: File | null) {
    setAudioError(null);
    setFormError(null);
    if (!file) {
      setAudioFile(null);
      setDuration(0);
      return;
    }
    const typeOk =
      AUDIO_MIME_TYPES.includes(file.type) || file.name.toLowerCase().endsWith(".mp3");
    if (!typeOk) {
      setAudioError("Only MP3 audio files are supported.");
      setAudioFile(null);
      return;
    }
    if (file.size > AUDIO_MAX_BYTES) {
      setAudioError(`Audio files must be smaller than ${formatBytes(AUDIO_MAX_BYTES)}.`);
      setAudioFile(null);
      return;
    }
    setAudioFile(file);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, "").slice(0, 200));
    }
  }

  function handleCoverChange(file: File | null) {
    setCoverError(null);
    setFormError(null);
    if (!file) {
      setCoverFile(null);
      return;
    }
    const typeOk = IMAGE_MIME_TYPES.includes(file.type) || /\.(jpe?g|png|webp)$/i.test(file.name);
    if (!typeOk) {
      setCoverError("Cover art must be a JPG, PNG or WebP image.");
      setCoverFile(null);
      return;
    }
    if (file.size > IMAGE_MAX_BYTES) {
      setCoverError(`Cover art must be smaller than ${formatBytes(IMAGE_MAX_BYTES)}.`);
      setCoverFile(null);
      return;
    }
    setCoverFile(file);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (!user) {
      handleClose();
      openAuthModal("login");
      return;
    }
    const titleValue = title.trim();
    if (!titleValue) {
      setFormError("A song title is required.");
      return;
    }
    if (!audioFile) {
      setAudioError("Choose an MP3 file to upload.");
      return;
    }

    const client = getSupabaseBrowserClient();
    if (!client) {
      setFormError(
        "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
      );
      return;
    }

    let audioPath: string | null = null;
    let imagePath: string | null = null;

    try {
      setStatusLabel("Uploading audio…");
      audioPath = `${user.id}/${newId()}.${extensionFor(audioFile, "mp3")}`;
      const audioUpload = await client.storage.from("songs").upload(audioPath, audioFile, {
        contentType: audioFile.type || "audio/mpeg",
        cacheControl: "3600",
        upsert: false,
      });
      if (audioUpload.error) {
        throw new Error(`Audio upload failed: ${audioUpload.error.message}`);
      }
      const audioUrl = client.storage.from("songs").getPublicUrl(audioPath).data.publicUrl;

      let imageUrl: string | null = null;
      if (coverFile) {
        setStatusLabel("Uploading cover art…");
        imagePath = `${user.id}/${newId()}.${extensionFor(coverFile, "jpg")}`;
        const imageUpload = await client.storage.from("images").upload(imagePath, coverFile, {
          contentType: coverFile.type,
          cacheControl: "3600",
          upsert: false,
        });
        if (imageUpload.error) {
          throw new Error(`Cover upload failed: ${imageUpload.error.message}`);
        }
        imageUrl = client.storage.from("images").getPublicUrl(imagePath).data.publicUrl;
      }

      setStatusLabel("Saving song…");
      const inserted = await client
        .from("custom_songs")
        .insert({
          user_id: user.id,
          title: titleValue,
          author: author.trim() || null,
          audio_url: audioUrl,
          image_url: imageUrl,
          duration,
        })
        .select("id")
        .single<{ id: string }>();

      if (inserted.error || !inserted.data) {
        throw new Error(
          inserted.error?.message ?? "The song metadata could not be saved to the database.",
        );
      }

      const track: Track = {
        id: `custom:${inserted.data.id}`,
        title: titleValue,
        author: author.trim() || "Unknown artist",
        imageUrl: imageUrl ?? "",
        audioUrl,
        duration,
        source: "custom",
      };

      addCommunityTrack(track);
      playTrack(track, [track]);
      toast.success("Upload complete", {
        description: `${titleValue} is now live under Community Uploads.`,
      });
      setStatusLabel(null);
      handleClose();
    } catch (error) {
      // Roll back orphaned storage objects when the insert (or cover upload) fails.
      if (imagePath) await client.storage.from("images").remove([imagePath]);
      if (audioPath) await client.storage.from("songs").remove([audioPath]);
      setStatusLabel(null);
      setFormError(
        error instanceof Error ? error.message : "The upload failed. Please try again.",
      );
    }
  }

  return (
    <Modal
      open={open}
      onClose={busy ? () => undefined : handleClose}
      title="Upload music"
      description="Share an MP3 with the Soundify community."
      hideCloseButton={busy}
    >
      {!user ? (
        <div className="space-y-4 py-4 text-center">
          <Upload className="mx-auto h-10 w-10 text-muted" aria-hidden="true" />
          <p className="text-sm text-secondary">
            Sign in to upload your own tracks. Your files are stored in your own private folder in
            Supabase Storage.
          </p>
          <Button
            onClick={() => {
              close();
              openAuthModal("login");
            }}
          >
            Log in to upload
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="upload-title" className="text-sm font-medium text-white">
              Song title <span className="text-accent">*</span>
            </label>
            <input
              id="upload-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={200}
              required
              placeholder="Midnight signals"
              className="h-11 w-full rounded-lg border border-white/15 bg-black/40 px-3 text-sm text-white focus:border-white/40 focus:outline-none focus:ring-2 focus:ring-accent/60"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="upload-author" className="text-sm font-medium text-white">
              Artist name <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="upload-author"
              value={author}
              onChange={(event) => setAuthor(event.target.value)}
              maxLength={120}
              placeholder="Your artist name"
              className="h-11 w-full rounded-lg border border-white/15 bg-black/40 px-3 text-sm text-white focus:border-white/40 focus:outline-none focus:ring-2 focus:ring-accent/60"
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-sm font-medium text-white">
              MP3 file <span className="text-accent">*</span>
            </span>
            <label
              htmlFor="upload-audio"
              className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-white/20 bg-black/30 px-3 py-3 transition hover:border-white/40"
            >
              <Music className="h-5 w-5 flex-none text-accent" aria-hidden="true" />
              <span className="min-w-0 flex-1 text-sm">
                <span className="block truncate text-white">
                  {audioFile ? audioFile.name : "Choose an MP3 file"}
                </span>
                <span className="block text-xs text-secondary">
                  {audioFile
                    ? `${formatBytes(audioFile.size)}${duration ? ` · ${formatTime(duration)}` : ""}`
                    : `MP3 only · max ${formatBytes(AUDIO_MAX_BYTES)}`}
                </span>
              </span>
              <Upload className="h-4 w-4 flex-none text-secondary" aria-hidden="true" />
            </label>
            <input
              id="upload-audio"
              type="file"
              accept="audio/mpeg,.mp3"
              className="sr-only"
              onChange={(event) => handleAudioChange(event.target.files?.[0] ?? null)}
            />
            {audioError ? <p className="text-xs text-red-300">{audioError}</p> : null}
          </div>

          <div className="space-y-1.5">
            <span className="text-sm font-medium text-white">
              Cover art <span className="font-normal text-muted">(optional)</span>
            </span>
            <label
              htmlFor="upload-cover"
              className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-white/20 bg-black/30 px-3 py-3 transition hover:border-white/40"
            >
              <ImagePlus className="h-5 w-5 flex-none text-secondary" aria-hidden="true" />
              <span className="min-w-0 flex-1 text-sm">
                <span className="block truncate text-white">
                  {coverFile ? coverFile.name : "Choose a cover image"}
                </span>
                <span className="block text-xs text-secondary">
                  JPG, PNG or WebP · max {formatBytes(IMAGE_MAX_BYTES)}
                </span>
              </span>
            </label>
            <input
              id="upload-cover"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(event) => handleCoverChange(event.target.files?.[0] ?? null)}
            />
            {coverError ? <p className="text-xs text-red-300">{coverError}</p> : null}
          </div>

          {formError ? (
            <p
              role="alert"
              className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200"
            >
              {formError}
            </p>
          ) : null}

          <p className="text-xs leading-relaxed text-muted">
            Only upload music you own or have the rights to share. Files are stored in the public{" "}
            <code className="rounded bg-black/40 px-1">songs</code> bucket under your user id.
          </p>

          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" onClick={handleClose} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? (
                <>
                  <LoadingSpinner size="sm" className="text-black" />
                  {statusLabel}
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" aria-hidden="true" /> Upload
                </>
              )}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
