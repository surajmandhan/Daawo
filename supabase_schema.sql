-- ============================================================
-- DAAWO App - Supabase Database Setup
-- Run this SQL in your Supabase project: Dashboard > SQL Editor
-- ============================================================

-- 1. PROFILES TABLE
-- Linked to Supabase Auth users
create table if not exists profiles (
  id           uuid primary key references auth.users on delete cascade,
  email        text unique not null,
  full_name    text,
  avatar_url   text,
  created_at   timestamptz default now()
);

-- 2. WATCHLIST TABLE
-- Linked via user_id
create table if not exists watchlist (
  id           bigint primary key generated always as identity,
  user_id      uuid not null references profiles(id) on delete cascade,
  movie_id     integer not null,           -- TMDB movie ID
  title        text not null,
  poster_path  text,
  vote_average numeric(4,2),
  created_at   timestamptz default now(),
  unique(user_id, movie_id)              -- prevent duplicates
);

-- 3. ROW LEVEL SECURITY (RLS)
alter table profiles  enable row level security;
alter table watchlist enable row level security;

-- Profiles policies
create policy "Public profiles are viewable by everyone" on profiles for select using (true);
create policy "Users can insert their own profile" on profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);

-- Watchlist policies
create policy "Users can view their own watchlist" on watchlist for select using (auth.uid() = user_id);
create policy "Users can insert into their own watchlist" on watchlist for insert with check (auth.uid() = user_id);
create policy "Users can delete from their own watchlist" on watchlist for delete using (auth.uid() = user_id);

-- 4. AUTOMATIC PROFILE CREATION
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url');
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

