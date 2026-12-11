-- «ELYOU»: voce naturale (ElevenLabs) e chiavi del servizio nel Vault.
-- Le chiavi stanno nel Vault con il prefisso «compagnia_» e le legge/scrive solo la funzione Edge «compagnia» (service_role):
--   compagnia_ELEVENLABS_API_KEY   chiave di ElevenLabs (si salva dalla pagina /compagnia/chiave.html con un codice monouso)
--   compagnia_VOICE_F, compagnia_VOICE_M   (facoltativi) voice_id della voce femminile e maschile
-- Codice monouso per la pagina della chiave (se ne salva solo l'impronta SHA-256):
--   insert into public.compagnia_setup_codes (hash) values (encode(extensions.digest('<codice>', 'sha256'), 'hex'));

create or replace function public.compagnia_keys_get()
returns table (name text, value text) language sql security definer set search_path = '' as $$
  select substr(s.name, 11), s.decrypted_secret from vault.decrypted_secrets s where s.name like 'compagnia\_%';
$$;

create or replace function public.compagnia_key_set(p_name text, p_value text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_id uuid; n text := 'compagnia_' || p_name;
begin
  if p_name not in ('ELEVENLABS_API_KEY', 'VOICE_F', 'VOICE_M') then raise exception 'nome non ammesso'; end if;
  select id into v_id from vault.secrets where name = n;
  if p_value is null or p_value = '' then
    if v_id is not null then delete from vault.secrets where id = v_id; end if;
  elsif v_id is null then perform vault.create_secret(p_value, n, 'ELYOU');
  else perform vault.update_secret(v_id, p_value, n, 'ELYOU'); end if;
end $$;

revoke all on function public.compagnia_keys_get() from public, anon, authenticated;
revoke all on function public.compagnia_key_set(text, text) from public, anon, authenticated;
grant execute on function public.compagnia_keys_get() to service_role;
grant execute on function public.compagnia_key_set(text, text) to service_role;

-- Codici monouso per salvare una chiave senza entrare nel pannello di Supabase
create table if not exists public.compagnia_setup_codes (
  hash       text primary key,
  expires_at timestamptz not null default now() + interval '2 days',
  used_at    timestamptz
);
alter table public.compagnia_setup_codes enable row level security;
