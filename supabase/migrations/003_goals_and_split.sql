-- =========================================================
-- Dr. Wallet: savings goals, month-end check-ins, and Split with friends.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Safe to re-run.
-- =========================================================

-- ---------- SAVINGS GOALS (private to each user) ----------
create table if not exists public.savings_goals (
    user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
    id         text not null,
    name       text not null,
    target     numeric(12, 2) not null check (target > 0),
    saved      numeric(12, 2) not null default 0 check (saved >= 0),
    icon       text not null default 'fa-piggy-bank',
    created_at timestamptz not null default now(),
    primary key (user_id, id)
);

-- ---------- MONTH-END CHECK-INS (one per user per month) ----------
-- "expected_left" is what the app thinks you have left; "real_balance" is
-- what you actually have. The gap is spending you forgot to log.
create table if not exists public.month_checkins (
    user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
    id            text not null,               -- the month, e.g. '2026-12'
    budget        numeric(12, 2) not null default 0,
    tracked       numeric(12, 2) not null default 0,
    expected_left numeric(12, 2) not null default 0,
    real_balance  numeric(12, 2) not null default 0,
    untracked     numeric(12, 2) not null default 0,
    saved_amount  numeric(12, 2) not null default 0,
    goal_id       text,
    created_at    timestamptz not null default now(),
    primary key (user_id, id)
);

alter table public.savings_goals  enable row level security;
alter table public.month_checkins enable row level security;

drop policy if exists "savings_goals: own rows" on public.savings_goals;
create policy "savings_goals: own rows" on public.savings_goals
    for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "month_checkins: own rows" on public.month_checkins;
create policy "month_checkins: own rows" on public.month_checkins
    for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update, delete on public.savings_goals, public.month_checkins to authenticated;

-- =========================================================
-- SPLIT WITH FRIENDS
-- A group is PRIVATE (only its members can see it; others join with the
-- invite code) or PUBLIC (every signed-in user can see it before joining).
-- Only the owner can switch public/private, rename or delete the group.
-- Members can be real accounts or just a name (a friend without the app).
-- =========================================================

create table if not exists public.split_groups (
    id          uuid primary key default gen_random_uuid(),
    owner_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
    name        text not null check (char_length(name) between 1 and 60),
    icon        text not null default 'fa-people-group',
    is_public   boolean not null default false,
    invite_code text not null unique default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6)),
    created_at  timestamptz not null default now()
);

create table if not exists public.split_members (
    id         uuid primary key default gen_random_uuid(),
    group_id   uuid not null references public.split_groups (id) on delete cascade,
    user_id    uuid references auth.users (id) on delete set null,   -- null = friend without an account
    name       text not null check (char_length(name) between 1 and 40),
    created_at timestamptz not null default now(),
    unique (group_id, user_id)
);
create index if not exists split_members_user_idx on public.split_members (user_id);

-- kind 'bill':   paid_by paid `amount`, shared equally by split_among.
-- kind 'settle': paid_by paid `amount` back to the one member in split_among.
create table if not exists public.split_bills (
    id          uuid primary key default gen_random_uuid(),
    group_id    uuid not null references public.split_groups (id) on delete cascade,
    title       text not null check (char_length(title) between 1 and 80),
    amount      numeric(12, 2) not null check (amount > 0),
    paid_by     uuid not null references public.split_members (id) on delete cascade,
    split_among uuid[] not null check (cardinality(split_among) > 0),
    kind        text not null default 'bill' check (kind in ('bill', 'settle')),
    created_by  uuid not null default auth.uid() references auth.users (id) on delete cascade,
    created_at  timestamptz not null default now()
);
create index if not exists split_bills_group_idx on public.split_bills (group_id, created_at desc);

-- Helpers (security definer so the rules below don't loop on themselves).
create or replace function public.is_group_member(p_group uuid)
returns boolean language sql stable security definer set search_path = public as $$
    select exists (select 1 from split_members where group_id = p_group and user_id = auth.uid());
$$;

create or replace function public.can_view_group(p_group uuid)
returns boolean language sql stable security definer set search_path = public as $$
    select exists (
        select 1 from split_groups g
        where g.id = p_group and (g.is_public or g.owner_id = auth.uid() or public.is_group_member(g.id))
    );
$$;

create or replace function public.is_group_owner(p_group uuid)
returns boolean language sql stable security definer set search_path = public as $$
    select exists (select 1 from split_groups where id = p_group and owner_id = auth.uid());
$$;

-- First name from the profile, used as the member name.
create or replace function public.my_first_name()
returns text language sql stable security definer set search_path = public as $$
    select coalesce(nullif(split_part(trim(name), ' ', 1), ''), nullif(username, ''), 'Me')
    from profiles where id = auth.uid();
$$;

-- The creator automatically becomes the first member.
create or replace function public.add_owner_as_member()
returns trigger language plpgsql security definer set search_path = public as $$
begin
    insert into split_members (group_id, user_id, name)
    values (new.id, new.owner_id, coalesce((select coalesce(nullif(split_part(trim(name), ' ', 1), ''), 'Me') from profiles where id = new.owner_id), 'Me'))
    on conflict do nothing;
    return new;
end;
$$;
drop trigger if exists split_group_owner_member on public.split_groups;
create trigger split_group_owner_member
    after insert on public.split_groups
    for each row execute function public.add_owner_as_member();

-- Join with an invite code (works for public and private groups).
-- If the group already has a name-only member with your first name
-- (e.g. "Rohan" was added before he signed up), you take over that member.
create or replace function public.join_group(p_code text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
    g_id uuid;
    me text := coalesce(public.my_first_name(), 'Me');
begin
    if auth.uid() is null then raise exception 'Sign in first'; end if;
    select id into g_id from split_groups where invite_code = upper(trim(p_code));
    if g_id is null then raise exception 'No group with that code'; end if;
    if exists (select 1 from split_members where group_id = g_id and user_id = auth.uid()) then
        return g_id;
    end if;
    update split_members set user_id = auth.uid()
    where id = (select id from split_members where group_id = g_id and user_id is null and lower(name) = lower(me) limit 1);
    if not found then
        insert into split_members (group_id, user_id, name) values (g_id, auth.uid(), me);
    end if;
    return g_id;
end;
$$;

-- Leave a group: you stay in its history as a name, but it disappears for you.
create or replace function public.leave_group(p_group uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
    if public.is_group_owner(p_group) then raise exception 'The owner cannot leave; delete the group instead'; end if;
    update split_members set user_id = null where group_id = p_group and user_id = auth.uid();
end;
$$;

grant execute on function public.join_group(text), public.leave_group(uuid) to authenticated;
grant execute on function public.is_group_member(uuid), public.can_view_group(uuid), public.is_group_owner(uuid), public.my_first_name() to authenticated;

alter table public.split_groups  enable row level security;
alter table public.split_members enable row level security;
alter table public.split_bills   enable row level security;

-- Groups
drop policy if exists "split_groups: view" on public.split_groups;
create policy "split_groups: view" on public.split_groups
    for select using (is_public or owner_id = auth.uid() or public.is_group_member(id));
drop policy if exists "split_groups: create" on public.split_groups;
create policy "split_groups: create" on public.split_groups
    for insert with check (owner_id = auth.uid());
drop policy if exists "split_groups: owner edits" on public.split_groups;
create policy "split_groups: owner edits" on public.split_groups
    for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "split_groups: owner deletes" on public.split_groups;
create policy "split_groups: owner deletes" on public.split_groups
    for delete using (owner_id = auth.uid());

-- Members (the owner adds and removes name-only friends; joining goes through join_group)
drop policy if exists "split_members: view" on public.split_members;
create policy "split_members: view" on public.split_members
    for select using (public.can_view_group(group_id));
drop policy if exists "split_members: owner adds friends" on public.split_members;
create policy "split_members: owner adds friends" on public.split_members
    for insert with check (public.is_group_owner(group_id) and user_id is null);
drop policy if exists "split_members: owner removes" on public.split_members;
create policy "split_members: owner removes" on public.split_members
    for delete using (public.is_group_owner(group_id) and user_id is distinct from auth.uid());

-- Bills: anyone who can see the group can read them; members add them;
-- the person who added a bill (or the owner) can delete it.
drop policy if exists "split_bills: view" on public.split_bills;
create policy "split_bills: view" on public.split_bills
    for select using (public.can_view_group(group_id));
drop policy if exists "split_bills: members add" on public.split_bills;
create policy "split_bills: members add" on public.split_bills
    for insert with check (public.is_group_member(group_id) and created_by = auth.uid());
drop policy if exists "split_bills: author or owner deletes" on public.split_bills;
create policy "split_bills: author or owner deletes" on public.split_bills
    for delete using (created_by = auth.uid() or public.is_group_owner(group_id));

grant select, insert, update, delete on public.split_groups to authenticated;
grant select, insert, delete on public.split_members, public.split_bills to authenticated;
