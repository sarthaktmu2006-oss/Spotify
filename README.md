# Soundify 🎧

A complete, production-quality music streaming web app inspired by Spotify — built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS v4**, **Zustand**, **Supabase** (Auth + Postgres + Storage) and the **Jamendo Music API v3**.

Soundify streams Creative Commons music from independent artists, lets listeners like songs, build playlists, upload their own MP3s, and keeps one persistent audio player running while you move around the app.

> **Soundify is an independent demo project.** It is not affiliated with, endorsed by, or connected to Spotify. All branding, naming and artwork placeholders are original.

---

## 1. What is inside

| Area | Implementation |
| --- | --- |
| Framework | Next.js **16.5.3** App Router, React **19.3**, TypeScript (strict) |
| Styling | Tailwind CSS **v4** with a custom Spotify-inspired dark theme in `src/app/globals.css` |
| State | Zustand stores: `usePlayer`, `useLibrary`, `useCommunity`, `useUi` |
| Icons | Lucide React |
| Auth | Supabase Auth via `@supabase/supabase-js` + cookie-based SSR sessions with `@supabase/ssr` |
| Database | Supabase Postgres with Row Level Security on every table |
| Storage | Supabase Storage buckets `songs` and `images` with owner-scoped write policies |
| Catalog | Jamendo API v3 `/tracks` (server-side only, cached shelves, paginated search) |
| Playback | One module-level `HTMLAudioElement` shared by the whole app |
| Notifications | Sonner |
| Validation | Zod (API query params, auth form, playlist form) + file type/size validation for uploads |

### Code map

```text
.
├── public/
├── scripts/
│   ├── mock-jamendo.mjs          # Jamendo-shaped stub for offline integration tests
│   └── test-tracks-api.mjs       # 38 assertions against /api/tracks
├── supabase/
│   └── schema.sql                # Tables, indexes, RLS policies, buckets, storage policies
├── src/
│   ├── app/
│   │   ├── api/tracks/route.ts   # GET /api/tracks (shelf | search | genre, paginated)
│   │   ├── auth/callback/route.ts# OAuth / email-confirmation PKCE exchange
│   │   ├── genre/[slug]/page.tsx # Paginated genre browsing
│   │   ├── liked/page.tsx        # Liked Songs
│   │   ├── library/page.tsx      # Playlists, uploads, saved music
│   │   ├── playlist/[id]/page.tsx# Playlist detail (owner + public read-only)
│   │   ├── search/page.tsx       # Debounced live search + genre browse
│   │   ├── globals.css           # Theme tokens, scrollbars, range sliders, animations
│   │   ├── layout.tsx            # Root layout (persistent shell + player)
│   │   ├── not-found.tsx
│   │   └── page.tsx              # Home: greeting, quick access, 9 live shelves
│   ├── components/
│   │   ├── auth/                 # AuthProvider, AuthModal, AuthErrorListener
│   │   ├── layout/               # AppShell, Sidebar, Header, MobileNavigation, UserMenu…
│   │   ├── music/                # SongCard, TrackRow, TrackList, ShelfSection, modals…
│   │   ├── player/               # PlayerEngine, PlayerBar, NowPlayingSheet, SeekBar…
│   │   └── ui/                   # Button, Modal, Slider, Skeleton, EmptyState, CoverImage…
│   ├── hooks/                    # useApiTracks, useDebouncedValue, useGreeting
│   ├── lib/
│   │   ├── api-client.ts         # Typed client for /api/tracks
│   │   ├── audio.ts              # Singleton HTMLAudioElement + error mapping
│   │   ├── constants.ts          # Genres, shelves, upload limits
│   │   ├── data.ts               # All Supabase reads/writes (RLS enforced)
│   │   ├── env.ts                # Environment validation with readable messages
│   │   ├── jamendo.ts            # Jamendo v3 adapter, normalisation, error mapping
│   │   ├── utils.ts              # cn, formatters, greeting, dedupe
│   │   └── supabase/            # client.ts, server.ts, middleware.ts
│   ├── proxy.ts                  # Next 16 proxy = session refresh (middleware)
│   ├── store/                    # usePlayer, useLibrary, useCommunity, useUi
│   └── types/music.ts            # Shared Track / Playlist / API types
├── .env.local.example
├── .gitignore
├── next.config.ts
├── package.json
└── README.md
```

---

## 2. Features

### Listening

- **Home** — time-aware greeting, Liked Songs quick access, recent playlists, and nine shelves (Trending Now, Chill & Lo-Fi, Electronic & Beats, Pop, Rock & Alternative, Hip-Hop, Jazz & Classical, Ambient & Dance, Community Uploads) with real Jamendo data, skeleton loaders, empty and error states, plus a **Play all** control that loads the shelf into the queue.
- **Search** — 350 ms debounced search across Jamendo (track *and* artist queries merged and de-duplicated) plus community uploads; keyboard navigation with ↑/↓, genre browse cards when the box is empty.
- **Genre pages** — paginated browsing (`Load more`) using Jamendo fuzzy tags.
- **Player** — one persistent `HTMLAudioElement` mounted in the root layout, so playback survives route changes. Shuffle, Repeat Off / All / One, previous/next, seek, volume + mute (persisted in `localStorage`), buffering indicator, playback-error reporting, Media Session metadata, and keyboard shortcuts (`Space`, `←`, `→`, `M`).
- **Now Playing sheet** — full-screen mobile player with large artwork, seek bar, transport controls, volume, like button, “Up next” queue and attribution links.

### Accounts and library

- Email/password **sign up**, **log in**, **log out**, password visibility toggle, inline Zod validation, loading and error states.
- **Google and GitHub OAuth** wired through `supabase.auth.signInWithOAuth` → `/auth/callback` (needs provider credentials in the Supabase dashboard — see §7).
- **Session persistence & refresh** through `@supabase/ssr` cookies plus a root `proxy.ts` that refreshes the session on every request. Auth state changes re-render the UI automatically.
- **Liked Songs** — purple gradient header, live count, total runtime, Play all, unlike from the row menu, skeletons, empty state, login prompt when signed out.
- **Playlists** — create, rename, edit description, toggle public/private, delete (with confirmation), add/remove tracks, play individual tracks or the whole playlist. Persisted in Postgres.
- **Uploads** — MP3 (≤ 20 MB) plus optional cover (≤ 4 MB, JPG/PNG/WebP), browser-read duration, storage upload into your own `user-id/` folder, metadata insert, orphan cleanup if the insert fails, instant playback and a refreshed Community Uploads shelf.
- **Your Library** — playlists, saved music and your uploads in one place.

### Design and UX

- True black `#000000` canvas, `#121212` panels, `#1ED760` accent, secondary text tokens, rounded cards, custom dark scrollbars, shimmer skeletons, subtle hover/active states, focus rings everywhere.
- Desktop: 288 px sidebar, sticky header with back/forward, independently scrolling content, player pinned to the bottom.
- Mobile: compact header, bottom navigation (Home / Search / Your Library), mini-player above it that opens the full-screen Now Playing sheet, no horizontal overflow.

---

## 3. Requirements

- Node.js **20.9+** (verified on Node 22)
- npm 10+
- A Supabase project (free tier is enough)
- A Jamendo developer client id (free)
- Optional: Google / GitHub OAuth apps for social login

---

## 4. Installation

```bash
git clone <your-repo-url>
cd Spotify            # repository root is the Soundify app
npm install
```

Dependencies installed:

```bash
npm install zustand lucide-react @supabase/supabase-js @supabase/ssr zod sonner clsx tailwind-merge
```

Scripts:

| Command | What it does |
| --- | --- |
| `npm run dev` | Next dev server (Turbopack) on <http://localhost:3000> |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint (Next core-web-vitals + TypeScript rules) |
| `npm run typecheck` | `tsc --noEmit` |

---

## 5. Environment variables

Copy the example file and fill it in:

```bash
cp .env.local.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_JAMENDO_CLIENT_ID=your_jamendo_client_id

# Optional, server-only alias for the Jamendo id (takes precedence).
# JAMENDO_CLIENT_ID=your_jamendo_client_id

# Optional: point the adapter at a proxy/stub (used by the integration test).
# JAMENDO_API_BASE_URL=http://127.0.0.1:4010/v3.0/tracks/
```

Notes:

- Only the **anon / publishable** key is used. The **service_role** key is never referenced anywhere in the codebase.
- The Jamendo client id is read **server-side only** inside `/api/tracks`; the browser never calls Jamendo directly.
- If `NEXT_PUBLIC_SUPABASE_*` is missing the app renders a “Configuration required” banner instead of crashing.
- If `NEXT_PUBLIC_JAMENDO_CLIENT_ID` / `JAMENDO_CLIENT_ID` is empty, `GET /api/config` reports `jamendoConfigured: false` and the home and genre pages show a **“Music catalogue not connected yet”** panel with the exact steps to get a free Jamendo Client ID (the Jamendo shelves are hidden instead of showing errors). The shelf endpoints still answer `503 MISSING_CLIENT_ID` if called directly.
- Supabase’s dashboard now labels the public key **publishable key** (`sb_publishable_…`). Both styles are accepted: `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` or the legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` (`src/lib/env.ts` reads whichever is present).

---

## 6. Supabase setup

### 6.1 Create the project

1. Go to <https://supabase.com/dashboard> → **New project**.
2. Copy **Project URL** and **anon public key** from *Project Settings → API* into `.env.local`.

### 6.2 Run the schema

1. Open **SQL Editor** → **New query**.
2. Paste the whole of [`supabase/schema.sql`](supabase/schema.sql) and run it.
3. The script is idempotent: tables use `IF NOT EXISTS`, policies are dropped and recreated, buckets are upserted, so it is safe to run again.

What it creates:

| Table | Purpose | Key |
| --- | --- | --- |
| `liked_songs` | Per-user liked tracks (full metadata snapshot) | `(user_id, track_id)` |
| `custom_songs` | Community uploads, public metadata | `id uuid` |
| `playlists` | User playlists with public/private flag | `id uuid` |
| `playlist_tracks` | Tracks inside playlists (`source` = `jamendo` \| `custom`) | `(playlist_id, track_id)` |

### 6.3 Storage buckets

The SQL also creates both buckets and their policies, so no dashboard clicking is required. To verify: **Storage** → you should see `songs` (public, 25 MB limit, audio MIME types) and `images` (public, 5 MB limit, image MIME types).

If you prefer creating them by hand:

1. **Storage → New bucket** → name `songs`, enable **Public bucket**, set file size limit `26214400`, allowed MIME types `audio/mpeg, audio/mp3`.
2. Same for `images` with limit `5242880` and `image/jpeg, image/png, image/webp`.
3. Re-run `supabase/schema.sql` so the storage policies are (re)created.

### 6.4 RLS matrix (enforced in the database, not the UI)

| Table | SELECT | INSERT | UPDATE | DELETE |
| --- | --- | --- | --- | --- |
| `liked_songs` | own rows | own rows | – | own rows |
| `custom_songs` | everyone (anon + auth) | owner only | owner only | owner only |
| `playlists` | owner **or** `is_public` | owner only | owner only | owner only |
| `playlist_tracks` | parent playlist is public **or** owned | parent playlist owner | parent playlist owner | parent playlist owner |

Storage policies:

- `songs` and `images` are publicly readable.
- Writes require `auth.role() = 'authenticated'` **and** the first path segment to equal `auth.uid()`, so a user can only create/overwrite/delete inside `user-id/….mp3`.
- File size and MIME type are additionally enforced by the buckets themselves.

### 6.5 Auth settings used by this project

In **Authentication → Providers / URL configuration**:

- **Site URL**: `http://localhost:3000` for local work, and your production URL after deploying.
- **Redirect URLs**: add `http://localhost:3000/**`, your Vercel domain `https://your-app.vercel.app/**`, and — for Arena/e2b previews — `https://*-*.e2b.app/**`.
- **Email provider**: enabled. `mailer_autoconfirm` is on for this project so sign-up logs you straight in; turn it off in production if you want email confirmation.
- Minimum password length 6 (matches the client-side Zod schema).

---

## 7. OAuth setup (Google / GitHub)

The client code is complete (`signInWithOAuth` + `/auth/callback` + `exchangeCodeForSession`). **No provider credentials exist for this project yet**, so the buttons currently return Supabase’s “provider is not enabled / missing client id” error until you do the following.

### Google

1. <https://console.cloud.google.com> → create/pick a project.
2. **APIs & Services → OAuth consent screen** → External → fill app name + support email.
3. **Credentials → Create credentials → OAuth client ID → Web application**.
4. **Authorized JavaScript origins**: `http://localhost:3000`, `https://<your-domain>`.
5. **Authorized redirect URI**: `https://<project-ref>.supabase.co/auth/v1/callback`.
6. Copy client ID + secret into Supabase **Authentication → Providers → Google**, enable it, save.
7. Add your app and preview domains to the Supabase redirect allow-list (§6.5).

### GitHub

1. <https://github.com/settings/developers> → **New OAuth App**.
2. Homepage URL: your app URL. **Authorization callback URL**: `https://<project-ref>.supabase.co/auth/v1/callback`.
3. Put the client ID + secret into Supabase **Authentication → Providers → GitHub**, enable it.
4. Add the redirect URLs as above.

The callback route only accepts same-origin relative `next` targets, so it cannot be used as an open redirect.

---

## 8. Jamendo setup

1. Create a free account at <https://devportal.jamendo.com>.
2. **Register your application** (name + description) and copy the **Client ID**.
3. Put it in `.env.local` as `NEXT_PUBLIC_JAMENDO_CLIENT_ID` (or `JAMENDO_CLIENT_ID`), then restart the dev server.

How the integration works (`src/lib/jamendo.ts` → `src/app/api/tracks/route.ts`):

- Endpoint: `https://api.jamendo.com/v3.0/tracks/` with only documented parameters:
  `client_id`, `format=json`, `limit` (≤ 200), `offset`, `include=musicinfo licenses`, `audioformat=mp32`, `imagesize=400`, `type=single+albumtrack`, `fullcount=true`, `order`, `fuzzytags`, `namesearch`, `artist_name`.
- **Trending**: `order=popularity_total`.
- **Genres/shelves**: `fuzzytags` (OR semantics), e.g. `chill+lofi`, `electronic+beats`, `hiphop+hip-hop`, `jazz+classical`.
- **Live search**: two parallel requests — `namesearch=<q>` (titles) and `artist_name=<q>` (artists) — merged and de-duplicated, title matches first.
- **Pagination**: offset-based, `results_fullcount` drives `hasMore`; the genre page exposes “Load more”.
- **Normalisation**: everything becomes the shared `Track` type with a namespaced id (`jamendo:12345` vs `custom:<uuid>`), so ids can never collide. Rows without a playable `audio` URL are dropped, missing artwork falls back to a gradient placeholder.
- **Errors**: missing client id (503 `MISSING_CLIENT_ID`), invalid response, 429 rate limit, network failure, upstream rejection and empty results are all mapped to typed payloads the UI renders.
- **Caching**: shelves are cached for 5 minutes (`fetch` revalidate + `Cache-Control: s-maxage`), searches are `no-store`.
- **Attribution**: `shareurl` and `license_ccurl` are preserved on every track and surfaced in the track menu (“Open on Jamendo”), the Now Playing sheet and the home footer, as required by Jamendo’s terms.

Jamendo’s non-commercial terms apply: credit the artist and Jamendo, link back to the track page, don’t build a download/offline caching service. Soundify streams only and never offers downloads.

---

## 9. Run locally

```bash
cp .env.local.example .env.local   # fill in values
npm install
npm run dev                        # http://localhost:3000
```

Then, in the browser:

1. Home loads shelves from `/api/tracks` (or shows the configuration error if the Jamendo id is missing).
2. Sign up with any email + password (≥ 6 chars) once Supabase is configured.
3. Like a song → it appears in **Liked Songs** and the sidebar count.
4. Create a playlist → open it → add songs from any track menu (⋯ → *Add to playlist*).
5. **Upload music** → pick an MP3 (+ optional cover) → it plays immediately and appears under *Community Uploads*, in search and in *Your Library*.

---

## 10. Production build & deployment (Vercel)

```bash
npm run lint
npm run typecheck
npm run build
npm run start   # verify the production build locally
```

Vercel:

1. Push the repository to GitHub and **Import** it in Vercel.
2. Framework preset: **Next.js** (build `npm run build`, output auto-detected).
3. Add the three environment variables from §5 (plus the optional ones) for *Production* and *Preview*.
4. Deploy, then add your Vercel domain to Supabase **Site URL / Redirect URLs** (§6.5) and to the OAuth providers (§7).
5. Ensure the Supabase project is not paused; uploads/auth/REST calls happen directly from the browser to Supabase.

---

## 11. Security notes

- **RLS on every user-owned table** (verified with SQL tests, see §12).
- **No service-role key** in the client, the repo, or any route.
- **Never trust client-supplied user ids**: `user_id` always comes from the validated session (`auth.uid()`), and every insert policy re-checks it with `WITH CHECK`.
- Uploads are validated for MIME type, extension, and size in the browser **and** by bucket configuration; storage policies bind writes to `auth.uid()` folders.
- The OAuth callback whitelists relative `next` paths.
- Password handling is entirely Supabase Auth (no custom password storage).
- All third-party catalogue calls go through the server route, Zod validates query params (`limit` ≤ 40, `offset` ≤ 5000, enum modes), and user search text is sanitised before being used in PostgREST `ilike` filters.

---

## 12. Testing & verification

Run the checks:

```bash
npm run lint        # ✅ 0 errors, 0 warnings
npm run typecheck   # ✅ clean
npm run build       # ✅ compiled + prerendered
```

### What was actually executed and verified here

| Check | Result |
| --- | --- |
| `npm run lint` / `typecheck` / `build` | Pass. Routes: `/`, `/search`, `/liked`, `/library`, `/genre/[slug]`, `/playlist/[id]`, `/api/tracks`, `/auth/callback`, `/_not-found` |
| SSR of every page (`curl` against the dev server) | All 200 |
| `/api/tracks` against a Jamendo-shaped stub (`node scripts/test-tracks-api.mjs`) | **38/38 assertions pass** — normalization, namespaced ids, unplayable-track filtering, `order=popularity_total`, `mp32`, `imagesize=400`, `include=musicinfo licenses`, pagination/`hasMore`, dual `namesearch`+`artist_name` search, empty results, 400 validation for unknown shelf/genre/mode, upstream failure mapping, cache headers |
| Missing Jamendo key behaviour | `/api/tracks` returns `503 MISSING_CLIENT_ID` with a readable message and the UI shows an inline error state instead of fake data |
| RLS in the real database (SQL as `authenticated`/`anon` with JWT claims) | ✅ cross-user insert into `liked_songs`/`playlist_tracks` rejected (42501); foreign playlist update/delete affected **0 rows**; user A saw only 1 playlist (B's public one), 1 public playlist track, 1 like (own) and 1 public custom song; `anon` sees public playlists + public custom songs but **0** liked songs; storage insert into another user's folder rejected; `storage.foldername()` policy expression resolves to the owner id |
| Cascade cleanup | Deleting the test users removed their likes, playlists, playlist tracks and uploads |
| Auth project configuration | Site URL + redirect allow-list (`localhost`, `*.e2b.app`, `*.vercel.app`) applied via the Supabase API |

### What could **not** be verified in this environment

- **Live Jamendo requests.** This sandbox's egress only allows a small allow-list of hosts, so `api.jamendo.com` is unreachable and **no Jamendo client id was available**. The adapter is verified against a stub that mirrors the documented response shape, not against the live API. Add a real client id and the same code path runs unchanged.
- **Browser end-to-end tests** (clicking play, real audio decoding, mobile sheet interactions). No browser binary could be downloaded into the sandbox. The UI logic, store transitions and event wiring were reviewed and type-checked, but not exercised in a real browser here.
- **Supabase sign-up / login / upload flows from the UI.** The sandbox cannot reach `https://<project>.supabase.co` (your browser can — all Supabase traffic is client-side). Database behaviour was verified directly in Postgres instead, and email signup is enabled with auto-confirm.
- **Google / GitHub OAuth.** No provider credentials exist; the flow is implemented but untested until §7 is completed.

---

## 13. Troubleshooting

| Symptom | Fix |
| --- | --- |
| “Configuration required: NEXT_PUBLIC_SUPABASE_URL is missing” | Create `.env.local` from the example and restart `npm run dev`. |
| Shelves show “The Jamendo client id is not configured” | Add `NEXT_PUBLIC_JAMENDO_CLIENT_ID` and restart. |
| Shelves show “Could not reach the Jamendo catalog” | Network/proxy blocks outbound HTTPS; allow `api.jamendo.com`. |
| Upload fails with “new row violates row-level security policy” | Run the latest `supabase/schema.sql` (storage + table policies). |
| OAuth returns “provider is not enabled” | Configure the provider in Supabase (§7). |
| Login redirects to `/?auth_error=...` | Redirect URL not allow-listed in Supabase (§6.5). |

---

## 14. Licences & attribution

- Music metadata and streams courtesy of **Jamendo** and the artists on it; each track links to its Jamendo page and shows its Creative Commons licence link where available.
- Artist name and track title are displayed on every card, row and player surface.
- Soundify itself is a demo project: no Spotify trademarks, logos or audio are used.
