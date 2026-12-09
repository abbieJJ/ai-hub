-- ============================================================
-- AI Hub: database setup (step 3)
-- Paste all of this into Supabase: SQL Editor -> New query -> Run
-- ============================================================

-- 1. THE TABLE: where quiz scores are stored.
--    The CHECK rules are enforced by the database itself, so even if
--    someone bypasses your website, bad data is rejected.
create table public.quiz_scores (
  id           bigint generated always as identity primary key,
  display_name text not null
               check (char_length(display_name) between 2 and 20)
               check (display_name ~ '^[A-Za-z0-9 .''-]+$'),
  score        smallint not null check (score between 0 and 3),
  quiz_date    date not null default current_date,       -- set by the database (UTC)
  created_at   timestamptz not null default now()        -- set by the database
);

-- 2. ROW LEVEL SECURITY: switch it on. With RLS on and no policies,
--    NOBODY using the publishable key can read or write anything.
--    Policies below open up only what's needed.
alter table public.quiz_scores enable row level security;

-- 3. GRANTS: what the public ("anon") and logged-in ("authenticated")
--    roles may do at all. Start from nothing, then allow:
--      - reading scores
--      - adding a score, but ONLY the name and score columns.
--        They can't set the date, time or id, and can't edit or delete.
revoke all on public.quiz_scores from anon, authenticated;
grant select on public.quiz_scores to anon, authenticated;
grant insert (display_name, score) on public.quiz_scores to anon, authenticated;

-- 4. POLICIES: row-by-row rules on top of the grants.
create policy "Anyone can read scores"
  on public.quiz_scores for select
  to anon, authenticated
  using (true);

create policy "Anyone can add a score for today"
  on public.quiz_scores for insert
  to anon, authenticated
  with check (quiz_date = current_date);

-- 5. RETENTION: delete scores after 30 days (data minimisation, GDPR)
--    Runs every night at 03:00 UTC inside Supabase.
--    Needs Cron switched on first: Integrations -> Cron -> Enable.
select cron.schedule(
  'delete-old-quiz-scores',
  '0 3 * * *',
  $$ delete from public.quiz_scores where quiz_date < current_date - 30 $$
);

-- There are deliberately NO update or delete policies,
-- so nobody can change or remove a score through the API.
-- You (the owner) can still do it from the Supabase dashboard.
