-- Super admin: solo loro creano, cambiano password e tolgono gli utenti dell'ufficio (funzione «newsletter», azioni ufficio_*).
alter table public.news_editors add column if not exists super boolean not null default false;
update public.news_editors set super = true where lower(email) = 'milena.baroni@equistasi.com';
