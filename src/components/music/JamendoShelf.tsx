"use client";

import { ShelfSection } from "@/components/music/ShelfSection";
import { useApiTracks } from "@/hooks/useApiTracks";
import type { ShelfDefinition } from "@/lib/constants";
import { usePlayer } from "@/store/usePlayer";

export function JamendoShelf({ shelf }: { shelf: ShelfDefinition }) {
  const { tracks, status, error, refresh } = useApiTracks(
    { mode: "shelf", shelf: shelf.id },
    { limit: 20 },
  );
  const playQueue = usePlayer((state) => state.playQueue);

  return (
    <ShelfSection
      title={shelf.title}
      subtitle={shelf.subtitle}
      tracks={tracks}
      status={status}
      error={error}
      onRetry={refresh}
      onPlayAll={() => playQueue(tracks)}
      seeAllHref={shelf.id === "trending" ? "/genre/electronic" : undefined}
    />
  );
}
