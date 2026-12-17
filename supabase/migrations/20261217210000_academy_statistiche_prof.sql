-- Academy: aperture e avanzamento di chi entra con il seriale del Noleggio Prof (senza account).
-- Scrive solo la funzione Edge «academy-doc», dopo aver controllato seriale e telefono. Legge solo l'ufficio (news_editors).
create table if not exists public.academy_prof_uses (
  serial text not null,
  kind text not null check (kind in ('easy', 'neuro', 'pdf')),   -- corso, oppure PDF dei protocolli aperti dall'app
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  opens integer not null default 0,
  done integer not null default 0,
  total integer not null default 0,
  completed_at timestamptz,
  primary key (serial, kind)
);
alter table public.academy_prof_uses enable row level security;
revoke all on public.academy_prof_uses from anon, authenticated;

-- Attestati scaricati da chi entra con il seriale: più persone possono usare lo stesso dispositivo.
create table if not exists public.academy_prof_certs (
  serial text not null,
  course text not null check (course in ('easy', 'neuro')),
  full_name text not null,
  certificate_at timestamptz not null default now()
);
create unique index if not exists academy_prof_certs_uno on public.academy_prof_certs (serial, course, lower(full_name));
alter table public.academy_prof_certs enable row level security;
revoke all on public.academy_prof_certs from anon, authenticated;

create or replace function public.academy_prof_cert(p_serial text, p_course text, p_name text)
returns void language sql security definer set search_path = '' as $$
  insert into public.academy_prof_certs (serial, course, full_name)
  select p_serial, p_course, n from (select btrim(left(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'), 120)) n) x
   where (select count(*) from public.academy_prof_certs c where c.serial = p_serial) < 50
  on conflict do nothing;
$$;
revoke all on function public.academy_prof_cert(text, text, text) from public, anon, authenticated;
grant execute on function public.academy_prof_cert(text, text, text) to service_role;

-- p_open: un'apertura. I corsi scaricano lo stesso file più volte a ogni ingresso: entro 10 minuti conta una volta sola.
create or replace function public.academy_prof_log(p_serial text, p_kind text, p_open boolean, p_done integer default 0, p_total integer default 0)
returns void language sql security definer set search_path = '' as $$
  insert into public.academy_prof_uses as u (serial, kind, opens, done, total, completed_at)
  values (p_serial, p_kind, case when p_open then 1 else 0 end, greatest(0, least(p_done, p_total, 100)), greatest(0, least(p_total, 100)),
          case when p_total > 0 and p_done >= p_total then now() end)
  on conflict (serial, kind) do update set
    opens = u.opens + case when p_open and (u.opens = 0 or p_kind = 'pdf' or u.last_at < now() - interval '10 minutes') then 1 else 0 end,
    done = greatest(u.done, excluded.done), total = greatest(u.total, excluded.total),
    completed_at = coalesce(u.completed_at, excluded.completed_at), last_at = now();
$$;
revoke all on function public.academy_prof_log(text, text, boolean, integer, integer) from public, anon, authenticated;
grant execute on function public.academy_prof_log(text, text, boolean, integer, integer) to service_role;

create or replace function public.academy_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_news_editor() then return jsonb_build_object('ok', false); end if;
  return (
    with prof as (
      select d.serial, l.linked_at, l.phone_id from public.devices d left join public.phone_links l on l.serial = d.serial
       where (d.pro or upper(trim(d.tipo)) = 'NOLEGGIO PROF') and not d.demo and not d.prova and d.serial not like 'DEMO%'
    ), ed as (select lower(email) e from public.news_editors),
    acc as (select * from public.academy_access a where lower(a.email) not in (select e from ed))
    select jsonb_build_object(
      'ok', true, 'since', '2026-12-17',
      'prof_total', (select count(*) from prof), 'prof_linked', (select count(*) from prof where linked_at is not null),
      'prof_opened', (select count(distinct u.serial) from public.academy_prof_uses u join prof p on p.serial = u.serial where u.kind <> 'pdf'),
      'courses', (select jsonb_object_agg(c, jsonb_build_object(
          'prof', (select count(*) from public.academy_prof_uses u join prof p on p.serial = u.serial where u.kind = c),
          'bought', (select count(*) from acc where course = c and source = 'stripe'),
          'amount', (select coalesce(sum(amount), 0) from acc where course = c and source = 'stripe'),
          'free', (select count(*) from acc where course = c and source <> 'stripe' and (expires_at is null or expires_at > now())),
          'viewed', (select count(*) from public.academy_progress g join acc a on a.user_id = g.user_id and a.course = g.course where g.course = c),
          'unpaid', (select count(distinct k.user_id) from public.academy_checkouts k where k.course = c and k.session_id like 'cs_live%' and k.status <> 'pagata'
                       and not exists (select 1 from auth.users us join ed on ed.e = lower(us.email) where us.id = k.user_id)
                       and not exists (select 1 from public.academy_access a where a.user_id = k.user_id and a.course = c and a.source = 'stripe'))
        )) from unnest(array['easy', 'neuro']) c),
      -- chi ha aperto, finito e ricevuto l'attestato: account (academy_progress) e Noleggi Prof (per persona se c'è l'attestato)
      'people', (select coalesce(jsonb_agg(to_jsonb(x) order by x.certificate_at desc nulls last, x.completed_at desc nulls last, x.last_at desc), '[]') from (
          select g.full_name as name, us.email::text as email, null::text as serial, g.course, g.done, g.total, g.completed_at, g.certificate_at, g.updated_at as last_at
            from public.academy_progress g join auth.users us on us.id = g.user_id where lower(us.email) not in (select e from ed)
          union all
          select c.full_name, null, c.serial, c.course, u.done, u.total, coalesce(u.completed_at, c.certificate_at), c.certificate_at, coalesce(u.last_at, c.certificate_at)
            from public.academy_prof_certs c left join public.academy_prof_uses u on u.serial = c.serial and u.kind = c.course
          union all
          select '', null, u.serial, u.kind, u.done, u.total, u.completed_at, null, u.last_at from public.academy_prof_uses u
           where u.kind <> 'pdf' and not exists (select 1 from public.academy_prof_certs c where c.serial = u.serial and c.course = u.kind)) x),
      -- pagamenti iniziati e non finiti (solo veri, non di prova), una riga per persona e corso
      'carts', (select coalesce(jsonb_agg(to_jsonb(x) order by x.last_at desc), '[]') from (
          select us.email::text as email, coalesce(max(us.raw_user_meta_data ->> 'full_name'), '') as name, k.course, count(*) as tries, max(k.created_at) as last_at
            from public.academy_checkouts k join auth.users us on us.id = k.user_id
           where k.session_id like 'cs_live%' and k.status <> 'pagata' and lower(us.email) not in (select e from ed)
             and not exists (select 1 from public.academy_access a where a.user_id = k.user_id and a.course = k.course and a.source = 'stripe')
           group by us.id, us.email, k.course) x),
      'devices', (select coalesce(jsonb_agg(jsonb_build_object('serial', p.serial, 'linked', p.linked_at,
          'app_last', (select max(day) from public.app_usage_day a where a.phone_id = p.phone_id),
          'accounts', (select coalesce(jsonb_agg(distinct a.email), '[]') from public.academy_access a where a.source = 'noleggio' and a.note = 'Noleggio Prof ' || p.serial),
          'uses', (select coalesce(jsonb_object_agg(u.kind, jsonb_build_object('first', u.first_at, 'last', u.last_at, 'opens', u.opens, 'done', u.done, 'total', u.total, 'completed', u.completed_at)), '{}')
                     from public.academy_prof_uses u where u.serial = p.serial)
        ) order by p.linked_at desc nulls last), '[]')
        from prof p where p.linked_at is not null or exists (select 1 from public.academy_prof_uses u where u.serial = p.serial))
    ));
end $$;
revoke all on function public.academy_stats() from public, anon;
grant execute on function public.academy_stats() to authenticated;
