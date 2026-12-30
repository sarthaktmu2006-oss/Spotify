-- ============================================================================
-- Soundify — database schema, Row Level Security and Storage policies
-- ----------------------------------------------------------------------------
-- Run this whole file in the Supabase SQL editor (Project → SQL → New query).
-- It is idempotent: safe to run again after pulling new changes.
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
-- 2. custom_songs  (the published music catalogue)
-- ----------------------------------------------------------------------------
-- Publicly readable. Written by administrators (admin dashboard) and by any
-- signed-in listener for their own uploads (library → Upload).
-- ============================================================================
create table if not exists public.custom_songs (
  id           uuid        primary key default gen_random_uuid(),
  user_id      uuid        not null references auth.users (id) on delete cascade,
  title        text        not null check (char_length(btrim(title)) between 1 and 200),
  author       text,
  audio_url    text        not null,
  image_url    text,
  duration     integer     not null default 0 check (duration >= 0),
  album        text,
  genre        text,
  release_year integer,
  description  text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Upgrade path for projects created before the catalogue metadata existed.
alter table public.custom_songs
  add column if not exists album        text,
  add column if not exists genre        text,
  add column if not exists release_year integer,
  add column if not exists description  text,
  add column if not exists updated_at   timestamptz not null default now();

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'custom_songs_release_year_check') then
    alter table public.custom_songs
      add constraint custom_songs_release_year_check
      check (release_year is null or release_year between 1900 and 2100);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'custom_songs_text_lengths_check') then
    alter table public.custom_songs
      add constraint custom_songs_text_lengths_check
      check (
        (author      is null or char_length(author)      <= 120) and
        (album       is null or char_length(album)       <= 160) and
        (genre       is null or char_length(genre)       <= 40)  and
        (description is null or char_length(description) <= 2000)
      );
  end if;
end $$;

create index if not exists custom_songs_created_idx on public.custom_songs (created_at desc);
create index if not exists custom_songs_user_idx    on public.custom_songs (user_id);
create index if not exists custom_songs_genre_idx   on public.custom_songs (genre);
create index if not exists custom_songs_author_idx  on public.custom_songs (lower(author));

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
-- 5. app_admins  (who may manage the whole catalogue)
-- ----------------------------------------------------------------------------
-- Rows are created only from the SQL editor or a service-role script: there is
-- intentionally no insert/update/delete policy, so no client can self-promote.
-- ============================================================================
create table if not exists public.app_admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 6. Row Level Security
-- ============================================================================
alter table public.liked_songs     enable row level security;
alter table public.custom_songs    enable row level security;
alter table public.playlists       enable row level security;
alter table public.playlist_tracks enable row level security;
alter table public.app_admins      enable row level security;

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
-- Catalogue metadata is public so every visitor can browse and stream it.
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

-- Security-definer helper: policies can check admin membership without
-- recursing into app_admins' own RLS.
create or replace function public.is_admin(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.app_admins a where a.user_id = uid);
$$;

revoke all on function public.is_admin(uuid) from public;
grant execute on function public.is_admin(uuid) to anon, authenticated;

-- Administrators may manage every catalogue row (in addition to the owner
-- policies above, which keep normal listener uploads working).
drop policy if exists "custom_songs_admin_insert" on public.custom_songs;
create policy "custom_songs_admin_insert"
  on public.custom_songs for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "custom_songs_admin_update" on public.custom_songs;
create policy "custom_songs_admin_update"
  on public.custom_songs for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "custom_songs_admin_delete" on public.custom_songs;
create policy "custom_songs_admin_delete"
  on public.custom_songs for delete
  to authenticated
  using (public.is_admin());

-- ------------------------------ app_admins --------------------------------
-- A signed-in user may read only their own admin row (enough to gate the UI).
drop policy if exists "app_admins_select_self" on public.app_admins;
create policy "app_admins_select_self"
  on public.app_admins for select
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
-- 7. Triggers: timestamps and denormalised copies
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists custom_songs_set_updated_at on public.custom_songs;
create trigger custom_songs_set_updated_at
  before update on public.custom_songs
  for each row execute function public.set_updated_at();

-- liked_songs and playlist_tracks keep a copy of the track metadata for fast
-- reads. This trigger keeps those copies in step with edits and removes them
-- when a song is deleted from the catalogue.
create or replace function public.sync_custom_song_refs()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  ref text := 'custom:' || old.id::text;
begin
  if tg_op = 'DELETE' then
    delete from public.liked_songs     where track_id = ref;
    delete from public.playlist_tracks where track_id = ref;
  elsif tg_op = 'UPDATE' then
    update public.liked_songs
       set title = new.title, author = new.author, image_url = new.image_url,
           audio_url = new.audio_url, duration = new.duration
     where track_id = ref;
    update public.playlist_tracks
       set title = new.title, author = new.author, image_url = new.image_url,
           audio_url = new.audio_url, duration = new.duration
     where track_id = ref;
  end if;
  return null;
end;
$$;

revoke all on function public.sync_custom_song_refs() from public;

drop trigger if exists custom_songs_sync_refs on public.custom_songs;
create trigger custom_songs_sync_refs
  after update or delete on public.custom_songs
  for each row execute function public.sync_custom_song_refs();

-- ============================================================================
-- 8. Public like totals for the catalogue ("Trending")
-- ----------------------------------------------------------------------------
-- Aggregates only: exposes how many likes a track has, never who liked it.
-- ============================================================================
create or replace function public.track_like_counts()
returns table (track_id text, like_count integer)
language sql
stable
security definer
set search_path = public
as $$
  select l.track_id, count(*)::integer
    from public.liked_songs l
   group by l.track_id;
$$;

revoke all on function public.track_like_counts() from public;
grant execute on function public.track_like_counts() to anon, authenticated;

-- ============================================================================
-- 9. Storage buckets: songs + images (public read, owner-scoped writes)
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

-- Administrators may read, write and delete media in any folder of the two
-- buckets, which is what makes "replace the audio/cover" work on any upload.
drop policy if exists "soundify_admin_upload" on storage.objects;
create policy "soundify_admin_upload"
  on storage.objects for insert
  to authenticated
  with check (bucket_id in ('songs', 'images') and public.is_admin());

drop policy if exists "soundify_admin_update" on storage.objects;
create policy "soundify_admin_update"
  on storage.objects for update
  to authenticated
  using (bucket_id in ('songs', 'images') and public.is_admin())
  with check (bucket_id in ('songs', 'images') and public.is_admin());

drop policy if exists "soundify_admin_delete" on storage.objects;
create policy "soundify_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id in ('songs', 'images') and public.is_admin());

-- ============================================================================
-- 10. Making yourself an administrator (run once, after signing up)
-- ----------------------------------------------------------------------------
--   insert into public.app_admins (user_id, email)
--   select id, email from auth.users where email = 'you@example.com'
--   on conflict (user_id) do nothing;
--
-- Verify with:
--   select * from public.app_admins;
-- ============================================================================
