-- Foto dei punti di applicazione, mostrate nella sezione Video dell'app e divise per zona del corpo.
-- Gestite dall'ufficio su /admin/ (solo Supabase). Le immagini stanno nello spazio pubblico «news».
-- zona: 'cervicale', 'tronco', 'gambe', 'piedi', 'mani'.

create table if not exists public.point_photos (
  id uuid primary key default gen_random_uuid(),
  area text not null check (area in ('cervicale', 'tronco', 'gambe', 'piedi', 'mani')),
  title text not null check (length(title) between 1 and 140),
  body text not null default '' check (length(body) <= 1000),
  title_en text not null default '' check (length(title_en) <= 140),
  body_en text not null default '' check (length(body_en) <= 1000),
  image_url text not null check (image_url ~* '^https://'),
  sort int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by text not null default ''
);
alter table public.point_photos enable row level security;

create policy point_photos_read on public.point_photos for select to anon, authenticated using (active);
create policy point_photos_editor_all on public.point_photos for all to authenticated
  using (public.is_news_editor()) with check (public.is_news_editor());
create trigger point_photos_touch before insert or update on public.point_photos for each row execute function public.news_touch();
create index if not exists point_photos_area_idx on public.point_photos (area, sort, created_at);
