-- ============================================================
-- Placement Quest v2 — Supabase PostgreSQL Schema
-- Run this once in: Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================

-- 1. PROFILES (linked to Supabase Auth users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text default 'Candidate',
  college text default 'SNIST, Hyderabad',
  target_drive_date date default '2027-02-01',
  xp integer default 0,
  credits integer default 0,
  level integer default 1,
  streak integer default 0,
  last_active_date date,
  workspace_state jsonb default '{}'::jsonb,
  updated_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);
create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);

-- Auto-create profile when a new user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. USER PROGRESS (attempts, accuracy, speaking logs, roadmap tasks)
create table if not exists public.user_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null,
  question_id text,
  is_correct boolean not null default false,
  xp_earned integer not null default 0,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

create index if not exists idx_user_progress_user on public.user_progress(user_id, created_at desc);

alter table public.user_progress enable row level security;

create policy "Users can view own progress"
  on public.user_progress for select using (auth.uid() = user_id);
create policy "Users can insert own progress"
  on public.user_progress for insert with check (auth.uid() = user_id);

-- 3. COMPANY PATTERNS (read-only for users, updated by GitHub Actions service role)
create table if not exists public.company_patterns (
  slug text primary key,
  name text not null,
  tier text not null,
  eligibility text not null,
  rounds text not null,
  compensation text,
  key_focus text[] default '{}',
  updated_at timestamptz default now()
);

alter table public.company_patterns enable row level security;
create policy "Public read company patterns"
  on public.company_patterns for select using (true);

-- 4. LIVE PLACEMENT TRENDS (updated daily by GitHub Actions cron)
create table if not exists public.placement_trends (
  id text primary key,
  title text not null,
  category text not null,
  summary text not null,
  source_name text not null,
  source_url text,
  metric_label text,
  metric_value text,
  published_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.placement_trends enable row level security;
create policy "Public read placement trends"
  on public.placement_trends for select using (true);

-- 5. QUESTION BANK (shared, live-expandable)
create table if not exists public.questions (
  id text primary key,
  category text not null,
  tag text not null,
  prompt text not null,
  options jsonb not null,
  answer_index integer not null,
  explanation text not null,
  updated_at timestamptz default now()
);

alter table public.questions enable row level security;
create policy "Public read questions"
  on public.questions for select using (true);

-- 6. ENABLE SUPABASE REALTIME on live tables
alter publication supabase_realtime add table public.placement_trends;
alter publication supabase_realtime add table public.company_patterns;
alter publication supabase_realtime add table public.questions;

-- 7. SEED COMPANY PATTERNS (Late-December 2026 / FY27 verified standards)
insert into public.company_patterns (slug, name, tier, eligibility, rounds, compensation, key_focus) values
('tcs', 'TCS NQT', 'Ninja / Digital / Prime · ~24k FY27', '60% aggregate in 10th/12th/diploma/degree, no active backlogs, gap <= 24 months, full-time only, age 18-28', 'Integrated 190m: Part A Foundation (75m: Numerical 25m, Verbal 25m, Reasoning 25m) -> Part B Advanced (115m: Adv Quant+Reasoning 25m + 2 Coding Qs/90m). Non-adaptive, no negative marking.', 'Ninja ₹3.36L · Digital/Prime ₹7-12L (~65% trend)', array['DSA','Aptitude','Verbal','Calc Speed']),
('infosys', 'Infosys', 'SE · DSE · SP · 20k+ FY27', 'No active backlogs, ready to relocate (20,000+ FY27 target)', 'SE (~100m · 5 sections): Reasoning, Math, Verbal, Pseudocode (bitwise/loops/recursion), Numerical Puzzles. DSE/SP/HackWithInfy: 3 coding Qs in 3 hrs.', 'DSE ~₹6.25L · SP ~₹9.5L+', array['Pseudocode','Bitwise','Greedy','DP/Graphs']),
('cognizant', 'Cognizant GenC', '3 Skill Clusters', 'Compulsory Spoken English, aptitude & technical rounds', 'AI-scored Spoken English elimination (~60 tasks) -> Aptitude (~80 Qs) -> Cluster Test (C1 Java/SQL/Web · C2 Python/SQL/Cloud · C3 C#/SQL/Web).', 'GenC ₹4L · GenC Next ₹6.75L+', array['ANSI SQL','Java/Python','Cloud','Spoken English']),
('accenture', 'Accenture', 'Cognitive + Gamified', 'Automated assessment scoring across rounds', 'Psychometric (54 Qs/20m) -> Gamified Cognitive (3 games/20m) -> Tech MCQs (45 Qs/45m: Network, Security, Cloud, Pseudocode, MS Office) -> Coding + Comm.', 'ASE / AASE ₹4.5-6.5L', array['Cloud','Security','Pseudocode','Gamified Logic']),
('wipro', 'Wipro Elite NTH', 'On-Demand FY27 · Turbo', 'No active backlog (hiring completely on demand)', 'Aptitude (~48 Qs/48m) -> NLP-scored Essay (20m, 200-260 words, avoid contractions) -> 2 Coding Qs (60m).', 'Standard ₹3.5-4L · Turbo ~₹6.5L', array['Formal Essay','No Contractions','Aptitude','Coding']),
('hcltech', 'HCLTech', 'GET · 10k-11k FY27', 'Strong CS fundamentals (10,000-11,000 FY27 graduate target)', 'Aptitude + Verbal + Reasoning -> Core CS MCQs (DBMS, OS, Cloud, OOP) -> Basic Coding -> Tech & HR interviews.', 'GET ₹3.6-4.5L · Specialist higher', array['Core CS','Cloud','SQL','Problem Solving']),
('zoho', 'Zoho', '5-Round Craft', 'No fixed % cutoff — pure problem solving', 'Written (Aptitude + C Output: pointers/strings/matrices) -> Basic Coding (5-8 probs) -> OOP Mini-App (~3h, booking/parking) -> Tech HR -> HR.', '₹6.5-10L+', array['C Pointers','OOP Design','Mini-App','Debugging'])
on conflict (slug) do update set
  tier = excluded.tier,
  rounds = excluded.rounds,
  compensation = excluded.compensation,
  key_focus = excluded.key_focus,
  updated_at = now();

-- 8. SEED LIVE PLACEMENT TRENDS (Dec 2026 verified reports)
insert into public.placement_trends (id, title, category, summary, source_name, source_url, metric_label, metric_value) values
('nasscom-fy26-315b', 'India tech hits $315B revenue; 2.3% net headcount growth', 'Industry Outlook', 'NASSCOM Annual Strategic Review 2026 estimates $315B FY26 revenue (+6.1% YoY), $10-12B AI-driven revenue, and 2M+ professionals upskilled in AI.', 'NASSCOM FY26(E)', 'https://www.innovativeacademy.in/blog/india-cloud-jobs-2027-nasscom-fy26-data', 'AI Revenue', '$10-12B'),
('it-firms-fy27-targets', 'FY27 fresher targets: TCS ~24k, Infosys 20k+, HCLTech 10-11k', 'Hiring Volume', 'TCS reported ~24,000-25,000 offers in H1 FY27, Infosys kept 20,000+, HCLTech expects 10,000-11,000, and Wipro is hiring completely on demand.', 'Masai / PTI · Dec 2026', 'https://www.masaischool.com/blog/fresher-hiring-2027-it-services-what-to-expect/', 'Top 3 FY27', '~55k+'),
('gcc-vs-it-2027', 'GCCs rise to 11% of fresher hiring; AI roles pay 20-25% more', 'GCC & Pay', 'GCC share rose from 8% to 11% while traditional IT fell 32% to 24%. Deloitte India reports 20-25% pay premiums for AI & data skills; ~60% prefer internship proof.', 'justinterview / Deloitte · Dec 2026', 'https://justinterview.ai/resources/what-to-assess-when-hiring-freshers-2027', 'GCC Share', '8% -> 11%'),
('hyderabad-ai-jobs-2027', 'AI Engineer is Hyderabad''s fastest-growing role; +19% fresher AI/ML', 'AI & Local Hub', 'LinkedIn reported AI Engineer as #1 fastest-growing role in Hyderabad. India added 311,000 AI-related jobs since 2023; Hyderabad is a top 3 AI fresher hub.', 'LinkedIn / Naukri · Dec 2026', 'https://www.masaischool.com/resources/ai-jobs-in-india-2027', 'Fresher AI/ML', '+19% YoY'),
('nasscom-aiml-skills-2026', 'AI/ML, Cloud & Cyber drive ~65% of India tech demand', 'Skill Demand', 'Per 1,000 postings: Java (57), Analytical Skills (44), AWS/Cloud (42), AI General (36), SQL (32), Python (26). Legacy manual QA & IT support shrink.', 'NASSCOM / foundit · Dec 2026', 'https://cyberdefence.org.in/blog/it-job-market-2027-india-outlook/', 'Core Triad', '~65%'),
('nasscom-ai-native-2026', 'New 2027 assessment standard: No-AI fundamentals + AI judgment', 'Interviews', 'Companies increasingly pair a short no-AI core screen with AI-assisted coding/debugging rounds that grade framing, verification, and verbal explanation.', 'justinterview / Interview Cake · Dec 2026', 'https://www.interviewcake.com/ai-assisted-coding-interview', 'Ready Rate', '16% Gen Z')
on conflict (id) do update set
  summary = excluded.summary,
  metric_value = excluded.metric_value,
  updated_at = now();
