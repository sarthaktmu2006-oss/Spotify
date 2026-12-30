"use client";

import {
  Disc3,
  Heart,
  Music2,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { SongFormModal } from "@/components/admin/SongFormModal";
import { CoverImage } from "@/components/ui/CoverImage";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { TrackRowSkeleton } from "@/components/ui/SkeletonLoader";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { deleteSong, fetchCatalogue } from "@/lib/data";
import { removePublicFiles, storagePathFromPublicUrl } from "@/lib/storage";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useCommunity } from "@/store/useCommunity";
import { usePlayer } from "@/store/usePlayer";
import { formatTime } from "@/lib/utils";
import type { CatalogueSong } from "@/types/music";

type Status = "loading" | "ready" | "error";
type SortKey = "newest" | "oldest" | "title" | "likes";

const sortLabels: Record<SortKey, string> = {
  newest: "Newest first",
  oldest: "Oldest first",
  title: "Title A–Z",
  likes: "Most liked",
};

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
}

export function AdminDashboard() {
  const [songs, setSongs] = useState<CatalogueSong[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [term, setTerm] = useState("");
  const debouncedTerm = useDebouncedValue(term, 250);
  const [genre, setGenre] = useState("all");
  const [sort, setSort] = useState<SortKey>("newest");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CatalogueSong | null>(null);
  const [deleting, setDeleting] = useState<CatalogueSong | null>(null);

  const playTrack = usePlayer((state) => state.playTrack);
  const invalidateCommunity = useCommunity((state) => state.invalidate);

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

  /** Silent refetch: keeps the list on screen while new data arrives. */
  function refresh() {
    fetchCatalogue()
      .then((list) => {
        setSongs(list);
        setStatus("ready");
        setError(null);
      })
      .catch(() => {
        toast.error("The catalogue could not be refreshed", {
          description: "Reload the page to see the latest songs.",
        });
      });
  }

  async function handleSaved() {
    refresh();
    await invalidateCommunity();
  }

  async function handleDelete() {
    if (!deleting) return;
    const client = getSupabaseBrowserClient();
    try {
      await deleteSong(deleting.dbId);
      if (client) {
        await removePublicFiles(client, "songs", [storagePathFromPublicUrl(deleting.audioUrl, "songs")]);
        await removePublicFiles(client, "images", [storagePathFromPublicUrl(deleting.imageUrl, "images")]);
      }
      setSongs((current) => current.filter((song) => song.dbId !== deleting.dbId));
      await invalidateCommunity();
      toast.success("Song deleted", {
        description: `${deleting.title} was removed from the catalogue.`,
      });
    } catch (cause) {
      toast.error("The song could not be deleted", {
        description: cause instanceof Error ? cause.message : "Please try again.",
      });
      throw cause;
    }
  }

  const genres = useMemo(() => {
    const values = new Set<string>();
    for (const song of songs) if (song.genre) values.add(song.genre);
    return Array.from(values).sort((a, b) => a.localeCompare(b));
  }, [songs]);

  const visibleSongs = useMemo(() => {
    const needle = debouncedTerm.trim().toLowerCase();
    const filtered = songs.filter((song) => {
      if (genre !== "all" && song.genre !== genre) return false;
      if (!needle) return true;
      return [song.title, song.author, song.album, song.genre]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle));
    });

    return filtered.sort((a, b) => {
      if (sort === "title") return a.title.localeCompare(b.title);
      if (sort === "likes") return b.likeCount - a.likeCount || b.createdAt.localeCompare(a.createdAt);
      if (sort === "oldest") return a.createdAt.localeCompare(b.createdAt);
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [songs, debouncedTerm, genre, sort]);

  const totalLikes = songs.reduce((sum, song) => sum + song.likeCount, 0);
  const artistCount = new Set(songs.map((song) => song.author).filter(Boolean)).size;
  const albumCount = new Set(songs.map((song) => song.album).filter(Boolean)).size;

  return (
    <div className="space-y-6 pb-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Music manager
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-secondary">
            Upload, edit and remove the songs that power the Soundify catalogue. Changes appear on
            the home page, catalogue, search and in listeners&apos; playlists immediately.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => setReloadToken((value) => value + 1)}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> Upload song
          </Button>
        </div>
      </header>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Songs", value: songs.length, icon: Music2 },
          { label: "Artists", value: artistCount, icon: Users },
          { label: "Albums", value: albumCount, icon: Disc3 },
          { label: "Total likes", value: totalLikes, icon: Heart },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="rounded-xl bg-elevated/60 p-4">
              <dt className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted">
                <Icon className="h-4 w-4" aria-hidden="true" />
                {stat.label}
              </dt>
              <dd className="mt-1 text-2xl font-bold text-white">{stat.value}</dd>
            </div>
          );
        })}
      </dl>

      <div className="flex flex-col gap-3 rounded-xl bg-elevated/40 p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary"
            aria-hidden="true"
          />
          <input
            type="search"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Search title, artist, album…"
            aria-label="Search catalogue songs"
            className="h-10 w-full rounded-full border border-white/10 bg-surface pl-9 pr-3 text-sm text-white placeholder:text-muted focus:border-white/30 focus:outline-none focus:ring-2 focus:ring-accent/60"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="admin-genre-filter">
            Filter by genre
          </label>
          <select
            id="admin-genre-filter"
            value={genre}
            onChange={(event) => setGenre(event.target.value)}
            className="h-10 rounded-full border border-white/10 bg-surface px-3 text-sm text-white focus:border-white/30 focus:outline-none focus:ring-2 focus:ring-accent/60"
          >
            <option value="all">All genres</option>
            {genres.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="admin-sort">
            Sort songs
          </label>
          <select
            id="admin-sort"
            value={sort}
            onChange={(event) => setSort(event.target.value as SortKey)}
            className="h-10 rounded-full border border-white/10 bg-surface px-3 text-sm text-white focus:border-white/30 focus:outline-none focus:ring-2 focus:ring-accent/60"
          >
            {(Object.keys(sortLabels) as SortKey[]).map((key) => (
              <option key={key} value={key}>
                {sortLabels[key]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {status === "error" ? (
        <ErrorState
          title="The catalogue could not be loaded"
          message={error ?? "Please try again."}
          onRetry={() => {
            setStatus("loading");
            setReloadToken((value) => value + 1);
          }}
        />
      ) : status === "loading" && songs.length === 0 ? (
        <div className="space-y-2" aria-busy="true">
          <span className="sr-only">Loading catalogue</span>
          {Array.from({ length: 5 }).map((_, index) => (
            <TrackRowSkeleton key={index} />
          ))}
        </div>
      ) : songs.length === 0 ? (
        <EmptyState
          icon={Music2}
          title="No songs in the catalogue yet"
          description="Upload your first MP3 with a cover image and it will immediately appear on the home page, in the catalogue and in search."
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" /> Upload your first song
            </Button>
          }
        />
      ) : visibleSongs.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No songs match this filter"
          description="Try a different search term or clear the genre filter."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setTerm("");
                setGenre("all");
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-white/10">
          <div className="hidden grid-cols-[minmax(0,3fr)_minmax(0,1.4fr)_90px_80px_120px_140px] gap-3 border-b border-white/10 bg-white/[0.03] px-4 py-2 text-xs uppercase tracking-wider text-muted lg:grid">
            <span>Song</span>
            <span>Artist</span>
            <span>Genre</span>
            <span>Length</span>
            <span>Added</span>
            <span className="text-right">Actions</span>
          </div>
          <ul role="list" className="divide-y divide-white/5">
            {visibleSongs.map((song) => (
              <li
                key={song.dbId}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-3 transition hover:bg-white/[0.04] sm:px-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,1.4fr)_90px_80px_120px_140px]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => playTrack(song, visibleSongs)}
                    aria-label={`Play ${song.title}`}
                    className="group relative flex h-11 w-11 flex-none items-center justify-center overflow-hidden rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <CoverImage src={song.imageUrl} alt="" className="absolute inset-0 h-full w-full" />
                    <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                      <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    </span>
                  </button>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{song.title}</p>
                    <p className="truncate text-xs text-secondary">
                      {[song.album, song.releaseYear].filter(Boolean).join(" · ") || "No album"}
                      {song.likeCount > 0 ? ` · ${song.likeCount} like${song.likeCount === 1 ? "" : "s"}` : ""}
                    </p>
                  </div>
                </div>

                <p className="hidden min-w-0 truncate text-sm text-secondary lg:block">
                  {song.author ?? "Unknown artist"}
                </p>
                <p className="hidden truncate text-xs text-secondary lg:block">{song.genre ?? "—"}</p>
                <p className="hidden text-xs tabular-nums text-secondary lg:block">
                  {formatTime(song.duration)}
                </p>
                <p className="hidden text-xs text-secondary lg:block">{formatDate(song.createdAt)}</p>

                <div className="flex items-center justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit ${song.title}`}
                    onClick={() => {
                      setEditing(song);
                      setFormOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${song.title}`}
                    className="text-red-300 hover:bg-red-500/10 hover:text-red-200"
                    onClick={() => setDeleting(song)}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {status === "loading" && songs.length > 0 ? (
        <p className="flex items-center gap-2 text-xs text-secondary">
          <LoadingSpinner size="sm" /> Updating catalogue…
        </p>
      ) : null}

      <SongFormModal
        open={formOpen}
        song={editing}
        onClose={() => setFormOpen(false)}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this song?"
        description={
          deleting
            ? `“${deleting.title}” will be removed from the catalogue, including every listener's likes and playlist entries.`
            : ""
        }
        confirmLabel="Delete song"
        destructive
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
