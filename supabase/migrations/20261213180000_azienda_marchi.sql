-- Pagina «L'azienda»: nuovo tipo di sezione «marchi» (loghi dei marchi su fondo blu notte)
alter table public.azienda_sections drop constraint if exists azienda_sections_kind_check;
alter table public.azienda_sections add constraint azienda_sections_kind_check
  check (kind in ('intro','testo','galleria','numeri','marchi'));
