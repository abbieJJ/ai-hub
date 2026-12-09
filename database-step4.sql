-- ============================================================
-- AI Hub: step 4, logins, MFA and roles
-- Run ONCE in Supabase: SQL Editor -> New query -> paste -> Run
-- (database-setup.sql from step 3 must already have been run.)
-- ============================================================


-- ------------------------------------------------------------
-- 1. HELPERS
-- ------------------------------------------------------------

-- Has this person passed MFA in this session?
-- Supabase puts "aal2" in the login token once the 6-digit code is verified.
create or replace function public.mfa_passed()
returns boolean
language sql stable
set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'aal') = 'aal2', false)
$$;


-- ------------------------------------------------------------
-- 2. PROFILES: one row per person, holding their name and ROLE
-- ------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null
               check (char_length(display_name) between 2 and 20)
               check (display_name ~ '^[A-Za-z0-9 .''-]+$'),
  role         text not null default 'viewer'
               check (role in ('viewer', 'editor', 'admin')),
  created_at   timestamptz not null default now()
);

-- What is MY role? ("security definer" lets it read profiles
-- without getting stuck in the profiles security rules.)
create or replace function public.my_role()
returns text
language sql stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid())
$$;

-- When an account is created, give it a profile automatically.
-- Everyone starts as a VIEWER (least privilege), with a neutral name like
-- "Member 4821". We deliberately DON'T use their email, so no part of it
-- leaks onto the leaderboard. They choose their own name on first sign-in.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, 'Member ' || lpad(floor(random() * 10000)::int::text, 4, '0'));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Profiles for any accounts that already exist
insert into public.profiles (id, display_name)
select id, 'Member ' || lpad(floor(random() * 10000)::int::text, 4, '0') from auth.users
on conflict (id) do nothing;

-- Role changes made through the website: only admins, and never your own
-- (so the last admin can't lock everyone out by accident).
-- Changes made in the Supabase dashboard (as the owner) aren't affected.
create or replace function public.protect_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role and current_user = 'authenticated' then
    if coalesce(public.my_role(), '') <> 'admin' then
      raise exception 'Only admins can change roles' using errcode = '42501';
    end if;
    if new.id = (select auth.uid()) then
      raise exception 'You cannot change your own role' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create trigger protect_role
  before update on public.profiles
  for each row execute function public.protect_role();

alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, role) on public.profiles to authenticated;

create policy "See your own profile; admins see everyone"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.my_role() = 'admin');

create policy "Edit your own profile; admins edit anyone"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()) or public.my_role() = 'admin')
  with check (id = (select auth.uid()) or public.my_role() = 'admin');

-- RESTRICTIVE = must ALSO be true, on top of every rule above.
create policy "MFA required"
  on public.profiles as restrictive for all to authenticated
  using (public.mfa_passed()) with check (public.mfa_passed());


-- ------------------------------------------------------------
-- 3. QUIZ SCORES: now tied to real accounts
-- ------------------------------------------------------------

-- Step 3 scores were anonymous and can't be linked to anyone, so clear them.
truncate public.quiz_scores;

alter table public.quiz_scores
  add column user_id uuid not null default auth.uid()
  references auth.users (id) on delete cascade;

-- One score per person per day, enforced by the database
alter table public.quiz_scores
  add constraint one_score_per_person_per_day unique (user_id, quiz_date);

-- The name on the leaderboard now comes from the person's profile,
-- so nobody can post under someone else's name.
create or replace function public.set_score_name()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.display_name := (select display_name from public.profiles where id = new.user_id);
  return new;
end;
$$;

create trigger set_score_name
  before insert on public.quiz_scores
  for each row execute function public.set_score_name();

-- Public access removed completely. Signed-in staff can read,
-- and can add ONLY a score (no name, date or user).
revoke all on public.quiz_scores from anon, authenticated;
grant select on public.quiz_scores to authenticated;
grant insert (score) on public.quiz_scores to authenticated;

drop policy if exists "Anyone can read scores" on public.quiz_scores;
drop policy if exists "Anyone can add a score for today" on public.quiz_scores;

create policy "Signed-in staff can read scores"
  on public.quiz_scores for select to authenticated
  using (true);

create policy "Add your own score for today"
  on public.quiz_scores for insert to authenticated
  with check (user_id = (select auth.uid()) and quiz_date = current_date);

create policy "MFA required"
  on public.quiz_scores as restrictive for all to authenticated
  using (public.mfa_passed()) with check (public.mfa_passed());


-- ------------------------------------------------------------
-- 4. EDITOR'S PICKS: added through the website by editors and admins
-- ------------------------------------------------------------
create table public.picks (
  id         bigint generated always as identity primary key,
  title      text not null check (char_length(title) between 5 and 120),
  summary    text not null check (char_length(summary) between 10 and 400),
  tag        text not null check (char_length(tag) between 2 and 20),
  link       text not null check (link ~ '^https://[^\s"<>]+$'),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.picks enable row level security;
revoke all on public.picks from anon, authenticated;
grant select, delete on public.picks to authenticated;
grant insert (title, summary, tag, link) on public.picks to authenticated;

create policy "Staff can read picks"
  on public.picks for select to authenticated
  using (true);

create policy "Editors and admins can add picks"
  on public.picks for insert to authenticated
  with check (public.my_role() in ('editor', 'admin'));

create policy "Editors and admins can remove picks"
  on public.picks for delete to authenticated
  using (public.my_role() in ('editor', 'admin'));

create policy "MFA required"
  on public.picks as restrictive for all to authenticated
  using (public.mfa_passed()) with check (public.mfa_passed());
