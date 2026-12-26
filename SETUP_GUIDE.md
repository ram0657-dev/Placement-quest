# Placement Quest v2 — 5-Minute Free Cloud Setup

Your app works **immediately in Local Preview Mode** right now. Follow these 3 free steps whenever you want to turn on real Login Auth, PostgreSQL cloud sync, and daily live placement updates:

## 1. Create a Free Supabase Project (2 min)
1. Sign up at [supabase.com](https://supabase.com) (Free Tier — $0/month).
2. Click **New Project** and name it `placement-quest`.
3. Open **SQL Editor** → **New Query**, paste the full contents of `supabase/schema.sql`, and click **Run**.
4. Open **Authentication → Providers** and keep **Email** enabled (and optionally enable **Google OAuth**).
5. Go to **Project Settings → API** and copy:
   - `Project URL`
   - `anon public` key
   - `service_role` key (keep this private — GitHub Secrets only!)

## 2. Connect Your App Locally (30 sec)
Create a file named `.env` inside `D:\P-AC\placement-quest-web\` with:
```
VITE_SUPABASE_URL=your_project_url_here
VITE_SUPABASE_ANON_KEY=your_anon_public_key_here
```
Restart `npm run dev` — the sign-in screen automatically switches to **Live Supabase Auth + Realtime PostgreSQL**.

## 3. Enable Daily Automated Live Updates (1 min)
1. Push `placement-quest-web` to a free GitHub repository.
2. Go to **Settings → Secrets and variables → Actions** and add:
   - `SUPABASE_URL` = your Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` = your `service_role` key
3. Open the **Actions** tab → **Sync Live Placement Trends** → **Run workflow** to test immediately. It will then run automatically every morning at **6:00 AM IST**.

## 4. Optional: Host Live on Vercel (1 min)
Import your GitHub repo on [vercel.com](https://vercel.com) (Free Hobby tier), add the same two `VITE_SUPABASE_*` variables, and deploy.
