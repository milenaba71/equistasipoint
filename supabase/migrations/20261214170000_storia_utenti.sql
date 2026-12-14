-- Storia degli utenti del pannello: accessi e modifiche, leggibile solo dai super admin (/admin/ → Utenti → Storia utenti).
-- Scrivono: i trigger sulle tabelle gestite dall'admin (modifiche fatte con il login dell'ufficio o dell'agenzia),
-- la funzione admin_log_accesso() all'apertura del pannello e le funzioni «newsletter» e «sito-checkout» (azioni lato server).
create table if not exists public.admin_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  email text not null,
  azione text not null,            -- accesso | crea | modifica | elimina | oppure il nome dell'azione della funzione
  tabella text,                    -- tabella o funzione
  n int not null default 1,        -- righe toccate
  dettaglio jsonb                  -- righe (riferimento, titolo, campi cambiati) o dati dell'azione
);
create index if not exists admin_log_at on public.admin_log (at desc);
create index if not exists admin_log_email on public.admin_log (lower(email), at desc);
alter table public.admin_log enable row level security;

create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.news_editors e where lower(e.email) = lower(coalesce(auth.jwt() ->> 'email', '')) and e.super);
$$;
grant execute on function public.is_super_admin() to authenticated;

drop policy if exists admin_log_read on public.admin_log;
create policy admin_log_read on public.admin_log for select to authenticated using (public.is_super_admin());
grant select on public.admin_log to authenticated;
-- nessuna scrittura diretta: solo trigger e funzioni (security definer / service role)

-- Accesso al pannello: al massimo una riga ogni 20 minuti per persona
create or replace function public.admin_log_accesso() returns void
language plpgsql security definer set search_path = public as $$
declare em text := lower(coalesce(auth.jwt() ->> 'email', ''));
begin
  if em = '' or not (public.is_news_editor() or public.is_marketing_editor()) then return; end if;
  if exists (select 1 from public.admin_log where lower(email) = em and azione = 'accesso' and at > now() - interval '20 minutes') then return; end if;
  insert into public.admin_log (email, azione, tabella, dettaglio) values (em, 'accesso', 'pannello', jsonb_build_object('ip', split_part(coalesce(current_setting('request.headers', true)::jsonb ->> 'x-forwarded-for', ''), ',', 1)));
end $$;
revoke all on function public.admin_log_accesso() from public, anon;
grant execute on function public.admin_log_accesso() to authenticated;

-- Modifiche: un trigger per istruzione (un import di 500 contatti = 1 riga), con fino a 20 righe di dettaglio.
-- TG_ARGV[0] = colonne della chiave, separate da virgola.
create or replace function public.admin_log_trg() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  em text := lower(coalesce(auth.jwt() ->> 'email', ''));
  pk text[] := string_to_array(tg_argv[0], ',');
  righe jsonb; tot int;
  salta text[] := array['updated_at', 'lock_until', 'created_at'];
begin
  if em = '' then return null; end if;   -- service role, cliente anonimo, processi automatici: non è un utente del pannello
  if tg_op = 'INSERT' then
    select count(*), jsonb_agg(r) filter (where rn <= 20) into tot, righe from (
      select row_number() over () rn, jsonb_build_object('rif', (select string_agg(j ->> c, ' · ') from unnest(pk) c), 'titolo', left(coalesce(j ->> 'title', j ->> 'name', j ->> 'subject', j ->> 'titolo', j ->> 'email', j ->> 'key', ''), 120)) r
      from (select to_jsonb(n) j from new_rows n) x) y;
  elsif tg_op = 'DELETE' then
    select count(*), jsonb_agg(r) filter (where rn <= 20) into tot, righe from (
      select row_number() over () rn, jsonb_build_object('rif', (select string_agg(j ->> c, ' · ') from unnest(pk) c), 'titolo', left(coalesce(j ->> 'title', j ->> 'name', j ->> 'subject', j ->> 'titolo', j ->> 'email', j ->> 'key', ''), 120)) r
      from (select to_jsonb(o) j from old_rows o) x) y;
  else
    select count(*), jsonb_agg(r) filter (where rn <= 20) into tot, righe from (
      select row_number() over () rn, jsonb_build_object('rif', a.rif, 'titolo', left(coalesce(b.j ->> 'title', b.j ->> 'name', b.j ->> 'subject', b.j ->> 'titolo', b.j ->> 'email', b.j ->> 'key', ''), 120),
        'campi', (select jsonb_object_agg(k, jsonb_build_object('da', left(a.j ->> k, 80), 'a', left(b.j ->> k, 80)))
                  from jsonb_object_keys(b.j) k where (a.j -> k) is distinct from (b.j -> k) and k <> all (salta))) r
      from (select to_jsonb(o) j, (select string_agg(to_jsonb(o) ->> c, ' · ') from unnest(pk) c) rif from old_rows o) a
      join (select to_jsonb(n) j, (select string_agg(to_jsonb(n) ->> c, ' · ') from unnest(pk) c) rif from new_rows n) b using (rif)
      where exists (select 1 from jsonb_object_keys(b.j) k where (a.j -> k) is distinct from (b.j -> k) and k <> all (salta))) y;
  end if;
  if coalesce(tot, 0) = 0 then return null; end if;
  insert into public.admin_log (email, azione, tabella, n, dettaglio)
  values (em, case tg_op when 'INSERT' then 'crea' when 'DELETE' then 'elimina' else 'modifica' end, tg_table_name, tot, righe);
  return null;
end $$;

do $$
declare t record;
begin
  for t in select * from (values
    ('azienda_sections', 'id'), ('contracts', 'id'), ('news', 'id'), ('newsletter_campaigns', 'id'), ('newsletter_contacts', 'id'),
    ('orders', 'id'), ('point_photos', 'id'), ('popups', 'id'), ('site_content', 'key'), ('sito_stripe_prices', 'prodotto,variante'),
    ('stores', 'id'), ('news_editors', 'email'), ('marketing_editors', 'email'), ('academy_access', 'course,user_id')) v(tab, pk)
  loop
    execute format('drop trigger if exists admin_log_i on public.%I', t.tab);
    execute format('drop trigger if exists admin_log_u on public.%I', t.tab);
    execute format('drop trigger if exists admin_log_d on public.%I', t.tab);
    execute format('create trigger admin_log_i after insert on public.%I referencing new table as new_rows for each statement execute function public.admin_log_trg(%L)', t.tab, t.pk);
    execute format('create trigger admin_log_u after update on public.%I referencing old table as old_rows new table as new_rows for each statement execute function public.admin_log_trg(%L)', t.tab, t.pk);
    execute format('create trigger admin_log_d after delete on public.%I referencing old table as old_rows for each statement execute function public.admin_log_trg(%L)', t.tab, t.pk);
  end loop;
end $$;

-- la storia non si modifica né si cancella dal pannello
revoke insert, update, delete, truncate on public.admin_log from anon, authenticated;

-- Azioni fatte su Stripe dal pannello (codici sconto, promemoria del carrello): le registra il pannello con il login di chi le fa
create or replace function public.admin_log_evento(azione text, dettaglio jsonb default null) returns void
language plpgsql security definer set search_path = public as $$
declare em text := lower(coalesce(auth.jwt() ->> 'email', ''));
begin
  if em = '' or not public.is_news_editor() then return; end if;
  if azione not in ('sconto_crea', 'sconto_attiva', 'sconto_disattiva', 'promemoria_carrello') then return; end if;
  if length(coalesce(dettaglio::text, '')) > 2000 then dettaglio := null; end if;
  insert into public.admin_log (email, azione, tabella, dettaglio) values (em, azione, 'shop', dettaglio);
end $$;
revoke all on function public.admin_log_evento(text, jsonb) from public, anon;
grant execute on function public.admin_log_evento(text, jsonb) to authenticated;
