-- ============================================================
-- Placement Quest v2 — AI Question Engine & Error Analysis DB
-- Run once in: Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================

-- 1. SEPARATE ATTEMPTS DATABASE (powers Error Track Analysis)
create table if not exists public.question_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id text not null,
  category text not null,
  tag text not null,
  difficulty smallint not null default 1 check (difficulty between 1 and 4),
  prompt text not null,
  options jsonb not null,
  answer_index integer not null,
  selected_index integer not null,
  is_correct boolean not null default false,
  time_taken_ms integer not null default 0,
  error_type text, -- 'rushed' | 'time_pressure' | 'concept_gap' | 'careless'
  explanation text not null,
  day_key text not null, -- 5:00 AM reset day key (YYYY-MM-DD)
  source text default 'bank', -- 'ai' | 'bank'
  attempted_at timestamptz default now()
);

create index if not exists idx_attempts_user_time
  on public.question_attempts(user_id, attempted_at desc);

create index if not exists idx_attempts_user_wrong
  on public.question_attempts(user_id, is_correct, category);

alter table public.question_attempts enable row level security;

drop policy if exists "Users can view own attempts" on public.question_attempts;
create policy "Users can view own attempts"
  on public.question_attempts for select using (auth.uid() = user_id);

drop policy if exists "Users can insert own attempts" on public.question_attempts;
create policy "Users can insert own attempts"
  on public.question_attempts for insert with check (auth.uid() = user_id);

grant select, insert on table public.question_attempts to authenticated;

-- 2. PER-USER DAILY AI QUESTIONS (unique per user, per day, synced across devices)
create table if not exists public.daily_ai_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day_key text not null,
  category text not null,
  difficulty smallint not null default 1 check (difficulty between 1 and 4),
  questions jsonb not null,
  created_at timestamptz default now(),
  unique (user_id, day_key, category, difficulty)
);

create index if not exists idx_daily_ai_lookup
  on public.daily_ai_questions(user_id, day_key, category, difficulty);

alter table public.daily_ai_questions enable row level security;

drop policy if exists "Users can view own daily AI questions" on public.daily_ai_questions;
create policy "Users can view own daily AI questions"
  on public.daily_ai_questions for select using (auth.uid() = user_id);

drop policy if exists "Users can insert own daily AI questions" on public.daily_ai_questions;
create policy "Users can insert own daily AI questions"
  on public.daily_ai_questions for insert with check (auth.uid() = user_id);

drop policy if exists "Users can update own daily AI questions" on public.daily_ai_questions;
create policy "Users can update own daily AI questions"
  on public.daily_ai_questions for update using (auth.uid() = user_id);

grant select, insert, update on table public.daily_ai_questions to authenticated;
