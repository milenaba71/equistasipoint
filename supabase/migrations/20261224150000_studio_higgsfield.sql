-- Equistasi Studio: account Higgsfield condiviso con l'ufficio. Tutto riservato al service_role (funzione Edge studio-agent):
-- RLS attiva senza regole = nessun accesso dal browser. I token stanno cifrati nel Vault.
create table if not exists public.studio_hf (
  id int primary key default 1 check (id = 1),
  client_id text, connected_by text, connected_at timestamptz,
  daily_limit int not null default 100 check (daily_limit between 0 and 5000),   -- crediti al giorno per tutto l'ufficio
  lock_until timestamptz
);
insert into public.studio_hf (id) values (1) on conflict do nothing;
create table if not exists public.studio_hf_oauth (
  state text primary key, verifier text not null, client_id text not null, email text not null, created_at timestamptz not null default now()
);
create table if not exists public.studio_hf_jobs (
  id uuid primary key default gen_random_uuid(), email text not null, credits numeric not null, quote_ref text not null, job_id uuid,
  status text not null default 'quote' check (status in ('quote','starting','started','done','failed')),
  created_at timestamptz not null default now(), started_at timestamptz
);
create index if not exists studio_hf_jobs_started on public.studio_hf_jobs (started_at);
alter table public.studio_hf enable row level security;
alter table public.studio_hf_oauth enable row level security;
alter table public.studio_hf_jobs enable row level security;
revoke all on public.studio_hf, public.studio_hf_oauth, public.studio_hf_jobs from anon, authenticated;
grant all on public.studio_hf, public.studio_hf_oauth, public.studio_hf_jobs to service_role;

create or replace function public.studio_hf_token_set(p_value text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  select id into v_id from vault.secrets where name = 'studio_HIGGSFIELD';
  if coalesce(p_value, '') = '' then delete from vault.secrets where id = v_id;
  elsif v_id is null then perform vault.create_secret(p_value, 'studio_HIGGSFIELD', 'Equistasi Studio: accesso a Higgsfield');
  else perform vault.update_secret(v_id, p_value, 'studio_HIGGSFIELD', 'Equistasi Studio: accesso a Higgsfield'); end if;
end $$;
create or replace function public.studio_hf_token_get()
returns text language sql security definer set search_path = '' as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'studio_HIGGSFIELD';
$$;
-- crediti usati oggi (ora italiana)
create or replace function public.studio_hf_used()
returns numeric language sql stable security definer set search_path = '' as $$
  select coalesce(sum(credits), 0) from public.studio_hf_jobs
  where status in ('starting','started','done') and started_at >= date_trunc('day', now() at time zone 'Europe/Rome') at time zone 'Europe/Rome';
$$;
-- prenota i crediti di un preventivo; una richiesta alla volta, così il tetto non si supera
create or replace function public.studio_hf_start(p_id uuid, p_email text)
returns text language plpgsql security definer set search_path = '' as $$
declare v_limit int; v_credits numeric;
begin
  select daily_limit into v_limit from public.studio_hf where id = 1 for update;
  select credits into v_credits from public.studio_hf_jobs
    where id = p_id and email = p_email and status = 'quote' and created_at > now() - interval '30 minutes' for update;
  if v_credits is null then return 'expired'; end if;
  if public.studio_hf_used() + v_credits > v_limit then return 'limit'; end if;
  update public.studio_hf_jobs set status = 'starting', started_at = now() where id = p_id;
  return 'ok';
end $$;
-- un solo rinnovo del token alla volta (Higgsfield può cambiare il refresh token a ogni uso)
create or replace function public.studio_hf_lock()
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.studio_hf set lock_until = now() + interval '20 seconds' where id = 1 and (lock_until is null or lock_until < now());
  return found;
end $$;
revoke all on function public.studio_hf_token_set(text), public.studio_hf_token_get(), public.studio_hf_used(), public.studio_hf_start(uuid,text), public.studio_hf_lock() from public, anon, authenticated;
grant execute on function public.studio_hf_token_set(text), public.studio_hf_token_get(), public.studio_hf_used(), public.studio_hf_start(uuid,text), public.studio_hf_lock() to service_role;
