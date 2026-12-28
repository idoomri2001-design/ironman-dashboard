-- Run once in Supabase: SQL Editor > New query > paste > Run.
create table if not exists public.thoughts_items (
  user_id    uuid   not null default auth.uid() references auth.users (id) on delete cascade,
  id         text   not null,
  kind       text   not null check (kind in ('thought', 'book')),
  data       jsonb  not null,
  updated_at bigint not null,
  primary key (user_id, id)
);

alter table public.thoughts_items enable row level security;
revoke all on public.thoughts_items from anon;
grant select, insert, update on public.thoughts_items to authenticated;

drop policy if exists "own items only" on public.thoughts_items;
create policy "own items only" on public.thoughts_items for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
