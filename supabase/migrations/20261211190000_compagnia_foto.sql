-- «ELYOU»: foto dell'utente come ritratto della compagnia.
-- La foto sta nello spazio privato «compagnia-foto», in <id utente>/avatar.jpg: ognuno vede, carica e cancella solo la propria.
-- Il profilo la indica con look = 'foto-<f|m>-<versione>'. La funzione Edge «compagnia» (azione «photo») la controlla con l'IA
-- (una sola persona adulta, niente nudo) e ne scrive una breve descrizione per il personaggio; se non va, la cancella.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('compagnia-foto', 'compagnia-foto', false, 2097152, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists compagnia_foto_select on storage.objects;
create policy compagnia_foto_select on storage.objects for select to authenticated
  using (bucket_id = 'compagnia-foto' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists compagnia_foto_insert on storage.objects;
create policy compagnia_foto_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'compagnia-foto' and (storage.foldername(name))[1] = (select auth.uid())::text and name = (select auth.uid())::text || '/avatar.jpg');
drop policy if exists compagnia_foto_update on storage.objects;
create policy compagnia_foto_update on storage.objects for update to authenticated
  using (bucket_id = 'compagnia-foto' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'compagnia-foto' and name = (select auth.uid())::text || '/avatar.jpg');
drop policy if exists compagnia_foto_delete on storage.objects;
create policy compagnia_foto_delete on storage.objects for delete to authenticated
  using (bucket_id = 'compagnia-foto' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Descrizione della foto per il personaggio: la scrive solo la funzione Edge (service_role), nessun accesso dall'app
create table if not exists public.compagnia_photos (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  description text not null default '' check (char_length(description) <= 400),
  checked     boolean not null default false,  -- controllata dall'IA
  updated_at  timestamptz not null default now()
);
alter table public.compagnia_photos enable row level security;
