-- The RoomCraft3D database. Run this once in the Supabase dashboard:
-- SQL Editor -> New query -> paste this file -> Run.
--
-- Users are not in here: Supabase Auth keeps them in its own auth.users
-- table, including the hashed passwords. We only store projects.

create table public.projects (
  id uuid primary key default gen_random_uuid(),

  -- The owner. auth.uid() is the id of the user making the request, so the
  -- app never has to send it. When a user is deleted, their projects go too.
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,

  name text not null,
  room_name text not null default 'My Room',

  -- The whole design as one JSON value: walls, openings, furniture and the
  -- wall and floor colours. The app always loads and saves a design as a
  -- whole, so splitting it into tables would only mean joining it back.
  design jsonb not null default '{}'::jsonb,

  -- a small picture of the 2D plan for the My Projects page, as a data URL
  thumbnail text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- the My Projects page asks for one user's projects, newest first
create index projects_user_id_updated_at_idx on public.projects (user_id, updated_at desc);

-- Row Level Security: the database itself checks every request, so a user
-- can only ever see and change their own rows, whatever the browser sends.
alter table public.projects enable row level security;

create policy "Users can read their own projects"
  on public.projects for select
  using (auth.uid() = user_id);

create policy "Users can add their own projects"
  on public.projects for insert
  with check (auth.uid() = user_id);

create policy "Users can change their own projects"
  on public.projects for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own projects"
  on public.projects for delete
  using (auth.uid() = user_id);

-- Newer Supabase projects do not let the app's roles touch a new table until
-- it is granted. Only logged-in users ("authenticated") get access, and the
-- policies above still limit them to their own rows. Visitors who are not
-- logged in ("anon") get nothing.
grant select, insert, update, delete on public.projects to authenticated;
