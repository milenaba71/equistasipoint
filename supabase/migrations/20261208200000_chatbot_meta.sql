-- Chatbot Meta (Messenger, Instagram, WhatsApp): memoria delle conversazioni.
-- Le tabelle le usa solo la funzione Edge meta-chatbot con la chiave di servizio:
-- RLS attivo e nessuna policy, quindi dall'app (chiave pubblica) non si leggono.

create table if not exists public.chatbot_messages (
  id bigint generated always as identity primary key,
  channel text not null check (channel in ('messenger', 'instagram', 'whatsapp')),
  user_id text not null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  mid text unique,            -- id del messaggio di Meta: evita doppie risposte quando Meta reinvia
  created_at timestamptz not null default now()
);
create index if not exists chatbot_messages_thread on public.chatbot_messages (channel, user_id, created_at desc);

-- Una riga per conversazione.
-- paused_until: il bot tace (ha risposto una persona dalla Pagina o è stato chiesto un operatore).
-- record_id / agente: contatto in Airtable (Rubrica) e consulente scelti dallo scenario Make «Chatbot Meta – Orari liberi».
create table if not exists public.chatbot_threads (
  channel text not null,
  user_id text not null,
  paused_until timestamptz,
  record_id text,
  agente text,
  booked_at timestamptz,      -- inizio dell'appuntamento fissato in chat
  updated_at timestamptz not null default now(),
  primary key (channel, user_id)
);

alter table public.chatbot_messages enable row level security;
alter table public.chatbot_threads enable row level security;

-- Chiavi del chatbot nella Vault (cifrate), lette solo dalla funzione Edge con il service_role.
-- Si usano quando la stessa chiave non è tra i Secrets delle Edge Functions.
create or replace function public.chatbot_keys_get()
returns table(name text, value text) language sql security definer set search_path = '' as $$
  select substr(s.name, 9), s.decrypted_secret from vault.decrypted_secrets s where s.name like 'chatbot\_%';
$$;
revoke all on function public.chatbot_keys_get() from public, anon, authenticated;
grant execute on function public.chatbot_keys_get() to service_role;
