-- Equistasi Academy (/academy/): accesso con email e password (Supabase Auth) e solo dopo il pagamento (Stripe).
-- Le lezioni (course.js) e i PDF NON sono più nel repository pubblico: stanno nel bucket privato «academy»
-- e si scaricano solo con un utente che ha una riga in academy_access.
-- Pagamento: funzione Edge «academy-pay» (supabase/functions/academy-pay).
-- Accesso dato a mano (omaggio, bonifico): meglio dalla pagina admin/academy.html; in SQL:
--   insert into public.academy_access (user_id, email, source)
--   select id, email, 'manuale' from auth.users where email = 'nome@esempio.it'
--   on conflict (user_id) do nothing;

create table if not exists public.academy_access (
  user_id        uuid primary key references auth.users (id) on delete cascade,
  email          text not null default '',
  granted_at     timestamptz not null default now(),
  source         text not null default 'stripe',  -- stripe | manuale
  stripe_session text,
  amount         int,                               -- centesimi
  currency       text
);

-- Sessioni di pagamento aperte: servono a confermare il pagamento anche senza webhook
create table if not exists public.academy_checkouts (
  session_id text primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  status     text not null default 'aperta'          -- aperta | pagata
);
create index if not exists academy_checkouts_user on public.academy_checkouts (user_id, created_at desc);

alter table public.academy_access enable row level security;
alter table public.academy_checkouts enable row level security;

-- Ogni utente vede solo la propria riga di accesso (le scritture le fa solo la funzione Edge)
drop policy if exists academy_access_own on public.academy_access;
create policy academy_access_own on public.academy_access
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.academy_has_access()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.academy_access where user_id = auth.uid());
$$;
revoke all on function public.academy_has_access() from public;
grant execute on function public.academy_has_access() to authenticated;

-- Bucket privato con lezioni e PDF
insert into storage.buckets (id, name, public) values ('academy', 'academy', false)
on conflict (id) do update set public = false;

drop policy if exists academy_files_paid on storage.objects;
create policy academy_files_paid on storage.objects
  for select to authenticated
  using (bucket_id = 'academy' and public.academy_has_access());
