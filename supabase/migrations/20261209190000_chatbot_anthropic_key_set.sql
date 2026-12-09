-- Salva la chiave Claude del chatbot nella Vault (chatbot_ANTHROPIC_API_KEY) senza passare dalla dashboard.
-- La usa solo la funzione meta-chatbot (service role), chiamata dalla pagina sicura in Make.
-- Una volta sola: se la chiave c'è già non la sovrascrive (per cambiarla si cancella prima il secret dalla Vault).
create or replace function public.chatbot_anthropic_key_set(p_value text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_value is null or p_value !~ '^sk-ant-[A-Za-z0-9_-]{20,}$' then
    return 'non_valida';
  end if;
  if exists (select 1 from vault.secrets where name = 'chatbot_ANTHROPIC_API_KEY') then
    return 'gia_presente';
  end if;
  perform vault.create_secret(p_value, 'chatbot_ANTHROPIC_API_KEY', 'Chiave Claude del chatbot Meta');
  return 'ok';
end;
$$;

revoke execute on function public.chatbot_anthropic_key_set(text) from public, anon, authenticated;
grant execute on function public.chatbot_anthropic_key_set(text) to service_role;
