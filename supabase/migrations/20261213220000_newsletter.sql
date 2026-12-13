-- Newsletter: contatti con consenso al marketing, campagne e destinatari di ogni invio.
-- Scrive/legge l'ufficio (editor di /admin/); il sito (iscrizione, disiscrizione) passa dalla funzione «newsletter» con la chiave di servizio.
create table if not exists public.newsletter_contacts (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  name text,
  status text not null default 'iscritto' check (status in ('iscritto', 'disiscritto', 'errore')),
  source text not null default 'import',          -- sito, ordine, import, manuale
  consent_text text,                              -- testo del consenso accettato, o origine dichiarata all'import
  consent_at timestamptz,
  ip text,
  tags text[] not null default '{}',
  token uuid not null unique default gen_random_uuid(),  -- per il link «disiscriviti»
  created_at timestamptz not null default now(),
  unsubscribed_at timestamptz,
  last_error text
);
create index if not exists newsletter_contacts_status_idx on public.newsletter_contacts (status);

create table if not exists public.newsletter_campaigns (
  id uuid primary key default gen_random_uuid(),
  subject text not null default '',
  preheader text not null default '',
  content jsonb not null default '{}'::jsonb,     -- titolo, testo, immagine, pulsante (modulo dell'admin)
  html text not null default '',                  -- email pronta; {{DISISCRIVITI}} viene sostituito per ogni destinatario
  tag text,                                       -- se valorizzato, solo i contatti con questa etichetta
  status text not null default 'bozza' check (status in ('bozza', 'in_invio', 'inviata')),
  recipients int not null default 0,
  sent int not null default 0,
  failed int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  started_at timestamptz,
  sent_at timestamptz
);

create table if not exists public.newsletter_recipients (
  campaign_id uuid not null references public.newsletter_campaigns (id) on delete cascade,
  contact_id uuid not null references public.newsletter_contacts (id) on delete cascade,
  email text not null,
  status text not null default 'da_inviare' check (status in ('da_inviare', 'inviata', 'errore')),
  sent_at timestamptz,
  error text,
  primary key (campaign_id, contact_id)
);
create index if not exists newsletter_recipients_todo_idx on public.newsletter_recipients (campaign_id) where status = 'da_inviare';

alter table public.newsletter_contacts enable row level security;
alter table public.newsletter_campaigns enable row level security;
alter table public.newsletter_recipients enable row level security;
create policy newsletter_contacts_editor on public.newsletter_contacts for all to authenticated using (public.is_news_editor()) with check (public.is_news_editor());
create policy newsletter_campaigns_editor on public.newsletter_campaigns for all to authenticated using (public.is_news_editor()) with check (public.is_news_editor());
create policy newsletter_recipients_editor on public.newsletter_recipients for select to authenticated using (public.is_news_editor());

-- casella «iscrivimi alla newsletter» nel carrello: il contatto si crea quando l'ordine è pagato (email presa da Stripe)
alter table public.orders add column if not exists newsletter boolean;

-- invio a blocchi: evita che due finestre dell admin mandino la stessa campagna insieme
alter table public.newsletter_campaigns add column if not exists lock_until timestamptz;
