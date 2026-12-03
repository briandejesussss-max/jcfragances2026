-- Reseñas: el comentario puede tener hasta 2000 caracteres (antes 600).
-- Se toma la definición actual de cada función y solo se cambia el número.
do $$
declare
  f regprocedure;
  src text;
begin
  foreach f in array array['public.submit_review(text,integer,text,text,text,text,text)'::regprocedure, 'public.upsert_review(text,integer,text,text,text)'::regprocedure] loop
    src := pg_get_functiondef(f);
    if position('> 600' in src) = 0 then raise exception 'no se encontró el límite en %', f; end if;
    execute replace(src, '> 600', '> 2000');
  end loop;
end $$;

alter table public.reviews drop constraint if exists reviews_comment_check;
alter table public.reviews add constraint reviews_comment_check check (char_length(comment) <= 2000);
