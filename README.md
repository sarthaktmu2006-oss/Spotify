# Soundify

**Soundify** is a full-stack, Spotify-inspired music streaming app built with Next.js 16. It streams Creative Commons music from the Jamendo catalogue, hosts its own uploads in Supabase, and ships a secure administrator dashboard for managing the catalogue by hand — no external music API required.

> Soundify is an independent educational project. It is not affiliated with, endorsed by, or connected to Spotify, and it ships no Spotify assets.

---

## Table of contents

1. [Project overview and purpose](#1-project-overview-and-purpose)
2. [Features and functionality](#2-features-and-functionality)
3. [Technology stack](#3-technology-stack)
4. [Project folder structure](#4-project-folder-structure)
5. [Installation instructions](#5-installation-instructions)
6. [Environment variable configuration](#6-environment-variable-configuration)
7. [Supabase setup instructions](#7-supabase-setup-instructions)
8. [Development server commands](#8-development-server-commands)
9. [Database and storage configuration](#9-database-and-storage-configuration)
10. [Music upload and management](#10-music-upload-and-management)
11. [Testing and verification](#11-testing-and-verification)
12. [Future improvements](#12-future-improvements)
13. [Security model](#13-security-model)
14. [Troubleshooting](#14-troubleshooting)
15. [Licences and attribution](#15-licences-and-attribution)

---

## 1. Project overview and purpose

Soundify is a working music player with a real backend — not a UI mock-up. Its goals are:

- **Listen** to a large Creative Commons catalogue (Jamendo API v3) through one persistent audio element.
- **Own your music** — an administrator can upload MP3s with cover art and metadata straight into Supabase Storage and Postgres, and those songs immediately behave like any other track in the app: searchable, likeable, playable, addable to playlists.
- **Keep user data private** — every user-owned table is protected by Row Level Security; the browser only ever holds the public (anon/publishable) key.
- **Look the part** — a dark, responsive interface (black canvas, `#121212` panels, `#1ED760` accent) with skeletons, empty states and error states everywhere.

Everything the UI displays comes from a real source: Jamendo, Supabase Storage, or Postgres. There is no seeded fake catalogue and no placeholder audio URL anywhere in the codebase.

---

## 2. Features and functionality

### Listening

- Home page with greeting, quick access tiles and multiple shelves (trending, chill, electronic, pop, rock, hip-hop, jazz & classical, ambient & dance) plus **Community Uploads**.
- Full-length player bar: play/pause, previous/next, shuffle, repeat (off / all / one), seek bar, volume + mute, keyboard shortcuts (`Space`, `←`, `→`, `M`, `S`), progress persisted while navigating.
- Now Playing sheet (mobile-friendly details view) with artwork, credits and Jamendo attribution link.
- Debounced search across Jamendo and your own catalogue, with genre browsing pages.

### Accounts and library

- Email/password sign-up and sign-in (Supabase Auth) with a clear "check your inbox" confirmation state; optional Google/GitHub OAuth once providers are configured.
- **Liked songs** page with optimistic like/unlike.
- **Playlists**: create, rename, make public/private, add/remove tracks, delete, with a public playlist view.
- **Library**: playlists, liked songs and personal uploads in one place.
- Session refresh handled by middleware, so signed-in state survives reloads.

### Catalogue (`/catalogue`)

Built entirely from real rows in `custom_songs`:

- **Recently Added** — newest uploads.
- **Trending Songs** — ranked by real like totals (aggregate only).
- **Popular Artists** — grouped from the artist field, click to filter.
- **Albums** — grouped from the album field, click to filter.
- **Genres** — generated from the genres actually present, with counts.
- **All Songs** — searchable, filterable full list with play, like, add-to-playlist and duration.
- Empty, loading and error states for every section; the page explains how songs get here when the catalogue is empty.

### Administration (`/admin`)

- Gated by membership of the `app_admins` table; everyone else sees an "administrator access required" screen.
- **Upload music**: MP3 (up to 20 MB) + cover art (JPG/PNG/WebP, up to 4 MB), title, artist, album, genre, release year, description.
- **Manage songs**: sortable/searchable table with cover, title, album, year, artist, genre, length, date added and like count; edit metadata; replace audio; replace or remove cover; delete with confirmation.
- Durations are read in the browser from the actual file, uploaded files are rolled back if the database write fails, and replaced media is cleaned out of storage after a successful save.
- Stats row (songs / artists / albums / total likes) and inline status while uploading.
- Every mutation refreshes the home shelf, catalogue and library through a shared store version counter.

### Design and UX

- Custom dark theme tokens (`--color-bg`, `--color-panel`, `--color-accent`, …) in `src/app/globals.css`.
- Accessible dialogs (focus trap, Escape, restore focus), `aria-*` labelling, visible focus rings, skip-to-content link.
- Skeleton loaders, empty states and retryable error states for every asynchronous surface.
- Responsive: sidebars on desktop, bottom navigation on mobile.

---

## 3. Technology stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16.5 (App Router, `src/` directory, Turbopack) |
| Language | TypeScript 5 (strict) |
| UI | React 19, Tailwind CSS 4 |
| State | Zustand 5 (`usePlayer`, `useLibrary`, `useCommunity`, `useUi`) |
| Icons | Lucide React |
| Toasts | Sonner |
| Validation | Zod 4 |
| Backend | Supabase (Postgres, Auth, Storage) via `@supabase/ssr` + `supabase-js` |
| Music catalogue | Jamendo API v3 (server-side route handler) |
| Tooling | ESLint 10 (`eslint-config-next`), `tsc --noEmit` |

No UI kit, no ORM, no extra state library.

---

## 4. Project folder structure

```text
soundify/
├── public/                        static assets (default Next.js icons only)
├── scripts/
│   ├── mock-jamendo.mjs           local Jamendo stub for integration tests
│   └── test-tracks-api.mjs        38-assertion test of /api/tracks
├── supabase/
│   └── schema.sql                 full schema, RLS, triggers, storage policies
├── src/
│   ├── app/
│   │   ├── page.tsx               home (shelves, community uploads)
│   │   ├── catalogue/page.tsx     organised catalogue (recent/trending/artists/albums/genres/all)
│   │   ├── search/page.tsx        debounced search + genre browse
│   │   ├── genre/[slug]/page.tsx  Jamendo genre listing
│   │   ├── liked/page.tsx         liked songs
│   │   ├── library/page.tsx       playlists, likes, personal uploads
│   │   ├── playlist/[id]/page.tsx playlist detail (public or owned)
│   │   ├── admin/page.tsx         administrator gate + dashboard
│   │   ├── api/tracks/route.ts    Jamendo proxy (server key, caching, pagination)
│   │   ├── api/config/route.ts    runtime feature flags for the UI
│   │   ├── auth/callback/route.ts OAuth code exchange
│   │   ├── layout.tsx             root layout, fonts, providers
│   │   ├── globals.css            design tokens + utilities
│   │   └── not-found.tsx          404
│   ├── components/
│   │   ├── admin/                 AdminDashboard, SongFormModal
│   │   ├── auth/                  provider, modal, error listener
│   │   ├── layout/                AppShell, Sidebar, Header, MobileNavigation, UserMenu…
│   │   ├── music/                 shelfs, cards, rows, menus, upload modal…
│   │   ├── player/                 PlayerBar, controls, seek bar, Now Playing sheet
│   │   └── ui/                     Button, Modal, ConfirmDialog, skeletons, states…
│   ├── hooks/                     useApiTracks, useDebouncedValue, useIsAdmin, …
│   ├── lib/
│   │   ├── data.ts                all Supabase reads/writes (likes, playlists, catalogue, admin CRUD)
│   │   ├── storage.ts             upload/replace/delete helpers for the two buckets
│   │   ├── song-form.ts           Zod validation + form mapping
│   │   ├── jamendo.ts             Jamendo adapter (server only)
│   │   ├── env.ts                 env validation with readable errors
│   │   ├── constants.ts           genres, shelves, upload limits
│   │   └── supabase/              browser client, server client, middleware helper
│   ├── store/                     Zustand stores
│   ├── types/music.ts             shared Track / CatalogueSong / row types
│   └── proxy.ts                   Next.js middleware entry (session refresh)
├── .env.local.example
├── eslint.config.mjs
├── next.config.ts
├── package.json
└── tsconfig.json
```

---

## 5. Installation instructions

### Prerequisites

- Node.js **20.9+** (developed on Node 22)
- npm 10+
- A Supabase project (free tier is fine)
- Optional: a Jamendo client id for the external catalogue

### Steps

```bash
# 1. clone
git clone https://github.com/<your-org>/<your-repo>.git
cd soundify

# 2. install dependencies
npm install

# 3. configure environment
cp .env.local.example .env.local
#   → fill in the Supabase URL + public key (see section 6)

# 4. create the database objects
#   → run supabase/schema.sql in the Supabase SQL editor (see section 7)

# 5. start the app
npm run dev
#   http://localhost:3000
```

Then:

1. Sign up in the app (Auth modal → Create account).
2. Promote that account to administrator with the SQL in [section 7.4](#74-make-yourself-an-administrator).
3. Open `/admin` and upload your first song.

---

## 6. Environment variable configuration

Copy `.env.local.example` → `.env.local`. Next.js only loads `.env.local` in development; set the same variables in your hosting provider for production.

| Variable | Required | Scope | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | browser + server | `https://<project-ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅* | browser | Legacy anon JWT key |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | ✅* | browser | New `sb_publishable_…` key (either this or the anon key) |
| `NEXT_PUBLIC_JAMENDO_CLIENT_ID` | optional | browser | Jamendo client id |
| `JAMENDO_CLIENT_ID` | optional | server only | Same id, preferred by `/api/tracks` when present |
| `JAMENDO_API_BASE_URL` | optional | server only | Point the adapter at a stub/proxy (used by `npm run test:api`) |

\* The app reads whichever Supabase public key exists. Both are safe in the browser **because RLS protects the data**; they are not secrets.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
# or, with newer projects:
# NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...

NEXT_PUBLIC_JAMENDO_CLIENT_ID=your_jamendo_client_id
# JAMENDO_CLIENT_ID=your_jamendo_client_id
```

### Never put these in the app

- `SUPABASE_SERVICE_ROLE_KEY` / `sb_secret_…` — bypasses RLS entirely. Only use it in a trusted script or the SQL editor.
- Database passwords, OAuth client secrets.

If Supabase variables are missing or malformed, the app renders a configuration banner instead of crashing, and `/api/config` reports `supabaseConfigured: false`.

---

## 7. Supabase setup instructions

### 7.1 Create the project

1. <https://supabase.com/dashboard> → **New project**.
2. Choose an organisation, name, region and database password.
3. Wait for provisioning to finish.

### 7.2 Add the keys to the app

Dashboard → **Project Settings → API keys** (or the **Connect to your project** modal) → copy:

- **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
- **Publishable key** (or the legacy **anon** key) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 7.3 Run the schema

1. Dashboard → **SQL Editor → New query**.
2. Paste the whole of [`supabase/schema.sql`](supabase/schema.sql) and run it.
3. The script is idempotent — re-running it is safe and is how you apply future updates.

It creates the four application tables, the `app_admins` registry, helper functions, triggers, RLS policies, both storage buckets and the storage policies. See [section 9](#9-database-and-storage-configuration) for details.

### 7.4 Make yourself an administrator

1. Create an account through the app (`/` → *Log in* → *Create account*). If email confirmation is on, confirm the link first.
2. Run this in the SQL editor, with your own email:

```sql
insert into public.app_admins (user_id, email)
select id, email from auth.users where email = 'you@example.com'
on conflict (user_id) do nothing;

-- verify
select a.user_id, a.email, u.email as auth_email
from public.app_admins a
join auth.users u on u.id = a.user_id;
```

3. Reload the app — a **Music manager** entry appears in the sidebar and `/admin` unlocks.

To revoke access: `delete from public.app_admins where user_id = '<uuid>';`

> There is deliberately **no API/policy** that can insert into `app_admins`. Promotion requires the SQL editor or a service-role script, so a normal user cannot escalate their own privileges.

### 7.5 Auth settings

Dashboard → **Authentication → URL configuration**:

- **Site URL**: `http://localhost:3000`
- **Redirect URLs**: `http://localhost:3000/**`, `http://127.0.0.1:3000/**`, plus your production domain (`https://your-app.vercel.app/**`)

Dashboard → **Authentication → Providers → Email**:

- Enable email/password. For local development, turning **Confirm email** off makes sign-up instant; the app also handles the "confirmation required" flow correctly.

OAuth (optional) — **Providers → Google/GitHub**: add client id/secret from the provider console and use `https://<project-ref>.supabase.co/auth/v1/callback` as the provider callback URL. Soundify's `src/app/auth/callback/route.ts` exchanges the code and redirects home. OAuth was **not** exercised in this environment (no provider credentials).

### 7.6 Storage buckets

Created by the schema script (public read, owner-scoped writes):

| Bucket | Public | Size limit | MIME types |
| --- | --- | --- | --- |
| `songs` | yes | 25 MB | `audio/mpeg`, `audio/mp3`, `audio/mpeg3`, `audio/x-mpeg-3` |
| `images` | yes | 5 MB | `image/jpeg`, `image/png`, `image/webp`, `image/gif` |

Client-side limits are stricter (20 MB audio, 4 MB images) and are validated before upload.

---

## 8. Development server commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Next.js dev server with Turbopack on `:3000` |
| `npm run build` | Production build (type-checks as part of the build) |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint over the whole repo |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run mock:jamendo` | Start the local Jamendo stub on `:4010` |
| `npm run test:api` | 38 assertions against `/api/tracks` (needs the stub + dev server) |

Typical quality gate before committing:

```bash
npm run typecheck && npm run lint && npm run build
```

To bind the dev server to all interfaces (containers, preview URLs):

```bash
npm run dev -- -H 0.0.0.0 -p 3000
```

### Deployment (Vercel)

1. Import the repo in Vercel (framework preset: Next.js).
2. Add the environment variables from [section 6](#6-environment-variable-configuration).
3. Deploy, then add the deployment URL to Supabase → Authentication → URL configuration.
4. Re-run `supabase/schema.sql` for any new database project.

---

## 9. Database and storage configuration

### 9.1 Tables

| Table | Purpose | Key columns |
| --- | --- | --- |
| `custom_songs` | the public music catalogue (admin uploads + listener uploads) | `id`, `user_id`, `title`, `author`, `album`, `genre`, `release_year`, `description`, `audio_url`, `image_url`, `duration`, `created_at`, `updated_at` |
| `liked_songs` | one row per user/track like, with a metadata snapshot | `(user_id, track_id)` PK |
| `playlists` | user playlists, optionally public | `id`, `user_id`, `name`, `is_public` |
| `playlist_tracks` | ordered tracks inside a playlist, with a metadata snapshot | `(playlist_id, track_id)` PK |
| `app_admins` | who may manage the entire catalogue | `user_id` PK, `email` |

Track ids are namespaced: `custom:<uuid>` for Supabase rows, `jamendo:<id>` for external tracks.

`custom_songs` limits: title 1–200 characters, artist ≤120, album ≤160, genre ≤40, description ≤2000, release year 1900–2100 (checked in Postgres as well as in Zod).

### 9.2 Row Level Security matrix

| Table | anon | authenticated | admin |
| --- | --- | --- | --- |
| `custom_songs` | select all | select all; insert/update/delete **own rows** | select all; insert/update/delete **any row** |
| `liked_songs` | — | select/insert/delete own | same as authenticated |
| `playlists` | select public | select own or public; write own | same as authenticated |
| `playlist_tracks` | select tracks of public playlists | select/write tracks of own playlists | same as authenticated |
| `app_admins` | — | select **own row only** | select own row only |

`app_admins` has **no** insert/update/delete policies at all.

### 9.3 Helper functions and triggers

| Object | Kind | Purpose |
| --- | --- | --- |
| `public.is_admin(uuid default auth.uid())` | `security definer` SQL function | `true` when the uid is in `app_admins`; used by RLS policies without recursing into `app_admins` |
| `public.track_like_counts()` | `security definer` SQL function | aggregate like counts per `track_id` (no user ids) for "Trending" |
| `public.set_updated_at()` | trigger function | keeps `custom_songs.updated_at` accurate |
| `public.sync_custom_song_refs()` | `security definer` trigger function | on edit, refreshes the denormalised copies in `liked_songs` / `playlist_tracks`; on delete, removes them |

Because of the sync trigger, deleting a song in the admin dashboard also removes it from every listener's liked list and playlists instead of leaving broken links.

### 9.4 Storage policies

| Policy | Applies to | Rule |
| --- | --- | --- |
| `soundify_public_read` | anon, authenticated | read objects in `songs`/`images` |
| `soundify_authenticated_upload` | authenticated | insert only inside your own `<uid>/` folder |
| `soundify_owner_update` / `soundify_owner_delete` | authenticated | update/delete only inside your own folder |
| `soundify_admin_upload` | authenticated admin | insert anywhere in the two buckets |
| `soundify_admin_update` / `soundify_admin_delete` | authenticated admin | update/delete anywhere in the two buckets |

Object paths always start with the uploader's user id (`<uid>/<uuid>.mp3`), which is what makes the owner rules enforceable.

---

## 10. Music upload and management

### 10.1 Administrator flow (recommended)

1. Sign in with an account listed in `app_admins`.
2. Sidebar → **Music manager**, or visit `/admin`.
3. **Upload song** → choose an MP3 (≤20 MB) and optionally a cover (≤4 MB), fill in title (required), artist, album, genre, release year and description.
4. **Publish song**. The row is written to `custom_songs`, the files to `songs`/`images`, and the duration is read from the file itself.

The song is immediately:

- on the home page under **Community Uploads** (newest first),
- in `/catalogue` under *Recently Added*, *All Songs*, its artist, album and genre,
- searchable from `/search` (title and artist),
- playable in the persistent player, likeable, and addable to playlists,
- visible in the uploader's own **Library → Your uploads**.

**Editing**: pencil icon → change metadata, keep or replace audio/cover, remove the cover, save. Replaced files are deleted from storage after the row is updated, and every listener's liked/playlist snapshot is refreshed by a trigger.

**Deleting**: trash icon → confirmation dialog. The database row, storage objects, likes and playlist entries are all removed. This cannot be undone.

**Searching/filtering**: free-text search (title, artist, album, genre), genre filter and sorting (newest, oldest, title, most liked) all run instantly over the loaded catalogue.

### 10.2 Listener uploads

Signed-in listeners can still upload their own track from **Library → Upload** (title + artist + MP3/cover). Those rows are owned by the listener (`custom_songs_insert_own`) and appear in the same catalogue, but a listener can only edit or delete **their own** rows. Administrators can manage everyone's rows.

This is a pre-existing feature and does **not** grant any admin capability. If you want uploads to be reserved strictly for administrators, drop the owner policies in the SQL editor:

```sql
drop policy if exists "custom_songs_insert_own" on public.custom_songs;
drop policy if exists "custom_songs_update_own" on public.custom_songs;
drop policy if exists "custom_songs_delete_own" on public.custom_songs;
```

(listener uploads are also hidden from the UI in that case by removing `UploadModal` from `AppShell`, but the database change above is the actual protection).

### 10.3 Supported formats and limits

- Audio: MP3 (`audio/mpeg`) up to 20 MB, enforced client-side and 25 MB by the bucket.
- Cover art: JPG, PNG, WebP up to 4 MB (bucket also allows GIF, 5 MB).
- Other formats (WAV, FLAC, OGG) are rejected with a clear message, because the `songs` bucket only accepts MP3 MIME types.

### 10.4 Manual SQL alternative

You can still publish a song from the SQL editor, but the files must already exist in the public buckets:

```sql
insert into public.custom_songs
  (user_id, title, author, album, genre, release_year, description,
   audio_url, image_url, duration)
values
  ('<admin-uuid>', 'Track name', 'Artist', 'Album', 'Electronic', 2025, 'Notes',
   'https://<project>.supabase.co/storage/v1/object/public/songs/<uid>/track.mp3',
   'https://<project>.supabase.co/storage/v1/object/public/images/<uid>/cover.jpg',
   214);
```

---

## 11. Testing and verification

### 11.1 Automated checks (run in this environment)

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `npm run typecheck` | ✅ no errors |
| ESLint | `npm run lint` | ✅ 0 problems |
| Production build | `npm run build` | ✅ 12 routes built (`/admin` and `/catalogue` included) |
| Dev server smoke test | `curl` against `/`, `/catalogue`, `/admin`, `/search`, `/library` | ✅ all HTTP 200 |
| Runtime config endpoint | `GET /api/config` | ✅ `{"supabaseConfigured":true,"jamendoConfigured":false}` (no Jamendo key set) |
| Jamendo adapter (stubbed upstream) | `npm run test:api` | ✅ 38/38 assertions |

### 11.2 Database / RLS tests (executed against the live Supabase project)

Using two throw-away identities (an administrator and a normal listener) with `request.jwt.claims` set per role:

| Test | Result |
| --- | --- |
| Listener `is_admin()` | `false` |
| Listener sees 0 rows in `app_admins` | ✅ |
| Listener can read the public catalogue | ✅ |
| Listener update/delete of another user's song | ✅ 0 rows affected (silently filtered) |
| Listener inserting a row for another user | ✅ rejected with `42501` RLS violation |
| Listener cannot insert into `app_admins` | ✅ no policy exists |
| Admin can update another user's song | ✅ 1 row |
| Admin can insert a song | ✅ |
| Listener sees only their own `liked_songs` | ✅ |
| anon sees 0 `liked_songs`, 0 `app_admins`, but full catalogue | ✅ |
| anon `track_like_counts()` | ✅ returns aggregate counts only |
| Admin edit syncs `liked_songs` + `playlist_tracks` snapshots | ✅ title/audio/duration propagated |
| Admin delete removes likes + playlist entries | ✅ 0 rows left behind |
| Storage: listener upload inside own folder | ✅ allowed |
| Storage: listener upload inside another user's folder | ✅ rejected with `42501` |
| Storage: admin upload into a listener's folder | ✅ allowed |

The temporary accounts and rows were deleted afterwards; the database now contains only the schema.

### 11.3 Not verified in this environment (manual checklist for you)

The sandbox has no browser and cannot reach `*.supabase.co` or `api.jamendo.com`, so file-transfer and playback paths could not be driven end-to-end. Please confirm these once, with a real browser and your own project:

1. `/admin` → upload an MP3 + cover; confirm the row, both files and the duration.
2. Play that song in the player and seek through it.
3. Like it, add it to a playlist, and check `/liked`, `/library`, `/catalogue`, `/search`.
4. Edit the title and replace the audio; confirm the player and playlists show the new data.
5. Delete it; confirm it disappears from the catalogue and from your liked songs/playlists.
6. Sign in as a non-admin account and confirm `/admin` shows the "administrator access required" screen.
7. If you configure Jamendo, confirm the external shelves and `/search` results load.
8. If you configure OAuth, confirm the redirect through `/auth/callback`.

Nothing in this README claims those steps have already been executed.

---

## 12. Future improvements

- **Playback telemetry** to rank "Trending" by plays rather than likes only.
- **Album / artist entities** as first-class tables, with dedicated pages and cover art per album.
- **Audio formats** beyond MP3 (requires adding MIME types to the bucket + transcoding).
- **Streaming uploads** and background transcoding for large files (Supabase Edge Functions).
- **Playlist artwork**, collaborative playlists, re-ordering by drag and drop.
- **Admin roles/tiers** (uploader vs. full admin) and an audit log of catalogue changes.
- **Rate-limited, signed URLs** for private catalogues (currently public buckets).
- **Server-side search** (Postgres full-text or `pg_trgm`) once the catalogue grows past the 300-row client limit.
- **Waveform seek bar, lyrics, queue drawer, sleep timer**.
- **Automated E2E** (Playwright + a seeded test project) to cover the upload → play → edit → delete flow.

---

## 13. Security model

- The browser only ever receives `NEXT_PUBLIC_SUPABASE_*` (public) keys; the service-role/secret key is never imported, referenced or documented as a client value.
- Authorisation is enforced by **Postgres RLS**, not by the UI: hiding `/admin` is a convenience, while the policies are what actually stop a non-admin from writing.
- `app_admins` has no write policies; promotion happens only in the SQL editor/service role.
- Admin checks in policies go through a `security definer` function so policies cannot be bypassed or recursed into.
- Uploads are validated by MIME type, extension and size in the client, and again by the bucket (`allowed_mime_types`, `file_size_limit`).
- Storage paths are namespaced per user, so one account cannot overwrite another account's files; admins are the only exception, by design.
- `track_like_counts()` exposes aggregates only — never user ids or per-user data.
- Jamendo calls happen server-side so the client id can stay out of the bundle (public id, but still), and upstream errors are mapped to typed payloads rather than being re-thrown.

---

## 14. Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| "Supabase is not configured" banner | Missing/invalid `NEXT_PUBLIC_SUPABASE_URL` or public key. Fix `.env.local`, restart `npm run dev`. |
| `/admin` says "administrator access required" | Your account is not in `app_admins`. Run the promotion SQL from §7.4 and reload. |
| Upload fails with "new row violates row-level security policy" | Not signed in, not an admin, or the session expired. Sign in again. |
| Upload fails with "mime type … is not supported" | The bucket only accepts MP3 audio and image files; convert the file first. |
| Song plays in the catalogue but 404s | The storage object was removed outside the app. Edit the song and replace the audio. |
| Catalogue shows "The catalogue is empty" | No rows in `custom_songs` yet — upload from `/admin`. |
| Jamendo shelves show a setup panel | `NEXT_PUBLIC_JAMENDO_CLIENT_ID` is empty. Create an app at <https://devportal.jamendo.com>, copy the client id, restart. |
| "Your permissions could not be checked" | Network/RLS problem talking to Supabase; check the browser console and your project status. |
| `column custom_songs.album does not exist` | The schema update has not been applied. Re-run `supabase/schema.sql`, then `notify pgrst, 'reload schema';` in the SQL editor. |
| Songs > 300 do not appear in `/catalogue` | By design: the catalogue loads the newest 300 rows client-side. Raise the limit in `fetchCatalogue()` or move to server-side search. |
| Build fails on env vars | Next.js inlines `NEXT_PUBLIC_*` at build time; make sure they are set in the deployment environment. |

---

## 15. Licences and attribution

- Jamendo tracks are streamed under their own Creative Commons licences. The UI shows artist credits and links back to the original Jamendo track page, as the API terms require. Check each track's `licenseUrl` before republishing.
- Only upload audio you own or have permission to distribute. You are responsible for the music you publish to your own project.
- Lucide icons are ISC licensed; Next.js, React and Tailwind are MIT; Supabase client libraries are Apache-2.0/MIT.
- Soundify is an independent project and is not affiliated with Spotify.
