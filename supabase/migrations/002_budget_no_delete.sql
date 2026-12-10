-- =========================================================
-- Dr. Wallet: once a budget is set it can be edited, never deleted.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- =========================================================

-- Replace the "do anything with your own row" rule with read/create/edit only.
drop policy if exists "budgets: own rows" on public.budgets;
drop policy if exists "budgets: read own" on public.budgets;
drop policy if exists "budgets: create own" on public.budgets;
drop policy if exists "budgets: edit own" on public.budgets;

create policy "budgets: read own" on public.budgets
    for select using (auth.uid() = user_id);
create policy "budgets: create own" on public.budgets
    for insert with check (auth.uid() = user_id);
create policy "budgets: edit own" on public.budgets
    for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- No delete permission at all for users of the website.
revoke delete on public.budgets from authenticated, anon;

-- A budget must be more than zero (editing it to 0 would be a delete in disguise).
alter table public.budgets drop constraint if exists budgets_amount_check;
alter table public.budgets drop constraint if exists budgets_amount_positive;
alter table public.budgets add constraint budgets_amount_positive check (amount > 0);
