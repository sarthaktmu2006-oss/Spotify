"use client";

import { Disc3, Heart, Home, Library, ListMusic, Plus, Search, ShieldCheck, Upload } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useAuth } from "@/components/auth/AuthProvider";
import { Brand } from "@/components/layout/Brand";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useLibrary } from "@/store/useLibrary";
import { useUi } from "@/store/useUi";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/search", label: "Search", icon: Search },
  { href: "/catalogue", label: "Catalogue", icon: Disc3 },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuth();
  const playlists = useLibrary((state) => state.playlists);
  const playlistsStatus = useLibrary((state) => state.playlistsStatus);
  const likedCount = useLibrary((state) => state.likedTracks.length);
  const openCreatePlaylist = useUi((state) => state.openCreatePlaylist);
  const openAuthModal = useUi((state) => state.openAuthModal);
  const openUploadModal = useUi((state) => state.openUploadModal);
  const { isAdmin } = useIsAdmin();

  const handleCreatePlaylist = () => {
    if (!user) {
      openAuthModal("login");
      return;
    }
    openCreatePlaylist();
  };

  const handleUpload = () => {
    if (!user) {
      openAuthModal("login");
      return;
    }
    openUploadModal();
  };

  return (
    <aside className="hidden w-[288px] shrink-0 flex-col gap-2 p-2 md:flex" aria-label="Sidebar">
      <div className="rounded-xl bg-panel px-4 pb-4 pt-3">
        <Brand />
        <nav className="mt-5 space-y-1" aria-label="Primary">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-2 py-2 text-sm font-semibold transition",
                  active ? "text-white" : "text-secondary hover:text-white",
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
          {isAdmin ? (
            <Link
              href="/admin"
              aria-current={pathname === "/admin" ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-2 py-2 text-sm font-semibold transition",
                pathname === "/admin" ? "text-accent" : "text-secondary hover:text-white",
              )}
            >
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              Music manager
            </Link>
          ) : null}
        </nav>
      </div>

      <div className="flex min-h-0 flex-1 flex-col rounded-xl bg-panel">
        <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-3">
          <Link
            href="/library"
            className={cn(
              "flex items-center gap-3 rounded-lg py-2 text-sm font-semibold transition hover:text-white",
              pathname === "/library" ? "text-white" : "text-secondary",
            )}
          >
            <Library className="h-5 w-5" aria-hidden="true" />
            Your Library
          </Link>
          <button
            type="button"
            onClick={handleCreatePlaylist}
            aria-label="Create playlist"
            title="Create playlist"
            className="flex h-8 w-8 items-center justify-center rounded-full text-secondary transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          <Link
            href="/liked"
            className={cn(
              "group flex items-center gap-3 rounded-lg p-2 transition hover:bg-white/10",
              pathname === "/liked" && "bg-white/10",
            )}
          >
            <span className="flex h-12 w-12 flex-none items-center justify-center rounded-md bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-400">
              <Heart className="h-5 w-5 fill-white text-white" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-white">Liked Songs</span>
              <span className="block truncate text-xs text-secondary">
                Playlist · {user ? `${likedCount} song${likedCount === 1 ? "" : "s"}` : "Sign in"}
              </span>
            </span>
          </Link>

          <button
            type="button"
            onClick={handleUpload}
            className="mt-2 flex w-full items-center gap-3 rounded-lg border border-dashed border-white/15 p-2 text-left transition hover:border-white/30 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-white/5 text-secondary">
              <Upload className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-white">Upload music</span>
              <span className="block truncate text-xs text-secondary">Share your own MP3</span>
            </span>
          </button>

          <p className="mt-4 px-2 pb-1 text-xs font-semibold uppercase tracking-wider text-muted">
            Playlists
          </p>

          {!user ? (
            <p className="px-2 py-3 text-xs leading-relaxed text-muted">
              Sign in to build playlists, like songs and upload your own tracks.
            </p>
          ) : playlistsStatus === "loading" && playlists.length === 0 ? (
            <div className="space-y-2 px-1 py-1" aria-hidden="true">
              {[0, 1, 2].map((index) => (
                <div key={index} className="flex items-center gap-3 p-2">
                  <div className="h-10 w-10 animate-pulse rounded bg-white/10" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 w-2/3 animate-pulse rounded bg-white/10" />
                    <div className="h-2.5 w-1/3 animate-pulse rounded bg-white/10" />
                  </div>
                </div>
              ))}
            </div>
          ) : playlists.length === 0 ? (
            <p className="px-2 py-3 text-xs leading-relaxed text-muted">
              No playlists yet. Use the + button above to create your first one.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {playlists.map((playlist) => {
                const active = pathname === `/playlist/${playlist.id}`;
                return (
                  <li key={playlist.id}>
                    <Link
                      href={`/playlist/${playlist.id}`}
                      className={cn(
                        "flex items-center gap-3 rounded-lg p-2 transition hover:bg-white/10",
                        active && "bg-white/10",
                      )}
                    >
                      <span className="flex h-10 w-10 flex-none items-center justify-center rounded bg-surface text-secondary">
                        <ListMusic className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-white">
                          {playlist.name}
                        </span>
                        <span className="block truncate text-xs text-secondary">
                          Playlist · {playlist.trackCount ?? 0} song
                          {(playlist.trackCount ?? 0) === 1 ? "" : "s"}
                          {playlist.isPublic ? " · Public" : ""}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </aside>
  );
}
