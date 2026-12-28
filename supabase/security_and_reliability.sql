-- ============================================================
-- Placement Quest v2 — Non-Destructive Security & RLS Hardening
-- Safe to re-run in: Supabase Dashboard -> SQL Editor -> New Query
-- Preserves all existing tables, policies, and student records.
-- ============================================================

-- 1. Harden SECURITY DEFINER trigger function with explicit search_path
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- 2. PROFILES RLS: enforce owner-only SELECT, INSERT, UPDATE (with check prevents id takeover)
alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

revoke all on table public.profiles from anon;
grant select, insert, update on table public.profiles to authenticated;

-- 3. USER_PROGRESS RLS: immutable append-only owner ledger
alter table public.user_progress enable row level security;

drop policy if exists "Users can view own progress" on public.user_progress;
create policy "Users can view own progress"
  on public.user_progress for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own progress" on public.user_progress;
create policy "Users can insert own progress"
  on public.user_progress for insert
  with check (auth.uid() = user_id);

revoke all on table public.user_progress from anon;
revoke update, delete on table public.user_progress from authenticated;
grant select, insert on table public.user_progress to authenticated;

-- 4. QUESTION_ATTEMPTS RLS & integrity checks (NOT VALID avoids breaking legacy rows)
alter table public.question_attempts enable row level security;

drop policy if exists "Users can view own attempts" on public.question_attempts;
create policy "Users can view own attempts"
  on public.question_attempts for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own attempts" on public.question_attempts;
create policy "Users can insert own attempts"
  on public.question_attempts for insert
  with check (auth.uid() = user_id);

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'chk_attempts_answer_index_range'
  ) then
    alter table public.question_attempts
      add constraint chk_attempts_answer_index_range
      check (answer_index between 0 and 3) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'chk_attempts_selected_index_range'
  ) then
    alter table public.question_attempts
      add constraint chk_attempts_selected_index_range
      check (selected_index between 0 and 3) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'chk_attempts_time_non_negative'
  ) then
    alter table public.question_attempts
      add constraint chk_attempts_time_non_negative
      check (time_taken_ms >= 0) not valid;
  end if;
end $$;

revoke all on table public.question_attempts from anon;
revoke update, delete on table public.question_attempts from authenticated;
grant select, insert on table public.question_attempts to authenticated;

-- 5. DAILY_AI_QUESTIONS RLS: owner-only SELECT, INSERT, UPDATE with explicit WITH CHECK
alter table public.daily_ai_questions enable row level security;

drop policy if exists "Users can view own daily AI questions" on public.daily_ai_questions;
create policy "Users can view own daily AI questions"
  on public.daily_ai_questions for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own daily AI questions" on public.daily_ai_questions;
create policy "Users can insert own daily AI questions"
  on public.daily_ai_questions for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own daily AI questions" on public.daily_ai_questions;
create policy "Users can update own daily AI questions"
  on public.daily_ai_questions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

revoke all on table public.daily_ai_questions from anon;
revoke delete on table public.daily_ai_questions from authenticated;
grant select, insert, update on table public.daily_ai_questions to authenticated;

-- 6. Public reference tables: read-only for clients (writes restricted to service_role)
revoke insert, update, delete on table public.company_patterns from anon, authenticated;
revoke insert, update, delete on table public.placement_trends from anon, authenticated;
revoke insert, update, delete on table public.questions from anon, authenticated;
grant select on table public.company_patterns, public.placement_trends, public.questions to anon, authenticated;
