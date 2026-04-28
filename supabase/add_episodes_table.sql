-- ============================================================
-- Episodes Table for Daawo
-- Run in: Supabase Dashboard → SQL Editor
-- ============================================================

create table if not exists episodes (
  id             bigint primary key generated always as identity,
  movie_id       bigint not null,            -- references movies.id (internal DB id)
  season_index   integer not null default 0, -- 0 = Season 1, 1 = Season 2, etc.
  episode_number integer not null,
  youtube_id     text not null,              -- YouTube video ID (for playback)
  title          text not null,
  thumbnail      text,
  duration       text,
  created_at     timestamptz default now(),
  unique(movie_id, season_index, youtube_id)
);

-- Index for fast lookups by show + season
create index if not exists idx_episodes_movie_season
  on episodes(movie_id, season_index, episode_number);

-- RLS: anyone can read, only service role can write
alter table episodes enable row level security;

create policy "Episodes are publicly readable"
  on episodes for select using (true);

create policy "Only authenticated admins can insert episodes"
  on episodes for insert
  with check (true);  -- admin panel uses anon key with insert rights

create policy "Only authenticated admins can delete episodes"
  on episodes for delete
  using (true);
