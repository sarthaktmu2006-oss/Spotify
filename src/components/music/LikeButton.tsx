"use client";

import { Heart, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/AuthProvider";
import { useLibrary } from "@/store/useLibrary";
import { useUi } from "@/store/useUi";
import { cn } from "@/lib/utils";
import type { Track } from "@/types/music";

interface LikeButtonProps {
  track: Track;
  className?: string;
  size?: "sm" | "md" | "lg";
}

const sizeClasses = {
  sm: "h-4 w-4",
  md: "h-5 w-5",
  lg: "h-7 w-7",
};

export function LikeButton({ track, className, size = "md" }: LikeButtonProps) {
  const { user } = useAuth();
  const openAuthModal = useUi((state) => state.openAuthModal);
  const liked = useLibrary((state) => Boolean(state.likedIds[track.id]));
  const pending = useLibrary((state) => Boolean(state.pendingLikeIds[track.id]));
  const toggleLike = useLibrary((state) => state.toggleLike);
  const [busy, setBusy] = useState(false);

  async function handleClick(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();

    if (!user) {
      toast("Sign in to save songs", { description: "Create a free account to like songs." });
      openAuthModal("login");
      return;
    }
    if (busy || pending) return;

    setBusy(true);
    try {
      const nowLiked = await toggleLike(track);
      toast.success(nowLiked ? "Added to Liked Songs" : "Removed from Liked Songs", {
        description: track.title,
      });
    } catch (error) {
      toast.error("Could not update Liked Songs", {
        description: error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={liked}
      aria-label={liked ? `Remove ${track.title} from Liked Songs` : `Save ${track.title} to Liked Songs`}
      title={liked ? "Remove from Liked Songs" : "Save to Liked Songs"}
      className={cn(
        "inline-flex items-center justify-center rounded-full p-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
        liked ? "text-accent" : "text-secondary hover:text-white",
        className,
      )}
    >
      {busy || pending ? (
        <Loader2 className={cn("animate-spin", sizeClasses[size])} aria-hidden="true" />
      ) : (
        <Heart
          className={cn(sizeClasses[size], liked && "fill-accent")}
          aria-hidden="true"
          strokeWidth={2}
        />
      )}
    </button>
  );
}
