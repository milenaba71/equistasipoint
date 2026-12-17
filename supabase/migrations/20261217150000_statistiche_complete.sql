-- Statistiche complete dell'app (statistiche.html): periodo a scelta, confronto con il periodo prima,
-- persone nuove e che tornano, andamento per giorno, strumenti usati, ritorno nelle settimane dopo.
-- Solo numeri totali: mai codici telefono, seriali o nomi.
-- Accesso: chi è entrato nel pannello (news_editors) oppure chi ha il codice di statistiche.html.
create or replace function public.app_stats_overview(p_days integer default 30, p_code text default '')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  n int := case when p_days in (7, 30, 90) then p_days else 30 end;
  oggi date := (now() at time zone 'Europe/Rome')::date;
  dal date := oggi - n + 1;
  prima date := oggi - 2 * n + 1;
begin
  if not public.is_news_editor() and not exists (select 1 from public.app_stats_access
       where code_hash = encode(sha256(convert_to(upper(trim(coalesce(p_code, ''))), 'UTF8')), 'hex')) then
    perform pg_sleep(1);
    return jsonb_build_object('ok', false);
  end if;
  return (
    with u as materialized (
      select day, phone_id, kind, platform, sections from public.app_usage_day
    ), primo as (   -- primo giorno con un dispositivo abbinato
      select phone_id, min(day) d0 from u where kind <> '' group by 1
    ), per as (     -- una riga per telefono e per periodo
      select (day >= dal) ora, phone_id, count(*) giorni, count(*) filter (where kind <> '') giorni_disp,
             bool_or(kind <> '') disp,
             (array_agg(kind order by day desc) filter (where kind <> ''))[1] kind,
             (array_agg(coalesce(nullif(platform, ''), 'altro') order by day desc))[1] platform
        from u where day between prima and oggi group by 1, 2
    ), tot as (
      select t.ora, jsonb_build_object(
        'people', count(p.phone_id) filter (where p.disp),
        'visitors', count(p.phone_id) filter (where not p.disp),
        'new', count(p.phone_id) filter (where p.disp and f.d0 >= case when t.ora then dal else prima end),
        'days', coalesce(round(avg(p.giorni_disp) filter (where p.disp), 1), 0)) j
        from (values (true), (false)) t(ora) left join per p on p.ora = t.ora left join primo f on f.phone_id = p.phone_id
       group by 1
    ), sez as (
      select sc, count(distinct phone_id) filter (where day >= dal) c, count(distinct phone_id) filter (where day < dal) p
        from u, unnest(sections) sc where kind <> '' and day between prima and oggi group by 1
    ), inizio as (select min(day) d from u), inizio_sez as (select min(day) d from u where cardinality(sections) > 0),
    coorti as (     -- settimana di inizio e settimane complete dopo
      select date_trunc('week', d0)::date w, count(*) n from primo
       where d0 >= date_trunc('week', oggi)::date - 56 group by 1
    )
    select jsonb_build_object(
      'ok', true, 'days', n, 'from', dal, 'to', oggi,
      'since', (select d from inizio), 'sections_since', (select d from inizio_sez),
      'prev_ok', coalesce((select d from inizio) <= prima, false),
      'prev_sections_ok', coalesce((select d from inizio_sez) <= prima, false),
      'cur', (select j from tot where ora), 'prev', (select j from tot where not ora),
      'kind', (select coalesce(jsonb_object_agg(kind, c), '{}') from (select kind, count(*) c from per where ora and disp group by 1) a),
      'platform', (select coalesce(jsonb_object_agg(platform, c), '{}') from (select platform, count(*) c from per where ora and disp group by 1) a),
      'daily', (select coalesce(jsonb_agg(jsonb_build_object('d', g.d, 'people', coalesce(x.p, 0), 'visitors', coalesce(x.v, 0)) order by g.d), '[]')
        from (select i::date d from generate_series(greatest(dal, (select d from inizio))::timestamp, oggi::timestamp, interval '1 day') i) g
        left join (select day, count(*) filter (where kind <> '') p, count(*) filter (where kind = '') v from u where day >= dal group by 1) x on x.day = g.d),
      'sections', (select coalesce(jsonb_agg(jsonb_build_object('k', sc, 'n', c, 'p', p) order by c desc, sc), '[]') from sez),
      'cohorts', (select coalesce(jsonb_agg(jsonb_build_object('week', c.w, 'n', c.n, 'back', (
            select coalesce(jsonb_agg((select count(distinct u.phone_id) from u join primo f on f.phone_id = u.phone_id
                     where f.d0 >= c.w and f.d0 < c.w + 7 and u.kind <> '' and u.day >= c.w + 7 * k and u.day < c.w + 7 * k + 7) order by k), '[]')
              from generate_series(1, 4) k where c.w + 7 * k + 7 <= oggi)) order by c.w desc), '[]') from coorti c)
    ));
end;
$$;
revoke all on function public.app_stats_overview(integer, text) from public;
grant execute on function public.app_stats_overview(integer, text) to anon, authenticated;

-- Letture di novità e popup: le legge solo il pannello, dopo l'accesso. Senza accesso non si chiamano più.
revoke all on function public.news_stats() from public, anon;
revoke all on function public.popup_stats() from public, anon;
grant execute on function public.news_stats() to authenticated;
grant execute on function public.popup_stats() to authenticated;

-- Stesse statistiche di prima (settimane e dispositivi): ora si aprono anche con l'accesso del pannello, oltre che con il codice.
create or replace function public.app_week_stats(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_news_editor() and not exists (select 1 from public.app_stats_access
                  where code_hash = encode(sha256(convert_to(upper(trim(coalesce(p_code, ''))), 'UTF8')), 'hex')) then
    perform pg_sleep(1);
    return jsonb_build_object('ok', false);
  end if;
  return jsonb_build_object('ok', true, 'weeks', (
    select coalesce(jsonb_agg(w order by w->>'week' desc), '[]') from (
      select jsonb_build_object(
        'week', to_char(wk, 'YYYY-MM-DD'),
        'people', (select count(distinct phone_id) from public.app_usage_day where day >= wk and day < wk + 7 and kind <> ''),
        'visitors', (select count(distinct a.phone_id) from public.app_usage_day a
                      where a.day >= wk and a.day < wk + 7 and a.kind = ''
                        and not exists (select 1 from public.app_usage_day b
                                         where b.phone_id = a.phone_id and b.day >= wk and b.day < wk + 7 and b.kind <> '')),
        'kind', (select coalesce(jsonb_object_agg(k, n), '{}') from (
            select kind k, count(distinct phone_id) n
              from public.app_usage_day where day >= wk and day < wk + 7 and kind <> '' group by 1) x),
        'platform', (select coalesce(jsonb_object_agg(p, n), '{}') from (
            select coalesce(nullif(platform, ''), 'altro') p, count(distinct phone_id) n
              from public.app_usage_day where day >= wk and day < wk + 7 and kind <> '' group by 1) x),
        'sections', (select coalesce(jsonb_object_agg(sc, n), '{}') from (
            select sc, count(distinct phone_id) n
              from public.app_usage_day, unnest(sections) sc where day >= wk and day < wk + 7 and kind <> '' group by 1) x)
      ) w
      from generate_series(date_trunc('week', current_date)::date - 77, date_trunc('week', current_date)::date, interval '7 days') g(wk0),
           lateral (select wk0::date wk) z
    ) s));
end;
$$;

create or replace function public.app_device_stats(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_news_editor() and not exists (select 1 from public.app_stats_access
                  where code_hash = encode(sha256(convert_to(upper(trim(coalesce(p_code, ''))), 'UTF8')), 'hex')) then
    perform pg_sleep(1);
    return jsonb_build_object('ok', false);
  end if;
  return jsonb_build_object(
    'ok', true,
    'since', (select min(at)::date from public.link_log),
    'devices', (select count(*) from public.phone_links where serial not like 'DEMO%'),
    'phones', (select count(distinct phone_id) from public.phone_links where serial not like 'DEMO%'),
    'last7', (select count(*) from public.phone_links where serial not like 'DEMO%' and linked_at > now() - interval '7 days'),
    'last30', (select count(*) from public.phone_links where serial not like 'DEMO%' and linked_at > now() - interval '30 days'),
    'kind', (select coalesce(jsonb_object_agg(t, n), '{}') from (
        select coalesce(nullif(trim(d.tipo), ''), 'altro') t, count(*) n
          from public.phone_links p join public.devices d on d.serial = p.serial
         where p.serial not like 'DEMO%' group by 1) x),
    'weeks', (select coalesce(jsonb_agg(jsonb_build_object('week', w, 'n', n) order by w desc), '[]') from (
        select to_char(date_trunc('week', at)::date, 'YYYY-MM-DD') w, count(distinct serial) n
          from public.link_log
         where action = 'abbinato' and serial not like 'DEMO%' and at > now() - interval '12 weeks'
         group by 1) y),
    'demo_since', (select min(first_at)::date from public.demo_uses),
    'demo', (select coalesce(jsonb_agg(jsonb_build_object('serial', sr, 'phones', n, 'last7', n7) order by sr), '[]') from (
        select s.sr, count(u.phone_id) n, count(u.phone_id) filter (where u.last_at > now() - interval '7 days') n7
          from (values ('DEMO2026'), ('DEMOPRO2026')) s(sr) left join public.demo_uses u on u.serial = s.sr
         group by s.sr) z)
  );
end;
$$;
