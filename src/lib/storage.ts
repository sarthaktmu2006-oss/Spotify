"use client";

import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Thin helpers around the two public Supabase Storage buckets (`songs` and
 * `images`). Upload paths are always scoped to the signed-in user's folder so
 * the owner-only storage policies keep applying; administrators additionally
 * hold bucket-wide policies enforced in the database, never in the client.
 */

export type BucketName = "songs" | "images";

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${Math.round((bytes / (1024 * 1024)) * 10) / 10} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

export function extensionFor(file: File, fallback: string): string {
  const fromName = file.name.split(".").pop()?.toLowerCase();
  if (fromName && /^[a-z0-9]{2,5}$/.test(fromName)) return fromName;
  const fromType = file.type.split("/").pop()?.toLowerCase();
  return fromType || fallback;
}

/** `<userId>/<uuid>.<ext>` — the first folder must be the owner's id. */
export function buildStoragePath(userId: string, file: File, fallbackExtension: string): string {
  return `${userId}/${newId()}.${extensionFor(file, fallbackExtension)}`;
}

export async function uploadPublicFile(
  client: SupabaseClient,
  bucket: BucketName,
  path: string,
  file: File,
): Promise<string> {
  const { error } = await client.storage.from(bucket).upload(path, file, {
    contentType: file.type || undefined,
    cacheControl: "3600",
    upsert: false,
  });
  if (error) {
    throw new Error(`${bucket === "songs" ? "Audio" : "Cover"} upload failed: ${error.message}`);
  }
  return client.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

/** Best-effort cleanup; a missing object or policy rejection is not fatal. */
export async function removePublicFiles(
  client: SupabaseClient,
  bucket: BucketName,
  paths: (string | null | undefined)[],
): Promise<void> {
  const targets = paths.filter((path): path is string => Boolean(path));
  if (targets.length === 0) return;
  await client.storage.from(bucket).remove(targets).catch(() => undefined);
}

/** Turns a public storage URL back into the object path for deletions. */
export function storagePathFromPublicUrl(url: string | null | undefined, bucket: BucketName): string | null {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${bucket}/`;
  const index = url.indexOf(marker);
  if (index === -1) return null;
  const path = url.slice(index + marker.length).split("?")[0];
  return path ? decodeURIComponent(path) : null;
}

/**
 * Reads the duration of a local audio file with a temporary <audio> element.
 * Resolves 0 when the browser cannot decode the file, so a metadata problem
 * never blocks an upload.
 */
export function readAudioDuration(file: File, timeoutMs = 10_000): Promise<number> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || typeof Audio === "undefined") {
      resolve(0);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const audio = new Audio();
    let settled = false;

    const finish = (value: number) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      audio.removeEventListener("loadedmetadata", handleLoaded);
      audio.removeEventListener("error", handleError);
      audio.src = "";
      URL.revokeObjectURL(objectUrl);
      resolve(value);
    };

    const handleLoaded = () => {
      const value = Math.round(Number.isFinite(audio.duration) ? audio.duration : 0);
      finish(value > 0 ? value : 0);
    };
    const handleError = () => finish(0);

    const timer = window.setTimeout(() => finish(0), timeoutMs);

    audio.preload = "metadata";
    audio.addEventListener("loadedmetadata", handleLoaded);
    audio.addEventListener("error", handleError);
    audio.src = objectUrl;
  });
}
