-- Sito Equistasi (/sito/): negozi e farmacie dove trovare Equistasi®, gestiti dall'ufficio su /admin/ (scheda «Negozi e farmacie»).
-- Le novità del sito usano la tabella «news» già esistente: si vedono sul sito quelle con 'sito' in audience.
-- Lettura pubblica solo dei punti vendita pubblicati; scrittura solo per gli account in news_editors.

create table if not exists public.stores (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 140),
  kind text not null default 'farmacia' check (kind in ('farmacia', 'parafarmacia', 'sanitaria', 'negozio', 'centro')),
  address text not null default '' check (length(address) <= 200),
  cap text not null default '' check (length(cap) <= 10),
  city text not null default '' check (length(city) <= 80),
  province text not null default '' check (length(province) <= 4),
  region text not null default '' check (length(region) <= 40),
  country text not null default 'IT' check (length(country) = 2),
  phone text not null default '' check (length(phone) <= 40),
  email text not null default '' check (length(email) <= 120),
  website text not null default '' check (website = '' or website ~* '^https://'),
  products text[] not null default '{}',     -- silicon | progel | noleggio | accessori
  notes text not null default '' check (length(notes) <= 300),
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  featured boolean not null default false,  -- punto vendita in evidenza (prima nella lista)
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by text not null default ''
);
create index if not exists stores_city on public.stores (lower(city));
alter table public.stores enable row level security;

drop policy if exists stores_read on public.stores;
create policy stores_read on public.stores for select to anon, authenticated using (published);
drop policy if exists stores_editor_all on public.stores;
create policy stores_editor_all on public.stores for all to authenticated
  using (public.is_news_editor()) with check (public.is_news_editor());

drop trigger if exists stores_touch on public.stores;
create trigger stores_touch before insert or update on public.stores for each row execute function public.news_touch();

grant select on public.stores to anon, authenticated;
grant insert, update, delete on public.stores to authenticated;
