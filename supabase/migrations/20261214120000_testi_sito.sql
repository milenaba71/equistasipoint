-- Testi e immagini delle pagine del sito modificati dall'ufficio (/admin/ → Gestione del sito → Testi e immagini).
-- key = pagina:impronta del testo originale:n (calcolata da sito/js/testi.js). Il sito legge, solo l'ufficio scrive.
-- Le immagini nuove vanno nel bucket «sito», cartella pagine/ (policy sito_img_* già esistenti).
create table if not exists public.site_content (
  key text primary key check (length(key) <= 120),
  page text not null,
  kind text not null check (kind in ('text', 'img')),
  value text not null check (length(value) <= 20000),
  alt text,
  originale text,
  updated_at timestamptz not null default now(),
  updated_by text default (auth.jwt() ->> 'email')
);
create index if not exists site_content_page on public.site_content (page);
alter table public.site_content enable row level security;
drop policy if exists site_content_read on public.site_content;
create policy site_content_read on public.site_content for select using (true);
drop policy if exists site_content_write on public.site_content;
create policy site_content_write on public.site_content for all to authenticated using (public.is_news_editor()) with check (public.is_news_editor());
grant select on public.site_content to anon, authenticated;
grant insert, update, delete on public.site_content to authenticated;
