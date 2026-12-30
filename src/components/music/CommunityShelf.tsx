"use client";

import { Upload } from "lucide-react";
import { useEffect } from "react";

import { useAuth } from "@/components/auth/AuthProvider";
import { ShelfSection } from "@/components/music/ShelfSection";
import { Button } from "@/components/ui/Button";
import { useCommunity } from "@/store/useCommunity";
import { usePlayer } from "@/store/usePlayer";
import { useUi } from "@/store/useUi";

export function CommunityShelf() {
  const tracks = useCommunity((state) => state.tracks);
  const status = useCommunity((state) => state.status);
  const error = useCommunity((state) => state.error);
  const load = useCommunity((state) => state.load);
  const playQueue = usePlayer((state) => state.playQueue);
  const openUploadModal = useUi((state) => state.openUploadModal);
  const openAuthModal = useUi((state) => state.openAuthModal);
  const { user } = useAuth();

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-3">
      <ShelfSection
        title="Community Uploads"
        subtitle="Original tracks uploaded by Soundify listeners"
        tracks={tracks}
        status={status}
        error={error}
        onRetry={() => load(true)}
        onPlayAll={() => playQueue(tracks)}
        seeAllHref="/catalogue"
        emptyMessage="No community uploads yet. Upload the first one!"
      />
      <Button
        variant="outline"
        size="sm"
        onClick={() => (user ? openUploadModal() : openAuthModal("login"))}
        className="ml-1"
      >
        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
        Upload your own track
      </Button>
    </div>
  );
}
