-- Equistasi Studio → Progetti: schede di stile condivise (tono, colori, voce, musica, materiale, esempi) e ruolo di ogni utente ufficio.
-- Le schede le legge e scrive SOLO la funzione «studio-agent» (service role), che controlla il ruolo.
alter table public.news_editors add column if not exists progetti text not null default 'nessuno'
  check (progetti in ('nessuno', 'usa', 'modifica'));     -- i super admin possono sempre tutto

create table if not exists public.studio_projects (
  id uuid primary key default gen_random_uuid(),
  regole boolean not null default false,                  -- true = la scheda unica «Regole Equistasi», valida per tutti i reel
  name text not null check (length(name) between 1 and 80),
  card jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by text,
  deleted_at timestamptz                                  -- eliminata = nascosta, recuperabile
);
create unique index if not exists studio_projects_regole on public.studio_projects (regole) where regole;
alter table public.studio_projects enable row level security;
revoke all on public.studio_projects from anon, authenticated;
grant select, insert, update on public.studio_projects to service_role;

insert into storage.buckets (id, name, public, file_size_limit) values ('studio-progetti', 'studio-progetti', false, 25000000) on conflict (id) do nothing;

-- Ruoli: li vede e li cambia solo un super admin, da Utenti → Utenti ufficio
create or replace function public.studio_ruoli() returns table (email text, progetti text)
language sql stable security definer set search_path = public as $$
  select e.email, case when e.super then 'modifica' else e.progetti end from public.news_editors e where public.is_super_admin();
$$;
create or replace function public.studio_ruolo_set(p_email text, p_ruolo text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin() then raise exception 'solo_super'; end if;
  if p_ruolo is null or p_ruolo not in ('nessuno', 'usa', 'modifica') then raise exception 'ruolo'; end if;
  update public.news_editors set progetti = p_ruolo where lower(email) = lower(p_email);
  if not found then raise exception 'non_ufficio'; end if;
end $$;
revoke all on function public.studio_ruoli(), public.studio_ruolo_set(text, text) from public, anon;
grant execute on function public.studio_ruoli(), public.studio_ruolo_set(text, text) to authenticated;
