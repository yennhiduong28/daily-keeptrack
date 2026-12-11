# Daily Flow

A minimalist, Notion-style Progressive Web App for:

- **Daily habits**: yes/no checkboxes, a live progress bar, and past days you can edit.
- **Pomodoro study timer**: focus, short break and long break (25/5/15 by default, customizable), with Start, Pause, Reset and Skip, plus subject tags. Every completed focus session is saved automatically, and you can also log study time by hand. Totals show for Today, This Week and All-Time.
- **Daily check-in journal**: mood, energy (1–5), "How are you feeling right now?" and "What made you happy today, or did anything new happen?"
- **AI mentor**: "Submit Day & Talk to Mentor" sends your day to Google Gemini (`gemini-2.5-flash`, server-side only) and saves a warm note with three parts: encouragement, what to do tomorrow, and what not to do.
- **Weekly summary (Mon–Sun)**: overall habit completion %, a per-habit consistency grid, study hours as a bar chart (plus subject breakdown), and a mood and reflection timeline with mentor takeaways.

Data lives in **Supabase** (Postgres with row-level security, so each account sees only its own rows) and syncs live between iPhone and MacBook through Supabase Realtime.

**Stack:** Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · Lucide icons · Supabase (Auth + Postgres + Realtime) · `@google/generative-ai`.

---

## 1. Project structure

```
supabase/schema.sql          Database tables, RLS policies, study_totals() function, realtime setup
.env.local.example           Environment variable template
public/manifest.json         PWA manifest
public/sw.js                 Service worker (app-shell caching + offline page)
public/icons/                App icons (192, 512, maskable, Apple touch icon)
src/proxy.ts                 Refreshes the login session and protects private pages
src/app/(app)/today          Today: habit checkboxes, progress, study totals
src/app/(app)/focus          Pomodoro timer, manual logging, today's sessions
src/app/(app)/journal        Daily check-in + AI mentor + past advice
src/app/(app)/week           Weekly summary and analytics
src/app/(app)/habits         Create, rename, reorder, archive, restore, delete habits
src/app/api/mentor/route.ts  Server route: gathers the day's data and calls Gemini
src/app/login                Email + password sign-in / sign-up, or email link
src/app/auth/callback        Handles email confirmation and magic-link redirects
src/lib/                     Supabase clients, data queries, timer engine, date helpers, types
src/components/              UI building blocks and feature components
```

"Today" and weeks always use your **device's local date** (for example Vietnam time, UTC+7), and weeks start on Monday.

---

## 2. Set up Supabase (free)

1. Go to <https://supabase.com>, sign in, and click **New project**. Pick the region closest to you (for Vietnam, **Southeast Asia (Singapore)**).
2. When it is ready, open **SQL Editor → New query**, paste the whole of `supabase/schema.sql`, and click **Run**. It creates:

   | Table | Purpose |
   |---|---|
   | `habits` | Your habits: name, order, start date, archived date |
   | `habit_logs` | One row per habit per day (completed yes/no) |
   | `study_sessions` | Every Pomodoro or manual session: date, minutes, subject |
   | `journal_entries` | One check-in per day: mood, energy, answers, saved mentor response |
   | `user_settings` | Your Pomodoro lengths |

   Row-level security is on for every table, and the script adds them to Realtime.
3. Open **Project Settings → API** (or the **Connect** button) and copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon / publishable key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY` (this key is safe in the browser because RLS protects the data; never use the `service_role` / secret key here)
4. Open **Authentication → Sign In / Providers → Email** and make sure Email is enabled. For a personal app you may turn **Confirm email** off so you can sign in right after creating the account.

## 3. Get a Gemini API key (free tier)

1. Go to <https://aistudio.google.com/apikey> and click **Create API key**.
2. Copy it into `GEMINI_API_KEY`. It is only read by the server route `/api/mentor`; it never reaches the browser.

If Google ever retires `gemini-2.5-flash`, set `GEMINI_MODEL` to the newer Flash model name without changing code.

## 4. Run it locally (MacBook)

Needs Node.js 20.9 or newer.

```bash
cd daily-flow
cp .env.local.example .env.local   # then fill in the three values
npm install
npm run dev
```

Open <http://localhost:3000>, create an account, add habits on the **Habits** tab, and you're set.

> The service worker only registers in production builds (`npm run build && npm start`), so it never caches stale code while you develop.

---

## 5. Deploy free on Vercel

1. Put the project on GitHub: create an empty **private** repository, then in the project folder run
   ```bash
   git init && git add . && git commit -m "Daily Flow"
   git branch -M main
   git remote add origin https://github.com/<you>/daily-flow.git
   git push -u origin main
   ```
   (`.env.local` is in `.gitignore`, so your keys are not uploaded.)
2. Go to <https://vercel.com>, sign in with GitHub, click **Add New… → Project**, and import the repository. Vercel detects Next.js automatically.
3. Before clicking **Deploy**, open **Environment Variables** and add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `GEMINI_API_KEY`
4. Click **Deploy**. After a minute you get a URL like `https://daily-flow-xyz.vercel.app`.
5. Back in Supabase, open **Authentication → URL Configuration**:
   - **Site URL**: your Vercel URL
   - **Redirect URLs**: add `https://daily-flow-xyz.vercel.app/auth/callback` (and `http://localhost:3000/auth/callback` for local use)

Every `git push` to `main` redeploys automatically. If you change an environment variable later, redeploy from the Vercel dashboard so it takes effect.

---

## 6. Add it to your iPhone Home Screen

1. Open your Vercel URL in **Safari** on the iPhone.
2. Tap the **Share** button (square with an up arrow; on newer iOS it may be under the **⋯** menu).
3. Scroll and tap **Add to Home Screen**. Make sure **Open as Web App** is on if iOS shows that switch, then tap **Add**.
4. Open **Daily Flow** from the Home Screen. It runs full-screen like a native app.
5. **Sign in inside the Home Screen app with email and password.** iOS keeps Home Screen apps' logins separate from Safari, so a magic link tapped in Mail signs in Safari, not the installed app.
6. Optional: when you first press **Start** on the timer, allow notifications to get a "session done" alert (iOS 16.4+ for Home Screen apps).

On the **MacBook**: in Safari choose **File → Add to Dock**; in Chrome click the install icon in the address bar. Sign in with the same account and everything syncs live.

---

## 7. Notes and tips

- **Timer when the phone locks:** iOS pauses web apps in the background. The timer stores its end time, so when you reopen the app it shows the right time, and a focus session that finished while closed is still saved for the day it ended.
- **Archiving** a habit hides it from that day onward but keeps its history. Restoring it brings it back; **Delete forever** (in the Archived list) removes the habit and its logs.
- **Weekly %** counts only days up to today, and only habits that existed (and weren't archived) on each day.
- **Email link with a code:** to type a 6-digit code inside the iPhone app instead of tapping the link, edit Supabase **Authentication → Email Templates → Magic Link** to include `{{ .Token }}`.
- **Free tier note:** free Supabase projects pause after a week with no activity; just open the dashboard and click Restore if that happens.

## Update: hand-drawn style, Countdown, clearer mentor advice

- New hand-drawn look (cream paper, cobalt marker lines, orange and pink accents, Caveat + Patrick Hand fonts).
- **Countdown** tab: add birthdays, exams and milestones. Tick "Repeat every year" for birthdays. The next three show on Today.
- The Journal mentor now gives one clear "Change this tomorrow" line plus a 3-step plan for tomorrow.
- Database: run the part of `supabase/schema.sql` under "UPDATE (Countdown feature)" once in the Supabase SQL Editor.
