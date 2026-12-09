-- Salva una chiave del chatbot nella Vault (chatbot_<nome>) dalla pagina sicura, senza passare dalla dashboard.
-- Solo i nomi ammessi; una volta sola per nome (per cambiarla si cancella prima il secret dalla Vault).
-- Sostituisce chatbot_anthropic_key_set.
drop function if exists public.chatbot_anthropic_key_set(text);

create or replace function public.chatbot_key_set(p_name text, p_value text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_name not in ('ANTHROPIC_API_KEY', 'MANYCHAT_TOKEN') or p_value is null or length(p_value) < 20 then
    return 'non_valida';
  end if;
  if exists (select 1 from vault.secrets where name = 'chatbot_' || p_name) then
    return 'gia_presente';
  end if;
  perform vault.create_secret(p_value, 'chatbot_' || p_name, 'Chiave del chatbot Meta');
  return 'ok';
end;
$$;

revoke execute on function public.chatbot_key_set(text, text) from public, anon, authenticated;
grant execute on function public.chatbot_key_set(text, text) to service_role;
