"use client";

import { CommunityShelf } from "@/components/music/CommunityShelf";
import { JamendoShelf } from "@/components/music/JamendoShelf";
import { QuickAccess } from "@/components/music/QuickAccess";
import { useGreeting } from "@/hooks/useGreeting";
import { HOME_SHELVES } from "@/lib/constants";

export default function HomePage() {
  const greeting = useGreeting();

  return (
    <div className="space-y-9 pb-6">
      <header className="pt-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          {greeting ?? "Welcome to Soundify"}
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-secondary">
          Stream Creative Commons music from independent artists, save what you love and upload your
          own tracks.
        </p>
      </header>

      <QuickAccess />

      <div className="space-y-9">
        {HOME_SHELVES.map((shelf) =>
          shelf.source === "community" ? (
            <CommunityShelf key={shelf.id} />
          ) : (
            <JamendoShelf key={shelf.id} shelf={shelf} />
          ),
        )}
      </div>

      <footer className="border-t border-white/10 pt-5 text-xs leading-relaxed text-muted">
        <p>
          Music streamed from{" "}
          <a
            href="https://www.jamendo.com"
            target="_blank"
            rel="noreferrer noopener"
            className="text-secondary underline decoration-white/30 underline-offset-2 transition hover:text-white"
          >
            Jamendo
          </a>{" "}
          under Creative Commons licences. Artist and track credits are shown on every card and
          player, with a direct link to the original track page.
        </p>
        <p className="mt-1">
          Soundify is an independent demo project and is not affiliated with Spotify.
        </p>
      </footer>
    </div>
  );
}
