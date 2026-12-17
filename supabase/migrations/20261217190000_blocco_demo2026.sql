-- DEMO2026 resta solo per i revisori Apple (app iPhone/iPad). Su Android e sito non entra più nessuno.
-- Chi lo usava prima del 17/12/2026 viene scollegato (demo_uses.blocked), anche su iPhone.
-- Per riammettere un telefono: update public.demo_uses set blocked = false where ...
alter table public.demo_uses add column if not exists blocked boolean not null default false;
update public.demo_uses set blocked = true where serial = 'DEMO2026';

do $m$
declare
  def text := pg_get_functiondef('public.pair_device(text,text,boolean)'::regprocedure);
  anchor text := $a$  if s in ('DEMO2026', 'DEMOPRO2026') or coalesce(d.demo, false) then$a$;
  nuovo text := $a$  -- DEMO2026: solo app iPhone/iPad (revisori Apple). L'app iOS non ha referer e nel suo user agent manca «Safari/».
  if s = 'DEMO2026' and (
       exists (select 1 from public.demo_uses b where b.serial = s and b.phone_id = ph and b.blocked)
       or not coalesce((select h ->> 'user-agent' ~ '(iPhone|iPad|Macintosh)' and h ->> 'user-agent' !~ '(Safari/|Android)'
                               and coalesce(h ->> 'referer', '') !~ '(localhost|equistasi\.com)'
                          from (select nullif(current_setting('request.headers', true), '')::jsonb h) x), false)) then
    return base || jsonb_build_object('access', false, 'status', 'ended');
  end if;
$a$;
begin
  if position('b.blocked' in def) > 0 then return; end if;
  if position(anchor in def) = 0 then raise exception 'pair_device: definizione inattesa'; end if;
  execute replace(def, anchor, nuovo || anchor);
end $m$;
