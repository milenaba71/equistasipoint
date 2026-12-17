-- devices.prova: codice di prova privato con gli strumenti Prof ma senza PDF né Academy (a differenza di demo = true).
-- La sincronizzazione da Airtable non lo cancella. I codici non si scrivono qui: il repository è pubblico.
alter table public.devices add column if not exists prova boolean not null default false;
create or replace function public.devices_prova_non_cancellare() returns trigger language plpgsql set search_path = public as $$ begin return null; end $$;
drop trigger if exists devices_prova_keep on public.devices;
create trigger devices_prova_keep before delete on public.devices for each row when (old.prova) execute function public.devices_prova_non_cancellare();
do $m$
declare
  def text := pg_get_functiondef('public.pair_device(text,text,boolean)'::regprocedure);
  a1 text := $a$  if s in ('DEMO2026', 'DEMOPRO2026') or coalesce(d.demo, false) then$a$;
  n1 text := $a$  -- DEMOPRO2026: chiuso per tutti dal 17/12/2026, sostituito da un codice privato (devices.prova)
  if s = 'DEMOPRO2026' then
    return base || jsonb_build_object('access', false, 'status', 'ended');
  end if;
  if s = 'DEMO2026' or coalesce(d.demo, false) or coalesce(d.prova, false) then$a$;
  ds text := pg_get_functiondef('public.app_device_stats(text)'::regprocedure);
begin
  if position(a1 in def) > 0 then execute replace(def, a1, n1); end if;
  ds := replace(ds, 'select serial from public.devices where demo)', 'select serial from public.devices where demo or prova)');
  execute replace(ds, $a$left(sr, 6) || '•••'$a$, $a$left(sr, 8) || '•••'$a$);
end $m$;
update public.demo_uses set blocked = true where serial = 'DEMOPRO2026';
