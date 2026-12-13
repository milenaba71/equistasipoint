-- Accesso dell'agenzia: solo Marketing (newsletter e contatti), nient'altro dell'admin.
-- Gli account si creano da /admin/ → Marketing → Accesso agenzia (funzione «newsletter», azioni agenzia_*).
create table if not exists public.marketing_editors (
  email text primary key check (email = lower(email)),
  note text not null default '',
  created_at timestamptz not null default now(),
  created_by text
);
alter table public.marketing_editors enable row level security;
drop policy if exists marketing_editors_admin on public.marketing_editors;
create policy marketing_editors_admin on public.marketing_editors for select using (public.is_news_editor());

-- vero per l'ufficio (news_editors) e per l'agenzia (marketing_editors)
create or replace function public.is_marketing_editor() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_news_editor() or exists (
    select 1 from public.marketing_editors m where m.email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
grant execute on function public.is_marketing_editor() to authenticated, anon;

drop policy if exists newsletter_contacts_editor on public.newsletter_contacts;
create policy newsletter_contacts_editor on public.newsletter_contacts for all using (public.is_marketing_editor()) with check (public.is_marketing_editor());
drop policy if exists newsletter_campaigns_editor on public.newsletter_campaigns;
create policy newsletter_campaigns_editor on public.newsletter_campaigns for all using (public.is_marketing_editor()) with check (public.is_marketing_editor());
drop policy if exists newsletter_recipients_editor on public.newsletter_recipients;
create policy newsletter_recipients_editor on public.newsletter_recipients for select using (public.is_marketing_editor());

-- immagini delle newsletter: l'agenzia carica solo nella cartella newsletter/ del bucket pubblico «sito»
drop policy if exists sito_newsletter_insert on storage.objects;
create policy sito_newsletter_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'sito' and (storage.foldername(name))[1] = 'newsletter' and public.is_marketing_editor());

-- account creato dall'admin (si può disattivare alla revoca) o già esistente (si toglie solo l'accesso)
alter table public.marketing_editors add column if not exists user_id uuid, add column if not exists creato_qui boolean not null default false;
