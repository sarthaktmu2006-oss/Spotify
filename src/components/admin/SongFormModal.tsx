"use client";

import { ImagePlus, Music, Trash2, Upload } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { CoverImage } from "@/components/ui/CoverImage";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Modal } from "@/components/ui/Modal";
import {
  AUDIO_MAX_BYTES,
  AUDIO_MIME_TYPES,
  IMAGE_MAX_BYTES,
  IMAGE_MIME_TYPES,
} from "@/lib/constants";
import { createSong, updateSong } from "@/lib/data";
import {
  buildStoragePath,
  formatBytes,
  readAudioDuration,
  removePublicFiles,
  storagePathFromPublicUrl,
  uploadPublicFile,
} from "@/lib/storage";
import {
  CURRENT_YEAR,
  EMPTY_SONG_FORM,
  SONG_GENRE_OPTIONS,
  songFormFrom,
  validateSongForm,
  type SongFormErrors,
  type SongFormValues,
} from "@/lib/song-form";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { CatalogueSong } from "@/types/music";

interface SongFormModalProps {
  open: boolean;
  /** `null` creates a new song, a row edits it. */
  song: CatalogueSong | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

interface SongFormDialogProps {
  song: CatalogueSong | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

function initialValues(song: CatalogueSong | null): SongFormValues {
  return song
    ? songFormFrom(song)
    : { ...EMPTY_SONG_FORM, releaseYear: String(CURRENT_YEAR) };
}

const inputClass =
  "h-11 w-full rounded-lg border border-white/15 bg-black/40 px-3 text-sm text-white placeholder:text-muted focus:border-white/40 focus:outline-none focus:ring-2 focus:ring-accent/60";

const labelClass = "text-sm font-medium text-white";

function fieldError(errors: SongFormErrors, field: keyof SongFormValues): string | null {
  return errors[field] ?? null;
}

/**
 * The dialog is mounted only while it is open, so unmounting is what resets the
 * form — no state-syncing effect is needed when switching between songs.
 */
export function SongFormModal({ open, song, onClose, onSaved }: SongFormModalProps) {
  if (!open) return null;
  return <SongFormDialog key={song?.dbId ?? "new"} song={song} onClose={onClose} onSaved={onSaved} />;
}

function SongFormDialog({ song, onClose, onSaved }: SongFormDialogProps) {
  const { user } = useAuth();

  const [values, setValues] = useState<SongFormValues>(() => initialValues(song));
  const [errors, setErrors] = useState<SongFormErrors>({});
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [removeCover, setRemoveCover] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusLabel, setStatusLabel] = useState<string | null>(null);

  const busy = statusLabel !== null;
  const editing = Boolean(song);
  const existingCover = coverFile ? null : removeCover ? null : (song?.imageUrl ?? null);

  function update<K extends keyof SongFormValues>(field: K, value: SongFormValues[K]) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  }

  function handleAudioChange(file: File | null) {
    setAudioError(null);
    setFormError(null);
    if (!file) {
      setAudioFile(null);
      return;
    }
    const validType = AUDIO_MIME_TYPES.includes(file.type) || /\.(mp3|mpeg|mpeg3)$/i.test(file.name);
    if (!validType) {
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
    if (!values.title.trim()) {
      update("title", file.name.replace(/\.[^.]+$/, "").slice(0, 200));
    }
  }

  function handleCoverChange(file: File | null) {
    setCoverError(null);
    setFormError(null);
    if (!file) {
      setCoverFile(null);
      return;
    }
    const validType = IMAGE_MIME_TYPES.includes(file.type) || /\.(jpe?g|png|webp)$/i.test(file.name);
    if (!validType) {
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
    setRemoveCover(false);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (!user) {
      setFormError("Sign in again to manage the catalogue.");
      return;
    }

    const validation = validateSongForm(values);
    if (!validation.ok) {
      setErrors(validation.errors);
      setFormError("Fix the highlighted fields and try again.");
      return;
    }
    if (!editing && !audioFile) {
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
      let audioUrl = song?.audioUrl ?? "";
      let imageUrl = removeCover ? null : (song?.imageUrl ?? null);
      let duration = song?.duration ?? 0;

      if (audioFile) {
        setStatusLabel("Uploading audio…");
        audioPath = buildStoragePath(user.id, audioFile, "mp3");
        audioUrl = await uploadPublicFile(client, "songs", audioPath, audioFile);
        duration = await readAudioDuration(audioFile);
      }

      if (coverFile) {
        setStatusLabel("Uploading cover art…");
        imagePath = buildStoragePath(user.id, coverFile, "jpg");
        imageUrl = await uploadPublicFile(client, "images", imagePath, coverFile);
      }

      setStatusLabel(editing ? "Saving changes…" : "Publishing song…");
      const payload = { ...validation.data, audioUrl, imageUrl, duration };

      if (song) {
        await updateSong(song.dbId, payload);
      } else {
        await createSong(payload);
      }

      // Only drop the previous media once the row is safely updated.
      if (song && (audioFile || coverFile || removeCover)) {
        await removePublicFiles(client, "songs", [
          audioFile ? storagePathFromPublicUrl(song.audioUrl, "songs") : null,
        ]);
        await removePublicFiles(client, "images", [
          coverFile || removeCover ? storagePathFromPublicUrl(song.imageUrl, "images") : null,
        ]);
      }

      toast.success(editing ? "Song updated" : "Song published", {
        description: `${validation.data.title} is live in the Soundify catalogue.`,
      });
      setStatusLabel(null);
      onSaved(editing ? "updated" : "created");
      onClose();
    } catch (error) {
      // Never leave orphaned media behind when the database write fails.
      if (imagePath) await removePublicFiles(client, "images", [imagePath]);
      if (audioPath) await removePublicFiles(client, "songs", [audioPath]);
      setStatusLabel(null);
      setFormError(
        error instanceof Error ? error.message : "The song could not be saved. Please try again.",
      );
    }
  }

  return (
    <Modal
      open
      onClose={busy ? () => undefined : onClose}
      title={editing ? "Edit song" : "Upload a new song"}
      description={
        editing
          ? "Update the metadata or replace the audio and cover files."
          : "The song is published to the catalogue as soon as you save it."
      }
      hideCloseButton={busy}
      className="sm:max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="song-title" className={labelClass}>
              Song title <span className="text-accent">*</span>
            </label>
            <input
              id="song-title"
              value={values.title}
              onChange={(event) => update("title", event.target.value)}
              maxLength={200}
              required
              placeholder="Midnight signals"
              className={inputClass}
            />
            {fieldError(errors, "title") ? (
              <p className="text-xs text-red-300">{fieldError(errors, "title")}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="song-author" className={labelClass}>
              Artist name
            </label>
            <input
              id="song-author"
              value={values.author}
              onChange={(event) => update("author", event.target.value)}
              maxLength={120}
              placeholder="Artist or band"
              className={inputClass}
            />
            {fieldError(errors, "author") ? (
              <p className="text-xs text-red-300">{fieldError(errors, "author")}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="song-album" className={labelClass}>
              Album
            </label>
            <input
              id="song-album"
              value={values.album}
              onChange={(event) => update("album", event.target.value)}
              maxLength={160}
              placeholder="Album or single name"
              className={inputClass}
            />
            {fieldError(errors, "album") ? (
              <p className="text-xs text-red-300">{fieldError(errors, "album")}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="song-release-year" className={labelClass}>
              Release year
            </label>
            <input
              id="song-release-year"
              value={values.releaseYear}
              onChange={(event) => update("releaseYear", event.target.value.replace(/[^\d]/g, ""))}
              inputMode="numeric"
              maxLength={4}
              placeholder={String(CURRENT_YEAR)}
              className={inputClass}
            />
            {fieldError(errors, "releaseYear") ? (
              <p className="text-xs text-red-300">{fieldError(errors, "releaseYear")}</p>
            ) : null}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label htmlFor="song-genre" className={labelClass}>
              Genre
            </label>
            <input
              id="song-genre"
              value={values.genre}
              onChange={(event) => update("genre", event.target.value)}
              list="song-genre-options"
              maxLength={40}
              placeholder="Pick one or type your own"
              className={inputClass}
            />
            <datalist id="song-genre-options">
              {SONG_GENRE_OPTIONS.map((genre) => (
                <option key={genre} value={genre} />
              ))}
            </datalist>
            {fieldError(errors, "genre") ? (
              <p className="text-xs text-red-300">{fieldError(errors, "genre")}</p>
            ) : null}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label htmlFor="song-description" className={labelClass}>
              Description <span className="font-normal text-muted">(optional)</span>
            </label>
            <textarea
              id="song-description"
              value={values.description}
              onChange={(event) => update("description", event.target.value)}
              maxLength={2000}
              rows={3}
              placeholder="A line or two about the track, credits or recording notes."
              className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white placeholder:text-muted focus:border-white/40 focus:outline-none focus:ring-2 focus:ring-accent/60"
            />
            {fieldError(errors, "description") ? (
              <p className="text-xs text-red-300">{fieldError(errors, "description")}</p>
            ) : null}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className={labelClass}>
            Audio file {editing ? <span className="font-normal text-muted">(replace)</span> : <span className="text-accent">*</span>}
          </span>
          <label
            htmlFor="song-audio"
            className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-white/20 bg-black/30 px-3 py-3 transition hover:border-white/40"
          >
            <Music className="h-5 w-5 flex-none text-accent" aria-hidden="true" />
            <span className="min-w-0 flex-1 text-sm">
              <span className="block truncate text-white">
                {audioFile
                  ? audioFile.name
                  : editing
                    ? "Keep the current audio file"
                    : "Choose an MP3 file"}
              </span>
              <span className="block text-xs text-secondary">
                {audioFile
                  ? formatBytes(audioFile.size)
                  : `MP3 only · max ${formatBytes(AUDIO_MAX_BYTES)}`}
              </span>
            </span>
            <Upload className="h-4 w-4 flex-none text-secondary" aria-hidden="true" />
          </label>
          <input
            id="song-audio"
            type="file"
            accept="audio/mpeg,.mp3"
            className="sr-only"
            onChange={(event) => handleAudioChange(event.target.files?.[0] ?? null)}
          />
          {audioError ? <p className="text-xs text-red-300">{audioError}</p> : null}
        </div>

        <div className="space-y-1.5">
          <span className={labelClass}>
            Cover art {editing ? <span className="font-normal text-muted">(replace)</span> : null}
          </span>
          <div className="flex items-center gap-3">
            {existingCover ? (
              <CoverImage src={existingCover} alt="" className="h-14 w-14 flex-none rounded-lg" />
            ) : null}
            <label
              htmlFor="song-cover"
              className="flex flex-1 cursor-pointer items-center gap-3 rounded-lg border border-dashed border-white/20 bg-black/30 px-3 py-3 transition hover:border-white/40"
            >
              <ImagePlus className="h-5 w-5 flex-none text-secondary" aria-hidden="true" />
              <span className="min-w-0 flex-1 text-sm">
                <span className="block truncate text-white">
                  {coverFile
                    ? coverFile.name
                    : existingCover
                      ? "Keep the current cover"
                      : "Choose a cover image"}
                </span>
                <span className="block text-xs text-secondary">
                  JPG, PNG or WebP · max {formatBytes(IMAGE_MAX_BYTES)}
                </span>
              </span>
            </label>
            {existingCover ? (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Remove cover art"
                onClick={() => {
                  setCoverFile(null);
                  setRemoveCover(true);
                }}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </Button>
            ) : null}
          </div>
          <input
            id="song-cover"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(event) => handleCoverChange(event.target.files?.[0] ?? null)}
          />
          {coverError ? <p className="text-xs text-red-300">{coverError}</p> : null}
          {removeCover && existingCover === null ? (
            <p className="text-xs text-secondary">The cover will be removed when you save.</p>
          ) : null}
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
          Only upload music you own or have the rights to publish. Audio is stored in the public{" "}
          <code className="rounded bg-black/40 px-1">songs</code> bucket and artwork in{" "}
          <code className="rounded bg-black/40 px-1">images</code>.
        </p>

        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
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
                <Upload className="h-4 w-4" aria-hidden="true" />
                {editing ? "Save changes" : "Publish song"}
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
