-- I dispositivi di tipologia «vecchio» (es. VECCHIO SIL, SILICON VECCHI) non possono usare l'app:
-- come Slim ed Equix, l'abbinamento risponde access = false (l'app mostra «dispositivo di tipo vecchio»).
do $mig$
declare
  def text;
  old_line constant text := $o$if upper(trim(d.tipo)) in ('EQUIX', 'SLIM', 'SLIM MEDINAT') then$o$;
  new_line constant text := $n$if upper(trim(d.tipo)) in ('EQUIX', 'SLIM', 'SLIM MEDINAT') or upper(d.tipo) like '%VECCHI%' then$n$;
begin
  select pg_get_functiondef('public.pair_device(text,text,boolean)'::regprocedure) into def;
  if position(new_line in def) > 0 then return; end if;
  if position(old_line in def) = 0 then raise exception 'pair_device: riga dei tipi senza accesso non trovata'; end if;
  execute replace(def, old_line, new_line);
end
$mig$;
