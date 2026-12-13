-- Ordini del sito: dati per la fattura (azienda, SDI/PEC) e carrelli abbandonati con promemoria via email.
alter table public.orders
  add column if not exists company text,              -- ragione sociale (se il cliente compra come azienda)
  add column if not exists sdi_pec text,              -- codice destinatario SDI o PEC per la fattura elettronica
  add column if not exists recovery_url text,         -- link Stripe per riprendere il pagamento (valido 30 giorni)
  add column if not exists promo_consent boolean,     -- il cliente ha accettato di ricevere email (Stripe consent_collection)
  add column if not exists recovery_sent_at timestamptz,
  add column if not exists recovery_error text;
create index if not exists orders_status_idx on public.orders (status, created_at desc);
