-- Ordini del sito: codice di riferimento (professionista che ha consigliato), codice sconto applicato e prescrizione caricata dal cliente.
-- La prescrizione è un dato sanitario: bucket privato «prescrizioni» senza policy (lo legge e scrive solo la funzione sito-checkout
-- con la chiave di servizio); l'ufficio la apre da /admin/ con un link firmato che scade dopo pochi minuti.
alter table public.orders
  add column if not exists ref_code text,
  add column if not exists discount_code text,
  add column if not exists prescription_path text,
  add column if not exists prescription_name text,
  add column if not exists prescription_consent_at timestamptz;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('prescrizioni', 'prescrizioni', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png', 'image/heic', 'image/heif', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- l'ufficio (editor di /admin/) può solo leggere, con link firmato
create policy prescrizioni_select on storage.objects for select to authenticated using (bucket_id = 'prescrizioni' and public.is_news_editor());
