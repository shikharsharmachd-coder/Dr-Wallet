-- =========================================================
-- Dr. Wallet: initial database setup
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Safe to re-run (uses IF NOT EXISTS / OR REPLACE where possible).
-- =========================================================

-- ---------- PROFILES (one row per signed-up user) ----------
create table if not exists public.profiles (
    id                 uuid primary key references auth.users (id) on delete cascade,
    email              text not null,
    name               text not null default '',
    username           text,
    display_preference text not null default 'name' check (display_preference in ('name', 'username')),
    phone              text not null default '',
    pincode            text not null default '',
    college            text not null default '',
    student_class      text not null default '',
    created_at         timestamptz not null default now()
);

-- Usernames are unique, ignoring upper/lower case.
create unique index if not exists profiles_username_lower_idx
    on public.profiles (lower(username)) where username is not null and username <> '';

alter table public.profiles enable row level security;

drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: read own" on public.profiles
    for select using (auth.uid() = id);

drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own" on public.profiles
    for update using (auth.uid() = id) with check (auth.uid() = id);

-- Create the profile automatically when someone signs up.
-- The sign-up form sends name/username/etc. as "user metadata".
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
    insert into public.profiles (id, email, name, username, phone, pincode, college, student_class)
    values (
        new.id,
        lower(new.email),
        coalesce(new.raw_user_meta_data ->> 'name', ''),
        nullif(trim(coalesce(new.raw_user_meta_data ->> 'username', '')), ''),
        coalesce(new.raw_user_meta_data ->> 'phone', ''),
        coalesce(new.raw_user_meta_data ->> 'pincode', ''),
        coalesce(new.raw_user_meta_data ->> 'college', ''),
        coalesce(new.raw_user_meta_data ->> 'studentClass', '')
    )
    on conflict (id) do nothing;
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.handle_new_user();

-- Is a username free? (Profiles are private, so the browser can't
-- search them directly; this answers yes/no and nothing else.)
create or replace function public.username_available(p_username text, p_except uuid default null)
returns boolean
language sql
stable
security definer set search_path = public
as $$
    select not exists (
        select 1 from public.profiles
        where lower(username) = lower(trim(p_username))
          and (p_except is null or id <> p_except)
    );
$$;

-- Lets people sign in with their username: turns a username into
-- the email Supabase needs. Returns null if there is no such user.
create or replace function public.email_for_username(p_username text)
returns text
language sql
stable
security definer set search_path = public
as $$
    select email from public.profiles where lower(username) = lower(trim(p_username)) limit 1;
$$;

grant execute on function public.username_available(text, uuid) to anon, authenticated;
grant execute on function public.email_for_username(text) to anon, authenticated;

-- ---------- BUDGET (one per user) ----------
create table if not exists public.budgets (
    user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
    amount  numeric(12, 2) not null check (amount >= 0),
    set_at  timestamptz not null default now()
);

-- ---------- EXPENSES ----------
create table if not exists public.expenses (
    user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
    id            text not null,
    item          text not null,
    amount        numeric(12, 2) not null check (amount > 0),
    category      text not null default '',
    icon          text not null default '',
    color         text not null default '',
    date          timestamptz not null default now(),
    canonical_key text,
    primary key (user_id, id)
);
create index if not exists expenses_user_date_idx on public.expenses (user_id, date desc);

-- ---------- FIXED MONTHLY COSTS ----------
create table if not exists public.fixed_costs (
    user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
    id         text not null,
    name       text not null,
    amount     numeric(12, 2) not null check (amount > 0),
    due_day    int not null check (due_day between 1 and 31),
    category   text not null default '',
    paid_month text not null default '',
    created_at timestamptz not null default now(),
    primary key (user_id, id)
);

-- ---------- Row Level Security: everyone sees only their own rows ----------
alter table public.budgets     enable row level security;
alter table public.expenses    enable row level security;
alter table public.fixed_costs enable row level security;

drop policy if exists "budgets: own rows" on public.budgets;
create policy "budgets: own rows" on public.budgets
    for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "expenses: own rows" on public.expenses;
create policy "expenses: own rows" on public.expenses
    for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "fixed_costs: own rows" on public.fixed_costs;
create policy "fixed_costs: own rows" on public.fixed_costs
    for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Logged-in users can use these tables (RLS above still limits them to their own rows).
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.budgets, public.expenses, public.fixed_costs to authenticated;
