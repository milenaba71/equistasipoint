-- Ordini del sito (pagamento Stripe Checkout tramite la funzione sito-checkout).
-- La funzione scrive con il service_role; l'ufficio (editor delle news) legge e aggiorna da /admin/ → Ordini.
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status text not null default 'aperto' check (status in ('aperto','in_attesa','pagato','fallito','abbandonato','annullato')),
  tipo text not null default 'acquisto' check (tipo in ('acquisto','noleggio','noleggio+acquisto')),
  items jsonb not null default '[]'::jsonb,          -- [{id, v, qty, nome, variante, prezzo (centesimi)}]
  amount_total integer,                              -- centesimi, come Stripe
  currency text,
  email text, name text, phone text,
  billing jsonb, shipping jsonb, tax_ids jsonb, codice_fiscale text,
  stripe_session text unique,
  stripe_customer text, stripe_subscription text, stripe_payment_intent text,
  rent_status text check (rent_status in ('attivo','chiuso')),
  paid_at timestamptz,
  shipped_at timestamptz,                            -- segnato dall'ufficio
  office_notes text,
  updated_by text
);
create index if not exists orders_created_idx on public.orders (created_at desc);
create index if not exists orders_sub_idx on public.orders (stripe_subscription);

alter table public.orders enable row level security;
drop policy if exists orders_editor_read on public.orders;
create policy orders_editor_read on public.orders for select to authenticated using (public.is_news_editor());
drop policy if exists orders_editor_update on public.orders;
create policy orders_editor_update on public.orders for update to authenticated using (public.is_news_editor()) with check (public.is_news_editor());

drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders for each row execute function public.news_touch();

revoke all on public.orders from anon;
grant select, update (shipped_at, office_notes, status, rent_status) on public.orders to authenticated;
grant all on public.orders to service_role;

-- Segreto del webhook Stripe del sito salvabile nella Vault (come le chiavi dell'Academy)
create or replace function public.academy_key_set(p_name text, p_value text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_id uuid; n text := 'academy_' || p_name;
begin
  if p_name not in ('STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET','STRIPE_PRICE_ID','STRIPE_PRICE_ID_NEURO','STRIPE_WEBHOOK_SECRET_SITO','RESEND_API_KEY') then raise exception 'nome non ammesso'; end if;
  select id into v_id from vault.secrets where name = n;
  if p_value is null or p_value = '' then
    if v_id is not null then delete from vault.secrets where id = v_id; end if;
  elsif v_id is null then perform vault.create_secret(p_value, n, 'Equistasi Academy');
  else perform vault.update_secret(v_id, p_value, n, 'Equistasi Academy'); end if;
end $$;
revoke all on function public.academy_key_set(text,text) from public, anon, authenticated;
grant execute on function public.academy_key_set(text,text) to service_role;
