"use client";

import { Disc3, Heart, Library, LogOut, ShieldCheck, Upload, User } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/AuthProvider";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useUi } from "@/store/useUi";
import { cn, initials } from "@/lib/utils";

export function UserMenu() {
  const { user, signOut } = useAuth();
  const openUploadModal = useUi((state) => state.openUploadModal);
  const { isAdmin } = useIsAdmin();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent | TouchEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (!user) return null;

  const displayName = (user.user_metadata?.full_name as string | undefined)?.trim();
  const label = displayName || user.email || "Account";
  const avatarUrl = (user.user_metadata?.avatar_url as string | undefined) || null;

  async function handleSignOut() {
    setPending(true);
    try {
      await signOut();
      toast.success("Signed out");
      setOpen(false);
    } catch (error) {
      toast.error("Could not sign out", {
        description: error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${label}`}
        className={cn(
          "flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-surface text-sm font-bold text-white transition hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
          open && "ring-2 ring-accent",
        )}
      >
        {avatarUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
        ) : displayName ? (
          initials(displayName)
        ) : (
          <User className="h-4 w-4" aria-hidden="true" />
        )}
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Account menu"
          className="absolute right-0 top-12 z-50 w-60 overflow-hidden rounded-xl border border-white/10 bg-elevated p-1.5 shadow-2xl animate-fade-in"
        >
          <div className="px-3 py-2">
            <p className="truncate text-sm font-semibold text-white">{label}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
          <div className="my-1 h-px bg-white/10" />
          <Link
            href="/liked"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-secondary transition hover:bg-white/10 hover:text-white"
          >
            <Heart className="h-4 w-4" aria-hidden="true" /> Liked Songs
          </Link>
          <Link
            href="/library"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-secondary transition hover:bg-white/10 hover:text-white"
          >
            <Library className="h-4 w-4" aria-hidden="true" /> Your Library
          </Link>
          <Link
            href="/catalogue"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-secondary transition hover:bg-white/10 hover:text-white"
          >
            <Disc3 className="h-4 w-4" aria-hidden="true" /> Catalogue
          </Link>
          {isAdmin ? (
            <Link
              href="/admin"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-accent transition hover:bg-white/10"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Music manager
            </Link>
          ) : null}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              openUploadModal();
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-secondary transition hover:bg-white/10 hover:text-white"
          >
            <Upload className="h-4 w-4" aria-hidden="true" /> Upload music
          </button>
          <div className="my-1 h-px bg-white/10" />
          <button
            type="button"
            role="menuitem"
            onClick={handleSignOut}
            disabled={pending}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-secondary transition hover:bg-white/10 hover:text-white disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" /> {pending ? "Signing out…" : "Sign out"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
