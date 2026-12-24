-- Equistasi Studio: l'agente usa tutti gli strumenti creativi di Higgsfield, non solo l'animazione delle foto.
-- Ogni richiesta che può spendere resta qui in attesa della conferma della persona, con strumento e parametri ESATTI.
alter table public.studio_hf_jobs alter column quote_ref drop not null;
alter table public.studio_hf_jobs add column if not exists tool text;
alter table public.studio_hf_jobs add column if not exists args jsonb;
alter table public.studio_hf_jobs add column if not exists job_ids uuid[] not null default '{}';
alter table public.studio_hf_jobs add column if not exists balance_before numeric;   -- solo se il costo non è noto prima
