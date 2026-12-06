-- Academy: accessi omaggio creati dall'ufficio (pagina admin/academy.html, funzione Edge «academy-admin»).
-- Gli amministratori sono gli account dell'ufficio in news_editors (per email): vedono anche il corso senza pagare.
alter table public.academy_access add column if not exists note text not null default '';
alter table public.academy_access add column if not exists expires_at timestamptz;   -- vuoto = senza scadenza
alter table public.academy_access add column if not exists created_by text not null default '';

-- Accesso valido: riga non scaduta oppure account dell'ufficio
create or replace function public.academy_has_access()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.academy_access a
                  where a.user_id = auth.uid() and (a.expires_at is null or a.expires_at > now()))
      or exists (select 1 from public.news_editors e
                  where lower(e.email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
revoke all on function public.academy_has_access() from public;
grant execute on function public.academy_has_access() to authenticated;
