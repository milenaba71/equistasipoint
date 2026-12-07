-- Codici demo privati del Noleggio Prof.
-- Un dispositivo con devices.demo = true si comporta come un codice di prova (nessun limite di telefoni,
-- uso contato in demo_uses) e apre i PDF dei protocolli senza abbinamento al telefono (funzione academy-doc).
-- I codici NON sono in questo repository (che è pubblico): si creano direttamente nel database, ad esempio
--   insert into public.devices (serial, tipo, pro, demo, updated_at) values ('<CODICE>', 'noleggio prof', true, true, now());
-- e si disattivano con: update public.devices set demo = false, pro = false where serial = '<CODICE>';
alter table public.devices add column if not exists demo boolean not null default false;

do $m$
declare def text := pg_get_functiondef('public.pair_device(text,text,boolean)'::regprocedure);
begin
  if position('d.demo' in def) > 0 then return; end if;
  if position('if s in (''DEMO2026'', ''DEMOPRO2026'') then' in def) = 0 then
    raise exception 'pair_device: ramo dei codici di prova non trovato';
  end if;
  def := replace(def, 'if s in (''DEMO2026'', ''DEMOPRO2026'') then',
    'if s in (''DEMO2026'', ''DEMOPRO2026'') or coalesce(d.demo, false) then');
  execute def;
end $m$;
