-- Sito: pagina «L'azienda» modificabile da admin, contratti caricati da admin e consensi dei clienti con ID digitale.

-- ───────── Spazi per i file ─────────
-- sito: immagini della pagina azienda (pubbliche). contratti: PDF di contratti e informative (pubblici, per farli leggere
-- prima della firma). I contratti NON si possono cancellare né sovrascrivere: restano come prova di cosa è stato accettato.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sito', 'sito', true, 6291456, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('contratti', 'contratti', true, 15728640, array['application/pdf'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists sito_img_insert on storage.objects;
create policy sito_img_insert on storage.objects for insert to authenticated with check (bucket_id = 'sito' and public.is_news_editor());
drop policy if exists sito_img_update on storage.objects;
create policy sito_img_update on storage.objects for update to authenticated using (bucket_id = 'sito' and public.is_news_editor());
drop policy if exists sito_img_delete on storage.objects;
create policy sito_img_delete on storage.objects for delete to authenticated using (bucket_id = 'sito' and public.is_news_editor());
drop policy if exists contratti_insert on storage.objects;
create policy contratti_insert on storage.objects for insert to authenticated with check (bucket_id = 'contratti' and public.is_news_editor());

-- ───────── Pagina «L'azienda» ─────────
create table if not exists public.azienda_sections (
  id uuid primary key default gen_random_uuid(),
  position integer not null default 0,
  kind text not null default 'testo' check (kind in ('intro','testo','galleria','numeri')),
  eyebrow text not null default '' check (char_length(eyebrow) <= 60),
  title text not null default '' check (char_length(title) <= 160),
  body text not null default '' check (char_length(body) <= 6000),
  images jsonb not null default '[]'::jsonb,        -- [{url, alt, caption}]
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by text not null default ''
);
alter table public.azienda_sections enable row level security;
drop policy if exists azienda_read on public.azienda_sections;
create policy azienda_read on public.azienda_sections for select to anon, authenticated using (published or public.is_news_editor());
drop policy if exists azienda_editor_all on public.azienda_sections;
create policy azienda_editor_all on public.azienda_sections for all to authenticated using (public.is_news_editor()) with check (public.is_news_editor());
drop trigger if exists azienda_touch on public.azienda_sections;
create trigger azienda_touch before update on public.azienda_sections for each row execute function public.news_touch();
grant select on public.azienda_sections to anon, authenticated;
grant insert, update, delete on public.azienda_sections to authenticated;

-- ───────── Contratti e informative ─────────
-- Una nuova versione = un nuovo documento. Una sola versione attiva per tipo.
create table if not exists public.contracts (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('noleggio','vendita','privacy')),
  title text not null check (char_length(title) between 3 and 160),
  version text not null check (char_length(version) between 1 and 40),
  file_path text not null,                           -- percorso nel bucket «contratti»
  file_url text not null,
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),  -- impronta del PDF: prova di quale testo è stato accettato
  size integer,
  clausole text not null default '' check (char_length(clausole) <= 2000), -- clausole da approvare a parte (artt. 1341-1342 c.c.)
  active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by text not null default ''
);
create unique index if not exists contracts_one_active on public.contracts (kind) where active;
alter table public.contracts enable row level security;
drop policy if exists contracts_read on public.contracts;
create policy contracts_read on public.contracts for select to anon, authenticated using (active or public.is_news_editor());
drop policy if exists contracts_editor_insert on public.contracts;
create policy contracts_editor_insert on public.contracts for insert to authenticated with check (public.is_news_editor());
drop policy if exists contracts_editor_update on public.contracts;
create policy contracts_editor_update on public.contracts for update to authenticated using (public.is_news_editor()) with check (public.is_news_editor());
-- nessuna policy di delete: i contratti non si cancellano
grant select on public.contracts to anon, authenticated;
grant insert on public.contracts to authenticated;
grant update (active, title, updated_at, updated_by) on public.contracts to authenticated;
drop trigger if exists contracts_touch on public.contracts;
create trigger contracts_touch before update on public.contracts for each row execute function public.news_touch();

-- ───────── Consensi (chi ha accettato cosa, quando, da dove) ─────────
create table if not exists public.consents (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,                         -- ID digitale leggibile, es. EQ-20261213-7K3QXP
  created_at timestamptz not null default now(),
  status text not null default 'in_attesa' check (status in ('in_attesa','confermato','non_concluso')),
  confirmed_at timestamptz,
  order_id uuid references public.orders(id) on delete set null,
  tipo text not null,                                -- tipo d'ordine: noleggio, acquisto, noleggio+acquisto
  contract_id uuid references public.contracts(id) on delete restrict,
  contract_kind text, contract_title text, contract_version text, contract_sha256 text, contract_url text,
  privacy_id uuid references public.contracts(id) on delete restrict,
  privacy_version text, privacy_sha256 text, privacy_url text,
  accepted_contract boolean not null default false,
  accepted_clausole boolean,
  accepted_privacy boolean not null default false,
  declarations jsonb not null default '[]'::jsonb,   -- testo esatto delle caselle spuntate
  accepted_at timestamptz not null default now(),
  ip text, user_agent text, page_url text,
  stripe_session text,
  name text, email text, phone text, codice_fiscale text, address jsonb
);
create index if not exists consents_created_idx on public.consents (created_at desc);
alter table public.consents enable row level security;
drop policy if exists consents_editor_read on public.consents;
create policy consents_editor_read on public.consents for select to authenticated using (public.is_news_editor());
grant select on public.consents to authenticated;
grant all on public.consents to service_role;

-- Ciò che è stato accettato non si cambia più (neanche dal service_role)
create or replace function public.consents_lock()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.code is distinct from old.code or new.created_at is distinct from old.created_at or new.accepted_at is distinct from old.accepted_at
     or new.contract_id is distinct from old.contract_id or new.contract_sha256 is distinct from old.contract_sha256
     or new.contract_version is distinct from old.contract_version or new.privacy_id is distinct from old.privacy_id
     or new.privacy_sha256 is distinct from old.privacy_sha256 or new.accepted_contract is distinct from old.accepted_contract
     or new.accepted_clausole is distinct from old.accepted_clausole or new.accepted_privacy is distinct from old.accepted_privacy
     or new.declarations is distinct from old.declarations or new.ip is distinct from old.ip or new.user_agent is distinct from old.user_agent then
    raise exception 'il consenso registrato non si può modificare';
  end if;
  return new;
end $$;
drop trigger if exists consents_lock on public.consents;
create trigger consents_lock before update on public.consents for each row execute function public.consents_lock();
create or replace function public.consents_nodelete()
returns trigger language plpgsql set search_path = '' as $$
begin raise exception 'i consensi non si cancellano'; end $$;
drop trigger if exists consents_nodelete on public.consents;
create trigger consents_nodelete before delete on public.consents for each row execute function public.consents_nodelete();

-- Il PDF di un contratto non si cambia dopo il caricamento (nuova versione = nuovo documento)
create or replace function public.contracts_lock()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.file_path is distinct from old.file_path or new.file_url is distinct from old.file_url or new.sha256 is distinct from old.sha256
     or new.version is distinct from old.version or new.kind is distinct from old.kind or new.clausole is distinct from old.clausole then
    raise exception 'un contratto caricato non si modifica: carica una nuova versione';
  end if;
  return new;
end $$;
drop trigger if exists contracts_lock on public.contracts;
create trigger contracts_lock before update on public.contracts for each row execute function public.contracts_lock();

alter table public.orders add column if not exists consent_code text;
alter table public.orders add column if not exists email_sent_at timestamptz;

-- Nessun accesso anonimo ai consensi; scritture solo da editor (dove previsto) o dalla funzione
revoke all on public.consents from anon;
revoke insert, update, delete, truncate on public.consents from authenticated;
revoke insert, update, delete, truncate on public.contracts from anon;
revoke insert, update, delete, truncate on public.azienda_sections from anon;
