"use client";

import { Disc3, Music2, Search, Settings2, TrendingUp, Users, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { SongCard } from "@/components/music/SongCard";
import { TrackList } from "@/components/music/TrackList";
import { Button } from "@/components/ui/Button";
import { CoverImage } from "@/components/ui/CoverImage";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { ShelfSkeleton } from "@/components/ui/SkeletonLoader";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { fetchCatalogue } from "@/lib/data";
import { cn } from "@/lib/utils";
import type { CatalogueSong, Track } from "@/types/music";

type Status = "loading" | "ready" | "error";

interface ArtistSummary {
  name: string;
  tracks: number;
  likes: number;
}

interface AlbumSummary {
  name: string;
  artist: string;
  tracks: number;
  cover: string;
  latest: string;
}

function Shelf({
  title,
  subtitle,
  icon: Icon,
  tracks,
  emptyMessage,
}: {
  title: string;
  subtitle: string;
  icon: typeof Music2;
  tracks: Track[];
  emptyMessage: string;
}) {
  return (
    <section className="space-y-3" aria-label={title}>
      <div>
        <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight text-white">
          <Icon className="h-5 w-5 text-accent" aria-hidden="true" />
          {title}
        </h2>
        <p className="mt-0.5 text-sm text-secondary">{subtitle}</p>
      </div>
      {tracks.length === 0 ? (
        <p className="rounded-xl border border-dashed border-white/10 bg-elevated/40 px-5 py-6 text-sm text-secondary">
          {emptyMessage}
        </p>
      ) : (
        <div className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2">
          {tracks.map((track) => (
            <div key={track.id} className="snap-start">
              <SongCard track={track} context={tracks} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function CataloguePage() {
  const [songs, setSongs] = useState<CatalogueSong[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [term, setTerm] = useState("");
  const debouncedTerm = useDebouncedValue(term, 250);
  const [genre, setGenre] = useState<string | null>(null);
  const [artist, setArtist] = useState<string | null>(null);
  const [album, setAlbum] = useState<string | null>(null);

  const { isAdmin } = useIsAdmin();

  useEffect(() => {
    let active = true;
    fetchCatalogue()
      .then((list) => {
        if (!active) return;
        setSongs(list);
        setStatus("ready");
        setError(null);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setStatus("error");
        setError(cause instanceof Error ? cause.message : "The catalogue could not be loaded.");
      });

    return () => {
      active = false;
    };
  }, [reloadToken]);

  const recent = useMemo(
    () => [...songs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10),
    [songs],
  );

  const trending = useMemo(
    () =>
      [...songs]
        .sort((a, b) => b.likeCount - a.likeCount || b.createdAt.localeCompare(a.createdAt))
        .slice(0, 10),
    [songs],
  );

  const artists = useMemo<ArtistSummary[]>(() => {
    const map = new Map<string, ArtistSummary>();
    for (const song of songs) {
      const name = (song.author ?? "").trim() || "Unknown artist";
      const entry = map.get(name) ?? { name, tracks: 0, likes: 0 };
      entry.tracks += 1;
      entry.likes += song.likeCount;
      map.set(name, entry);
    }
    return Array.from(map.values())
      .sort((a, b) => b.likes - a.likes || b.tracks - a.tracks || a.name.localeCompare(b.name))
      .slice(0, 8);
  }, [songs]);

  const albums = useMemo<AlbumSummary[]>(() => {
    const map = new Map<string, AlbumSummary>();
    for (const song of songs) {
      const name = (song.album ?? "").trim();
      if (!name) continue;
      const entry = map.get(name) ?? {
        name,
        artist: song.author ?? "",
        tracks: 0,
        cover: song.imageUrl,
        latest: song.createdAt,
      };
      entry.tracks += 1;
      if (song.imageUrl && !entry.cover) entry.cover = song.imageUrl;
      if (song.createdAt > entry.latest) entry.latest = song.createdAt;
      map.set(name, entry);
    }
    return Array.from(map.values())
      .sort((a, b) => b.latest.localeCompare(a.latest))
      .slice(0, 8);
  }, [songs]);

  const genres = useMemo(() => {
    const map = new Map<string, number>();
    for (const song of songs) {
      const name = (song.genre ?? "").trim();
      if (!name) continue;
      map.set(name, (map.get(name) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [songs]);

  const filtered = useMemo(() => {
    const needle = debouncedTerm.trim().toLowerCase();
    return songs.filter((song) => {
      if (genre && song.genre !== genre) return false;
      if (artist && ((song.author ?? "").trim() || "Unknown artist") !== artist) return false;
      if (album && song.album !== album) return false;
      if (!needle) return true;
      return [song.title, song.author, song.album, song.genre]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle));
    });
  }, [songs, debouncedTerm, genre, artist, album]);

  const filtersActive = Boolean(genre || artist || album || debouncedTerm.trim());

  function clearFilters() {
    setGenre(null);
    setArtist(null);
    setAlbum(null);
    setTerm("");
  }

  if (status === "error") {
    return (
      <div className="space-y-4 py-10">
        <ErrorState
          title="The catalogue could not be loaded"
          message={error ?? "Please try again."}
          onRetry={() => {
            setStatus("loading");
            setReloadToken((value) => value + 1);
          }}
        />
      </div>
    );
  }

  if (status === "loading") {
    return (
      <div className="space-y-8 pb-6">
        <div className="h-10 w-56 animate-pulse rounded bg-white/10" />
        <ShelfSkeleton count={5} />
        <ShelfSkeleton count={5} />
      </div>
    );
  }

  if (songs.length === 0) {
    return (
      <div className="py-10">
        <EmptyState
          icon={Music2}
          title="The catalogue is empty"
          description="No songs have been published yet. When an administrator uploads music it appears here automatically, organised by recency, popularity, artists, albums and genres."
          action={
            isAdmin ? (
              <Link href="/admin">
                <Button>
                  <Settings2 className="h-4 w-4" aria-hidden="true" /> Open the music manager
                </Button>
              </Link>
            ) : (
              <Link href="/">
                <Button variant="secondary">Back to home</Button>
              </Link>
            )
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-9 pb-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Catalogue</h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-secondary">
            {songs.length} song{songs.length === 1 ? "" : "s"} · {artists.length === 1 ? "1 artist" : `${new Set(songs.map((song) => song.author ?? "Unknown artist")).size} artists`} ·{" "}
            {albums.length} album{albums.length === 1 ? "" : "s"}
          </p>
        </div>
        {isAdmin ? (
          <Link href="/admin">
            <Button variant="secondary" size="sm">
              <Settings2 className="h-4 w-4" aria-hidden="true" /> Manage catalogue
            </Button>
          </Link>
        ) : null}
      </header>

      <Shelf
        title="Recently Added"
        subtitle="The newest songs in the Soundify catalogue"
        icon={Music2}
        tracks={recent}
        emptyMessage="Nothing has been published recently."
      />

      <Shelf
        title="Trending Songs"
        subtitle="Ranked by how often listeners have liked them"
        icon={TrendingUp}
        tracks={trending}
        emptyMessage="No likes yet — be the first to like a song."
      />

      <section className="space-y-3" aria-label="Popular artists">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight text-white">
            <Users className="h-5 w-5 text-accent" aria-hidden="true" />
            Popular Artists
          </h2>
          <p className="mt-0.5 text-sm text-secondary">Select an artist to filter the full list</p>
        </div>
        {artists.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/10 bg-elevated/40 px-5 py-6 text-sm text-secondary">
            No artists yet.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {artists.map((entry) => {
              const active = artist === entry.name;
              return (
                <button
                  key={entry.name}
                  type="button"
                  onClick={() => {
                    setArtist(active ? null : entry.name);
                    setAlbum(null);
                  }}
                  aria-pressed={active}
                  className={cn(
                    "flex items-center gap-3 rounded-xl bg-elevated/60 p-3 text-left transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    active && "ring-2 ring-accent",
                  )}
                >
                  <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-white/10 text-sm font-bold text-white">
                    {entry.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-white">
                      {entry.name}
                    </span>
                    <span className="block truncate text-xs text-secondary">
                      {entry.tracks} song{entry.tracks === 1 ? "" : "s"}
                      {entry.likes > 0 ? ` · ${entry.likes} like${entry.likes === 1 ? "" : "s"}` : ""}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-3" aria-label="Albums">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight text-white">
            <Disc3 className="h-5 w-5 text-accent" aria-hidden="true" />
            Albums
          </h2>
          <p className="mt-0.5 text-sm text-secondary">Grouped from the album field on each upload</p>
        </div>
        {albums.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/10 bg-elevated/40 px-5 py-6 text-sm text-secondary">
            No albums yet. Add an album name when uploading a song to group it here.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {albums.map((entry) => {
              const active = album === entry.name;
              return (
                <button
                  key={entry.name}
                  type="button"
                  onClick={() => {
                    setAlbum(active ? null : entry.name);
                    setArtist(null);
                  }}
                  aria-pressed={active}
                  className={cn(
                    "group flex flex-col gap-2 rounded-xl bg-elevated/60 p-3 text-left transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    active && "ring-2 ring-accent",
                  )}
                >
                  <CoverImage
                    src={entry.cover}
                    alt=""
                    className="aspect-square w-full rounded-lg"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-white">
                      {entry.name}
                    </span>
                    <span className="block truncate text-xs text-secondary">
                      {entry.artist || "Unknown artist"} · {entry.tracks} song
                      {entry.tracks === 1 ? "" : "s"}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-3" aria-label="Genres">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white">Genres</h2>
          <p className="mt-0.5 text-sm text-secondary">Filter the catalogue by genre</p>
        </div>
        {genres.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/10 bg-elevated/40 px-5 py-6 text-sm text-secondary">
            No genres yet. Add a genre when uploading a song.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {genres.map(([name, count]) => {
              const active = genre === name;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => setGenre(active ? null : name)}
                  aria-pressed={active}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold text-secondary transition hover:border-white/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    active && "border-accent bg-accent/15 text-accent",
                  )}
                >
                  {name}
                  <span className="text-[10px] font-normal opacity-70">{count}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <section id="all-songs" className="space-y-3 scroll-mt-20" aria-label="All songs">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-white">All Songs</h2>
            <p className="mt-0.5 text-sm text-secondary">
              {filtered.length} of {songs.length} song{songs.length === 1 ? "" : "s"}
            </p>
          </div>
          <div className="relative w-full max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary"
              aria-hidden="true"
            />
            <input
              type="search"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Search the catalogue"
              aria-label="Search the catalogue"
              className="h-10 w-full rounded-full border border-white/10 bg-surface pl-9 pr-3 text-sm text-white placeholder:text-muted focus:border-white/30 focus:outline-none focus:ring-2 focus:ring-accent/60"
            />
          </div>
        </div>

        {filtersActive ? (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {artist ? (
              <button
                type="button"
                onClick={() => setArtist(null)}
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-white"
              >
                Artist: {artist}
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            ) : null}
            {album ? (
              <button
                type="button"
                onClick={() => setAlbum(null)}
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-white"
              >
                Album: {album}
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            ) : null}
            {genre ? (
              <button
                type="button"
                onClick={() => setGenre(null)}
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-white"
              >
                Genre: {genre}
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-full px-2.5 py-1 text-secondary underline-offset-2 transition hover:text-white hover:underline"
            >
              Clear all filters
            </button>
          </div>
        ) : null}

        {filtered.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No songs match this filter"
            description="Try another search term or clear the active filters."
            action={
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <TrackList tracks={filtered} ariaLabel="All songs in the catalogue" />
        )}

        {songs.some((song) => song.description) ? (
          <details className="rounded-xl border border-white/10 bg-elevated/40 p-4">
            <summary className="cursor-pointer text-sm font-semibold text-white">
              Track notes
            </summary>
            <ul className="mt-3 space-y-3">
              {songs
                .filter((song) => song.description)
                .map((song) => (
                  <li key={song.dbId} className="text-sm text-secondary">
                    <span className="font-semibold text-white">{song.title}</span>
                    {song.author ? <span> — {song.author}</span> : null}
                    <span className="mt-0.5 block leading-relaxed">{song.description}</span>
                  </li>
                ))}
            </ul>
          </details>
        ) : null}
      </section>
    </div>
  );
}
