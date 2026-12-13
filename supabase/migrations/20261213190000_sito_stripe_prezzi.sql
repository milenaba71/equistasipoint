-- Collegamento tra i prodotti del sito e i prezzi già creati su Stripe (gestito da /admin/ → Prezzi Stripe).
-- Se un prodotto non è collegato, la funzione sito-checkout crea il prezzo al momento (price_data).
create table if not exists public.sito_stripe_prices (
  prodotto text not null,
  variante text not null,
  price_id text not null check (price_id ~ '^price_[A-Za-z0-9]+$'),
  updated_at timestamptz not null default now(),
  primary key (prodotto, variante)
);
alter table public.sito_stripe_prices enable row level security;
drop policy if exists ssp_read on public.sito_stripe_prices;
create policy ssp_read on public.sito_stripe_prices for select to authenticated using (public.is_news_editor());
drop policy if exists ssp_write on public.sito_stripe_prices;
create policy ssp_write on public.sito_stripe_prices for all to authenticated using (public.is_news_editor()) with check (public.is_news_editor());
