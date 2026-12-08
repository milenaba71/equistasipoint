-- Chiavi Stripe dell'Academy nella Vault di Supabase (cifrate), solo per il service_role (edge functions).
create or replace function public.academy_key_set(p_name text, p_value text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_id uuid; n text := 'academy_' || p_name;
begin
  if p_name not in ('STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET','STRIPE_PRICE_ID','STRIPE_PRICE_ID_NEURO') then raise exception 'nome non ammesso'; end if;
  select id into v_id from vault.secrets where name = n;
  if p_value is null or p_value = '' then
    if v_id is not null then delete from vault.secrets where id = v_id; end if;
  elsif v_id is null then perform vault.create_secret(p_value, n, 'Equistasi Academy');
  else perform vault.update_secret(v_id, p_value, n, 'Equistasi Academy'); end if;
end $$;
create or replace function public.academy_keys_get()
returns table(name text, value text) language sql security definer set search_path = '' as $$
  select substr(s.name, 9), s.decrypted_secret from vault.decrypted_secrets s where s.name like 'academy\_%';
$$;
revoke all on function public.academy_key_set(text,text) from public, anon, authenticated;
revoke all on function public.academy_keys_get() from public, anon, authenticated;
grant execute on function public.academy_key_set(text,text) to service_role;
grant execute on function public.academy_keys_get() to service_role;
