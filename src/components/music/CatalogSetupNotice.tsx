import { ArrowUpRight, KeyRound } from "lucide-react";

/**
 * Shown when no Jamendo client id is configured, so the app explains the one
 * remaining setup step instead of showing an error state on every shelf.
 */
export function CatalogSetupNotice() {
  return (
    <section
      aria-labelledby="catalog-setup-heading"
      className="rounded-2xl border border-accent/25 bg-gradient-to-br from-accent/[0.12] via-accent/[0.06] to-transparent p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-accent/15 text-accent">
          <KeyRound className="h-5 w-5" aria-hidden="true" />
        </span>

        <div className="min-w-0 space-y-3">
          <div>
            <h2 id="catalog-setup-heading" className="text-lg font-bold text-white">
              One step left: connect the music catalog
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-secondary">
              Soundify streams Creative Commons music from Jamendo. Everything else — accounts,
              likes, playlists, uploads — is already wired to your Supabase project. Add a free
              Jamendo client id to switch the shelves on.
            </p>
          </div>

          <pre className="overflow-x-auto rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-accent">
            NEXT_PUBLIC_JAMENDO_CLIENT_ID=your_client_id
          </pre>

          <ol className="grid gap-1.5 text-sm text-secondary sm:grid-cols-2 sm:gap-x-6">
            <li>
              <span className="mr-1.5 font-semibold text-white">1.</span>Create a free account at
              devportal.jamendo.com
            </li>
            <li>
              <span className="mr-1.5 font-semibold text-white">2.</span>Register an application
              (any name)
            </li>
            <li>
              <span className="mr-1.5 font-semibold text-white">3.</span>Copy its <b>Client ID</b>
            </li>
            <li>
              <span className="mr-1.5 font-semibold text-white">4.</span>Paste it in{" "}
              <code className="rounded bg-white/10 px-1 text-xs">.env.local</code> and restart{" "}
              <code className="rounded bg-white/10 px-1 text-xs">npm run dev</code>
            </li>
          </ol>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="https://devportal.jamendo.com"
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-bold text-black transition hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            >
              Open Jamendo developer portal
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <p className="text-xs text-muted">
              Community Uploads below are already live data from your database.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
