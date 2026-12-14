-- Utenti dell'ufficio creati dall'admin (/admin/ → Utenti → Utenti ufficio, funzione «newsletter», azioni ufficio_*).
alter table public.news_editors add column if not exists note text, add column if not exists created_by text,
  add column if not exists user_id uuid, add column if not exists creato_qui boolean not null default false;
