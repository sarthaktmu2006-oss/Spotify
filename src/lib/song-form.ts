"use client";

import { z } from "zod";

import { GENRES } from "@/lib/constants";

/** Genres suggested in the upload form (the field also accepts free text). */
export const SONG_GENRE_OPTIONS: string[] = GENRES.map((genre) => genre.label);

export const CURRENT_YEAR = new Date().getFullYear();

export interface SongFormValues {
  title: string;
  author: string;
  album: string;
  genre: string;
  releaseYear: string;
  description: string;
}

export const EMPTY_SONG_FORM: SongFormValues = {
  title: "",
  author: "",
  album: "",
  genre: "",
  releaseYear: "",
  description: "",
};

const songFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "A song title is required.")
    .max(200, "Titles must be 200 characters or fewer."),
  author: z.string().trim().max(120, "Artist names must be 120 characters or fewer."),
  album: z.string().trim().max(160, "Album names must be 160 characters or fewer."),
  genre: z.string().trim().max(40, "Genres must be 40 characters or fewer."),
  releaseYear: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || (/^\d{4}$/.test(value) && Number(value) >= 1900 && Number(value) <= 2100),
      "Enter a four-digit year between 1900 and 2100.",
    ),
  description: z.string().trim().max(2000, "Descriptions must be 2000 characters or fewer."),
});

export type SongFormErrors = Partial<Record<keyof SongFormValues, string>>;

export interface ValidatedSongForm {
  title: string;
  author: string | null;
  album: string | null;
  genre: string | null;
  releaseYear: number | null;
  description: string | null;
}

export type SongFormValidation =
  | { ok: true; data: ValidatedSongForm }
  | { ok: false; errors: SongFormErrors };

/** Validates the form and normalises empty strings to null for the database. */
export function validateSongForm(values: SongFormValues): SongFormValidation {
  const parsed = songFormSchema.safeParse(values);

  if (!parsed.success) {
    const errors: SongFormErrors = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (typeof field === "string" && !(field in errors)) {
        errors[field as keyof SongFormValues] = issue.message;
      }
    }
    return { ok: false, errors };
  }

  const value = parsed.data;
  return {
    ok: true,
    data: {
      title: value.title,
      author: value.author || null,
      album: value.album || null,
      genre: value.genre || null,
      releaseYear: value.releaseYear ? Number(value.releaseYear) : null,
      description: value.description || null,
    },
  };
}

/** Fills the editable form from an existing catalogue row. */
export function songFormFrom(row: {
  title: string;
  author: string | null;
  album: string | null;
  genre: string | null;
  releaseYear: number | null;
  description: string | null;
}): SongFormValues {
  return {
    title: row.title,
    author: row.author ?? "",
    album: row.album ?? "",
    genre: row.genre ?? "",
    releaseYear: row.releaseYear ? String(row.releaseYear) : "",
    description: row.description ?? "",
  };
}
