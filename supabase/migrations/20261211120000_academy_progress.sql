-- Avanzamento nei corsi dell'Academy e attestati, comunicati dal corso stesso (pagina dell'utente).
-- Li legge solo la funzione academy-admin (pagina admin/academy.html).
create table if not exists public.academy_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  course text not null check (course in ('easy','neuro')),
  full_name text not null default '',
  done int not null default 0,
  total int not null default 0,
  completed_at timestamptz,
  certificate_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, course)
);
alter table public.academy_progress enable row level security;
-- nessuna policy: si scrive solo con la funzione qui sotto, si legge solo dalle edge functions (service_role)

create or replace function public.academy_progress_report(p_course text, p_done int, p_total int, p_completed boolean default false, p_name text default null, p_cert boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); nm text := btrim(left(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'), 120)); meta text;
begin
  if uid is null or p_course not in ('easy','neuro') then return; end if;
  select btrim(left(coalesce(raw_user_meta_data->>'full_name', ''), 120)) into meta from auth.users where id = uid;
  insert into public.academy_progress as p (user_id, course, full_name, done, total, completed_at, certificate_at, updated_at)
  values (uid, p_course, coalesce(nullif(nm, ''), meta, ''), greatest(0, least(coalesce(p_done, 0), 100)), greatest(0, least(coalesce(p_total, 0), 100)),
          case when p_completed then now() end, case when p_cert then now() end, now())
  on conflict (user_id, course) do update set
    -- il nome scritto sull'attestato vale più di quello della registrazione
    full_name = case when nm <> '' then nm when p.full_name = '' then coalesce(meta, '') else p.full_name end,
    done = greatest(p.done, excluded.done),
    total = greatest(p.total, excluded.total),
    completed_at = coalesce(p.completed_at, excluded.completed_at),
    certificate_at = coalesce(p.certificate_at, excluded.certificate_at),
    updated_at = now();
end $$;
revoke all on function public.academy_progress_report(text,int,int,boolean,text,boolean) from public, anon;
grant execute on function public.academy_progress_report(text,int,int,boolean,text,boolean) to authenticated;
