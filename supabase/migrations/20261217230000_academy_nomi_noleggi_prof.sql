-- Academy (pannello): nome del cliente accanto al seriale del Noleggio Prof, dalla Rubrica di Airtable copiata ogni notte.
-- Per ogni seriale vale il noleggio in corso, altrimenti il cliente più recente. Legge solo l'ufficio (news_editors).
create or replace function public.academy_prof_names() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_news_editor() then return '{}'::jsonb; end if;
  return (select coalesce(jsonb_object_agg(x.serial, x.nome), '{}') from (
    select distinct on (cd.serial) cd.serial, c.nome
      from public.customer_devices cd
      join public.customers c on c.airtable_id = cd.customer_id
      join public.devices d on d.serial = cd.serial
     where (d.pro or upper(trim(d.tipo)) = 'NOLEGGIO PROF') and c.nome <> ''
     order by cd.serial, (cd.relazione = 'noleggio' and not c.noleggio_reso) desc, c.data_noleggio desc nulls last, c.updated_at desc) x);
end $$;
revoke all on function public.academy_prof_names() from public, anon;
grant execute on function public.academy_prof_names() to authenticated;
