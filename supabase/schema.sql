-- ============================================================================
-- Soundify — Database schema, Row Level Security and Storage policies
-- ----------------------------------------------------------------------------
-- Safe to run repeatedly in the Supabase SQL Editor.
-- Requires the `pgcrypto` extension for gen_random_uuid() (enabled below).
-- ============================================================================

create extension if not exists pgcrypto;

-- ============================================================================
-- 1. liked_songs
-- ============================================================================
create table if not exists public.liked_songs (
  user_id    uuid        not null references auth.users (id) on delete cascade,
  track_id   text        not null,
  title      text        not null,
  author     text,
  image_url  text,
  audio_url  text        not null,
  duration   integer     not null default 0 check (duration >= 0),
  created_at timestamptz not null default now(),
  primary key (user_id, track_id)
);

create index if not exists liked_songs_user_created_idx
  on public.liked_songs (user_id, created_at desc);

-- ============================================================================
-- 2. custom_songs  (community uploads)
-- ============================================================================
create table if not exists public.custom_songs (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null references auth.users (id) on delete cascade,
  title      text        not null check (char_length(btrim(title)) between 1 and 200),
  author     text,
  audio_url  text        not null,
  image_url  text,
  duration   integer     not null default 0 check (duration >= 0),
  created_at timestamptz not null default now()
);

create index if not exists custom_songs_created_idx
  on public.custom_songs (created_at desc);
create index if not exists custom_songs_user_idx
  on public.custom_songs (user_id);

-- ============================================================================
-- 3. playlists
-- ============================================================================
create table if not exists public.playlists (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        not null references auth.users (id) on delete cascade,
  name        text        not null check (char_length(btrim(name)) between 1 and 120),
  description text,
  image_url   text,
  is_public   boolean     not null default false,
  created_at  timestamptz not null default now()
);

create index if not exists playlists_user_created_idx
  on public.playlists (user_id, created_at desc);

-- ============================================================================
-- 4. playlist_tracks
-- ============================================================================
create table if not exists public.playlist_tracks (
  playlist_id uuid        not null references public.playlists (id) on delete cascade,
  track_id    text        not null,
  title       text        not null,
  author      text,
  image_url   text,
  audio_url   text        not null,
  duration    integer     not null default 0 check (duration >= 0),
  source      text        not null default 'jamendo'
                          check (source in ('jamendo', 'custom')),
  position    integer     not null default 0,
  created_at  timestamptz not null default now(),
  primary key (playlist_id, track_id)
);

create index if not exists playlist_tracks_position_idx
  on public.playlist_tracks (playlist_id, position);

-- ============================================================================
-- 5. Row Level Security
-- ============================================================================
alter table public.liked_songs     enable row level security;
alter table public.custom_songs    enable row level security;
alter table public.playlists       enable row level security;
alter table public.playlist_tracks enable row level security;

-- ---------------------------- liked_songs ---------------------------------
drop policy if exists "liked_songs_select_own" on public.liked_songs;
create policy "liked_songs_select_own"
  on public.liked_songs for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "liked_songs_insert_own" on public.liked_songs;
create policy "liked_songs_insert_own"
  on public.liked_songs for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "liked_songs_delete_own" on public.liked_songs;
create policy "liked_songs_delete_own"
  on public.liked_songs for delete
  to authenticated
  using (auth.uid() = user_id);

-- --------------------------- custom_songs ---------------------------------
-- Metadata of community uploads is publicly readable so that every visitor can
-- discover and stream them. Write access is strictly owner-only.
drop policy if exists "custom_songs_select_public" on public.custom_songs;
create policy "custom_songs_select_public"
  on public.custom_songs for select
  to anon, authenticated
  using (true);

drop policy if exists "custom_songs_insert_own" on public.custom_songs;
create policy "custom_songs_insert_own"
  on public.custom_songs for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "custom_songs_update_own" on public.custom_songs;
create policy "custom_songs_update_own"
  on public.custom_songs for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "custom_songs_delete_own" on public.custom_songs;
create policy "custom_songs_delete_own"
  on public.custom_songs for delete
  to authenticated
  using (auth.uid() = user_id);

-- ------------------------------ playlists ---------------------------------
drop policy if exists "playlists_select_own_or_public" on public.playlists;
create policy "playlists_select_own_or_public"
  on public.playlists for select
  to anon, authenticated
  using (is_public or auth.uid() = user_id);

drop policy if exists "playlists_insert_own" on public.playlists;
create policy "playlists_insert_own"
  on public.playlists for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "playlists_update_own" on public.playlists;
create policy "playlists_update_own"
  on public.playlists for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "playlists_delete_own" on public.playlists;
create policy "playlists_delete_own"
  on public.playlists for delete
  to authenticated
  using (auth.uid() = user_id);

-- ---------------------------- playlist_tracks -----------------------------
-- Visible when the parent playlist is yours or is public.
drop policy if exists "playlist_tracks_select_visible" on public.playlist_tracks;
create policy "playlist_tracks_select_visible"
  on public.playlist_tracks for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.playlists p
      where p.id = playlist_tracks.playlist_id
        and (p.is_public or p.user_id = auth.uid())
    )
  );

-- Only the owner of the parent playlist may modify its tracks.
drop policy if exists "playlist_tracks_insert_owner" on public.playlist_tracks;
create policy "playlist_tracks_insert_owner"
  on public.playlist_tracks for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.playlists p
      where p.id = playlist_tracks.playlist_id
        and p.user_id = auth.uid()
    )
  );

drop policy if exists "playlist_tracks_update_owner" on public.playlist_tracks;
create policy "playlist_tracks_update_owner"
  on public.playlist_tracks for update
  to authenticated
  using (
    exists (
      select 1
      from public.playlists p
      where p.id = playlist_tracks.playlist_id
        and p.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.playlists p
      where p.id = playlist_tracks.playlist_id
        and p.user_id = auth.uid()
    )
  );

drop policy if exists "playlist_tracks_delete_owner" on public.playlist_tracks;
create policy "playlist_tracks_delete_owner"
  on public.playlist_tracks for delete
  to authenticated
  using (
    exists (
      select 1
      from public.playlists p
      where p.id = playlist_tracks.playlist_id
        and p.user_id = auth.uid()
    )
  );

-- ============================================================================
-- 6. Storage buckets: songs + images (public read, owner-scoped writes)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('songs',  'songs',  true, 26214400, array['audio/mpeg', 'audio/mp3', 'audio/mpeg3', 'audio/x-mpeg-3']),
  ('images', 'images', true, 5242880,  array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Public read access for both buckets.
drop policy if exists "soundify_public_read" on storage.objects;
create policy "soundify_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id in ('songs', 'images'));

-- Authenticated uploads, restricted to the caller's own <uid>/ folder.
drop policy if exists "soundify_authenticated_upload" on storage.objects;
create policy "soundify_authenticated_upload"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id in ('songs', 'images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Owners may only overwrite files inside their own folder.
drop policy if exists "soundify_owner_update" on storage.objects;
create policy "soundify_owner_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id in ('songs', 'images')
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id in ('songs', 'images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Owners may only delete files inside their own folder.
drop policy if exists "soundify_owner_delete" on storage.objects;
create policy "soundify_owner_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id in ('songs', 'images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );
