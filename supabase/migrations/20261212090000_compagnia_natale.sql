-- «ELYOU»: Babbo Natale (look "natale") ha una voce sua, facoltativa: compagnia_VOICE_N nel Vault.
create or replace function public.compagnia_key_set(p_name text, p_value text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_id uuid; n text := 'compagnia_' || p_name;
begin
  if p_name not in ('ELEVENLABS_API_KEY', 'VOICE_F', 'VOICE_M', 'VOICE_N') then raise exception 'nome non ammesso'; end if;
  select id into v_id from vault.secrets where name = n;
  if p_value is null or p_value = '' then
    if v_id is not null then delete from vault.secrets where id = v_id; end if;
  elsif v_id is null then perform vault.create_secret(p_value, n, 'ELYOU');
  else perform vault.update_secret(v_id, p_value, n, 'ELYOU'); end if;
end $$;
revoke all on function public.compagnia_key_set(text, text) from public, anon, authenticated;
grant execute on function public.compagnia_key_set(text, text) to service_role;
