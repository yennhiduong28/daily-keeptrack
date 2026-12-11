-- =====================================================================
-- Daily Flow: habits, study (Pomodoro) and mood journal
-- Run this whole file once in Supabase: Dashboard > SQL Editor > New query.
-- It is safe to re-run (uses IF NOT EXISTS / OR REPLACE where possible).
-- =====================================================================

-- ---------- Tables ----------------------------------------------------

create table if not exists public.habits (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name         text not null check (char_length(name) between 1 and 120),
  position     integer not null default 0,
  start_date   date not null default current_date,   -- first local day this habit counts
  archived_on  date,                                  -- local day it was archived (null = active)
  created_at   timestamptz not null default now()
);

create table if not exists public.habit_logs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  habit_id    uuid not null references public.habits(id) on delete cascade,
  log_date    date not null,
  completed   boolean not null default true,
  updated_at  timestamptz not null default now(),
  unique (habit_id, log_date)
);

create table if not exists public.study_sessions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  session_date  date not null,
  minutes       integer not null check (minutes > 0 and minutes <= 1440),
  subject       text,
  source        text not null default 'pomodoro' check (source in ('pomodoro', 'manual')),
  created_at    timestamptz not null default now()
);

create table if not exists public.journal_entries (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  entry_date      date not null,
  mood            text check (mood in ('happy','calm','motivated','tired','stressed','sad')),
  energy          smallint check (energy between 1 and 5),
  feeling         text,
  happy_moment    text,
  mentor_response jsonb,          -- { encouragement: string, do: string[], dont: string[] }
  mentor_at       timestamptz,
  updated_at      timestamptz not null default now(),
  unique (user_id, entry_date)
);

create table if not exists public.user_settings (
  user_id          uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  focus_minutes    integer not null default 25 check (focus_minutes between 1 and 180),
  short_minutes    integer not null default 5  check (short_minutes between 1 and 60),
  long_minutes     integer not null default 15 check (long_minutes between 1 and 90),
  long_every       integer not null default 4  check (long_every between 2 and 12),
  updated_at       timestamptz not null default now()
);

create index if not exists habits_user_idx         on public.habits (user_id, position);
create index if not exists habit_logs_user_date    on public.habit_logs (user_id, log_date);
create index if not exists study_user_date         on public.study_sessions (user_id, session_date);
create index if not exists journal_user_date       on public.journal_entries (user_id, entry_date);

-- ---------- Row-level security: each user only sees their own rows ----

alter table public.habits          enable row level security;
alter table public.habit_logs      enable row level security;
alter table public.study_sessions  enable row level security;
alter table public.journal_entries enable row level security;
alter table public.user_settings   enable row level security;

do $$
declare t text;
begin
  foreach t in array array['habits','habit_logs','study_sessions','journal_entries','user_settings'] loop
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using ((select auth.uid()) = user_id)
         with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- A habit log may only point at one of your own habits.
create or replace function public.check_habit_owner() returns trigger
language plpgsql security invoker as $$
begin
  if not exists (select 1 from public.habits h where h.id = new.habit_id and h.user_id = new.user_id) then
    raise exception 'habit does not belong to user';
  end if;
  return new;
end $$;

drop trigger if exists habit_logs_owner on public.habit_logs;
create trigger habit_logs_owner before insert or update on public.habit_logs
  for each row execute function public.check_habit_owner();

-- ---------- Study totals (today / week / all time) in one call --------

create or replace function public.study_totals(p_today date, p_week_start date, p_week_end date)
returns table (today_minutes integer, week_minutes integer, all_minutes integer)
language sql stable security invoker as $$
  select
    coalesce(sum(minutes) filter (where session_date = p_today), 0)::int,
    coalesce(sum(minutes) filter (where session_date between p_week_start and p_week_end), 0)::int,
    coalesce(sum(minutes), 0)::int
  from public.study_sessions
  where user_id = (select auth.uid());
$$;

grant execute on function public.study_totals(date, date, date) to authenticated;

-- ---------- Realtime sync between devices ------------------------------

do $$
declare t text;
begin
  foreach t in array array['habits','habit_logs','study_sessions','journal_entries','user_settings'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- =====================================================================
-- UPDATE (Countdown feature). If you already ran the file above before,
-- you only need to run THIS part. It is safe to run more than once.
-- =====================================================================

create table if not exists public.countdowns (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title          text not null check (char_length(title) between 1 and 120),
  event_date     date not null,                 -- the date (for birthdays: the birth date)
  emoji          text check (char_length(emoji) <= 16),
  repeat_yearly  boolean not null default false, -- true = birthdays / anniversaries
  created_at     timestamptz not null default now()
);

create index if not exists countdowns_user_idx on public.countdowns (user_id, event_date);

alter table public.countdowns enable row level security;

drop policy if exists "own rows" on public.countdowns;
create policy "own rows" on public.countdowns for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
cd ~/Downloads/"daily-flow 2"
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'countdowns'
  ) then
    alter publication supabase_realtime add table public.countdowns;
  end if;
end $$;
