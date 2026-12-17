-- Statistiche: conta anche i codici di prova privati (devices.demo = true), senza mostrarli per intero.
-- I codici dei revisori Apple e Google non si scrivono in questo repository (è pubblico).
do $m$
declare
  def text := pg_get_functiondef('public.app_device_stats(text)'::regprocedure);
  old_v text := $a$from (values ('DEMO2026'), ('DEMOPRO2026')) s(sr) left join public.demo_uses u on u.serial = s.sr$a$;
  new_v text := $a$from (select serial sr from public.demo_uses union select serial from public.devices where demo) s left join public.demo_uses u on u.serial = s.sr$a$;
begin
  if position(new_v in def) = 0 and position(old_v in def) = 0 then raise exception 'app_device_stats: definizione inattesa'; end if;
  def := replace(def, old_v, new_v);
  def := replace(def, $a$jsonb_build_object('serial', sr, 'phones'$a$,
    $a$jsonb_build_object('serial', case when sr like 'DEMO%' then sr else left(sr, 6) || '•••' end, 'phones'$a$);
  execute def;
end $m$;
