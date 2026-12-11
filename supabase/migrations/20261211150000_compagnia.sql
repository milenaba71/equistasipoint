-- «Anima»: app di compagnia (/compagnia/). Account con email e password (Supabase Auth, come l'Academy).
-- Gratis: 10 minuti di conversazione al giorno (ora italiana). Premium: abbonamento mensile Stripe, senza limiti.
-- Le scritture su abbonamenti, minuti e messaggi le fa solo la funzione Edge «compagnia» (service_role).
-- Premium dato a mano (omaggio, prova):
--   insert into public.compagnia_subscriptions (user_id, status, current_period_end)
--   select id, 'omaggio', now() + interval '30 days' from auth.users where email = 'nome@esempio.it'
--   on conflict (user_id) do update set status = excluded.status, current_period_end = excluded.current_period_end;

-- Profilo: chi è il compagno (uomo o donna, nome) e cosa sa dell'utente
create table if not exists public.compagnia_profiles (
  user_id          uuid primary key references auth.users (id) on delete cascade,
  companion_gender text not null default 'f' check (companion_gender in ('f', 'm')),
  companion_name   text not null default 'Sofia' check (char_length(companion_name) between 1 and 30),
  look             text not null default '' check (char_length(look) <= 60),  -- aspetto: es. f-castani-lunghi-azzurri (compagnia/avatar.js)
  user_name        text not null default '' check (char_length(user_name) <= 40),
  interests        text not null default '' check (char_length(interests) <= 400),
  adult            boolean not null default false,   -- ha dichiarato di avere almeno 18 anni
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Abbonamento Premium (una riga per utente)
create table if not exists public.compagnia_subscriptions (
  user_id             uuid primary key references auth.users (id) on delete cascade,
  status              text not null default 'none',  -- active | trialing | past_due | canceled | omaggio | …
  current_period_end  timestamptz,                    -- null = senza scadenza (solo omaggi)
  cancel_at_period_end boolean not null default false,
  stripe_customer     text,
  stripe_subscription text unique,
  updated_at          timestamptz not null default now()
);

-- Sessioni di pagamento aperte: confermano l'abbonamento anche senza webhook
create table if not exists public.compagnia_checkouts (
  session_id text primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  status     text not null default 'aperta'
);
create index if not exists compagnia_checkouts_user on public.compagnia_checkouts (user_id, created_at desc);

-- Secondi di conversazione per giorno (ora italiana)
create table if not exists public.compagnia_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null,
  seconds int  not null default 0,
  last_at timestamptz,
  primary key (user_id, day)
);

-- Conversazione (la memoria del compagno)
create table if not exists public.compagnia_messages (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  role       text not null check (role in ('user', 'assistant')),
  content    text not null,
  created_at timestamptz not null default now()
);
create index if not exists compagnia_messages_user on public.compagnia_messages (user_id, id desc);

alter table public.compagnia_profiles      enable row level security;
alter table public.compagnia_subscriptions enable row level security;
alter table public.compagnia_checkouts     enable row level security;
alter table public.compagnia_usage         enable row level security;
alter table public.compagnia_messages      enable row level security;

-- Ogni utente legge e modifica solo il proprio profilo
drop policy if exists compagnia_profiles_own on public.compagnia_profiles;
create policy compagnia_profiles_own on public.compagnia_profiles
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Abbonamento e minuti: solo lettura della propria riga
drop policy if exists compagnia_subscriptions_own on public.compagnia_subscriptions;
create policy compagnia_subscriptions_own on public.compagnia_subscriptions
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists compagnia_usage_own on public.compagnia_usage;
create policy compagnia_usage_own on public.compagnia_usage
  for select to authenticated using (user_id = (select auth.uid()));

-- Messaggi: si leggono e si cancellano i propri (le scritture le fa la funzione Edge)
drop policy if exists compagnia_messages_read on public.compagnia_messages;
create policy compagnia_messages_read on public.compagnia_messages
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists compagnia_messages_delete on public.compagnia_messages;
create policy compagnia_messages_delete on public.compagnia_messages
  for delete to authenticated using (user_id = (select auth.uid()));

-- Conteggio del tempo, atomico. Si aggiunge il tempo passato dall'ultima attività, al massimo 2 minuti
-- (chi legge o scrive con calma); dopo una pausa di oltre 5 minuti: 30 secondi per un messaggio, nulla per il battito.
-- p_chat = true: messaggio inviato; false: battito dell'app aperta e in uso.
create or replace function public.compagnia_add_usage(p_user uuid, p_chat boolean)
returns int language plpgsql security definer set search_path = '' as $$
declare
  d date := (now() at time zone 'Europe/Rome')::date;
  r public.compagnia_usage;
  gap numeric;
  add int;
begin
  insert into public.compagnia_usage (user_id, day) values (p_user, d) on conflict do nothing;
  select * into r from public.compagnia_usage where user_id = p_user and day = d for update;
  gap := case when r.last_at is null then null else extract(epoch from now() - r.last_at) end;
  if gap is not null and gap <= 300 then add := least(gap, 120)::int;
  elsif p_chat then add := 30;
  else add := 0;
  end if;
  update public.compagnia_usage set seconds = seconds + add, last_at = now()
   where user_id = p_user and day = d returning seconds into add;
  return add;
end $$;

create or replace function public.compagnia_used_today(p_user uuid)
returns int language sql stable security definer set search_path = '' as $$
  select coalesce((select seconds from public.compagnia_usage
                    where user_id = p_user and day = (now() at time zone 'Europe/Rome')::date), 0);
$$;

revoke all on function public.compagnia_add_usage(uuid, boolean) from public, anon, authenticated;
revoke all on function public.compagnia_used_today(uuid) from public, anon, authenticated;
grant execute on function public.compagnia_add_usage(uuid, boolean) to service_role;
grant execute on function public.compagnia_used_today(uuid) to service_role;
