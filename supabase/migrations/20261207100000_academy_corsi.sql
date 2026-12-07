-- Academy con più corsi, ognuno con il suo accesso: «easy» (Easy Start) e «neuro» (Neuroriabilitazione · Protocollo MRS).
-- Una riga di academy_access per utente e per corso. I file del corso neuro stanno in academy/neuro/…,
-- tutti gli altri file del bucket sono del corso Easy Start.
alter table public.academy_access add column if not exists course text not null default 'easy';
alter table public.academy_access drop constraint if exists academy_access_course_check;
alter table public.academy_access add constraint academy_access_course_check check (course in ('easy', 'neuro'));
alter table public.academy_access drop constraint if exists academy_access_pkey;
alter table public.academy_access add primary key (user_id, course);

alter table public.academy_checkouts add column if not exists course text not null default 'easy';

-- Accesso valido a un corso: riga non scaduta per quel corso oppure account dell'ufficio
create or replace function public.academy_course_access(p_course text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.academy_access a
                  where a.user_id = auth.uid() and a.course = p_course
                    and (a.expires_at is null or a.expires_at > now()))
      or exists (select 1 from public.news_editors e
                  where lower(e.email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
revoke all on function public.academy_course_access(text) from public;
grant execute on function public.academy_course_access(text) to authenticated;

-- Compatibilità: senza corso indicato vale Easy Start
create or replace function public.academy_has_access()
returns boolean
language sql
stable
security definer
set search_path = public
as $$ select public.academy_course_access('easy'); $$;
revoke all on function public.academy_has_access() from public;
grant execute on function public.academy_has_access() to authenticated;

drop policy if exists academy_files_paid on storage.objects;
create policy academy_files_paid on storage.objects
  for select to authenticated
  using (bucket_id = 'academy'
         and public.academy_course_access(case when name like 'neuro/%' then 'neuro' else 'easy' end));
