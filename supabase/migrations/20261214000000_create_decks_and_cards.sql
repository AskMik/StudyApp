create table if not exists public.decks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) > 0),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  deck_id uuid not null,
  front text not null check (char_length(btrim(front)) > 0),
  back text not null check (char_length(btrim(back)) > 0),
  box smallint not null default 1 check (box between 1 and 5),
  created_at timestamptz not null default now(),
  constraint cards_deck_owner_fk
    foreign key (deck_id, user_id)
    references public.decks (id, user_id)
    on delete cascade
);

create index if not exists decks_user_id_created_at_idx
  on public.decks (user_id, created_at);
create index if not exists cards_user_id_deck_id_idx
  on public.cards (user_id, deck_id);

alter table public.decks enable row level security;
alter table public.cards enable row level security;

revoke all on table public.decks, public.cards from public, anon, authenticated;
grant select, insert, update, delete on table public.decks, public.cards to authenticated;

create policy "Users can read their own decks"
  on public.decks for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can create their own decks"
  on public.decks for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can update their own decks"
  on public.decks for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users can delete their own decks"
  on public.decks for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can read their own cards"
  on public.cards for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can create their own cards"
  on public.cards for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.decks
      where decks.id = cards.deck_id and decks.user_id = (select auth.uid())
    )
  );
create policy "Users can update their own cards"
  on public.cards for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.decks
      where decks.id = cards.deck_id and decks.user_id = (select auth.uid())
    )
  );
create policy "Users can delete their own cards"
  on public.cards for delete to authenticated
  using ((select auth.uid()) = user_id);
