-- ============================================================================
-- Opiniones sobre la página (no sobre un perfume): estrellas, qué le gustó y un
-- comentario. Cualquiera puede dejar una, con o sin cuenta. Solo el panel las ve.
-- Protección: sin links, 1 por navegador cada 12 horas (la nueva reemplaza a la
-- anterior), máximo 60 en total por hora.
-- ============================================================================

create table if not exists public.site_feedback (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  user_id uuid references auth.users (id) on delete set null,
  visitor text check (visitor is null or char_length(visitor) between 8 and 64),
  rating smallint not null check (rating between 1 and 5),
  tags text[] not null default '{}',
  comment text not null default '' check (char_length(comment) <= 1000),
  author_name text not null default '' check (char_length(author_name) <= 40),
  page text not null default '' check (char_length(page) <= 200)
);

create index if not exists site_feedback_created_idx on public.site_feedback (created_at desc);
create index if not exists site_feedback_visitor_idx on public.site_feedback (visitor, created_at desc);

alter table public.site_feedback enable row level security;

drop policy if exists "admin ve opiniones de la pagina" on public.site_feedback;
create policy "admin ve opiniones de la pagina" on public.site_feedback for select to authenticated
  using ((select public.is_admin()));
drop policy if exists "admin borra opiniones de la pagina" on public.site_feedback;
create policy "admin borra opiniones de la pagina" on public.site_feedback for delete to authenticated
  using ((select public.is_admin()));

revoke all on public.site_feedback from anon;
grant select, delete on public.site_feedback to authenticated;

create or replace function public.submit_site_feedback(
  p_rating int, p_tags text[], p_comment text, p_name text, p_visitor text, p_page text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_comment text := trim(coalesce(p_comment, ''));
  v_name text := left(trim(coalesce(p_name, '')), 40);
  v_tags text[];
  v_id uuid;
begin
  if p_rating is null or p_rating < 1 or p_rating > 5 then raise exception 'calificacion no valida'; end if;
  if char_length(v_comment) > 1000 then raise exception 'comentario largo'; end if;
  if v_comment ~* '(https?://|www\.|\.(com|net|org|mx|io|ly|me|xyz|shop)(/|\s|$))' then raise exception 'sin links'; end if;
  if v_name ~* '(https?://|www\.|\.com)' then raise exception 'sin links'; end if;
  if v_uid is null and (p_visitor is null or char_length(p_visitor) not between 8 and 64) then raise exception 'sin visitante'; end if;

  -- Solo etiquetas cortas, sin repetir, máximo 6
  select coalesce(array_agg(distinct left(trim(t), 40)), '{}') into v_tags
    from unnest(coalesce(p_tags, '{}')) as t
   where trim(t) <> '';
  v_tags := v_tags[1:6];

  if (select count(*) from site_feedback f where f.created_at > now() - interval '1 hour') >= 60 then
    raise exception 'limite diario';
  end if;

  -- La misma persona en las últimas 12 horas: se actualiza su opinión en lugar de duplicarla
  select f.id into v_id
    from site_feedback f
   where f.created_at > now() - interval '12 hours'
     and ((v_uid is not null and f.user_id = v_uid) or (p_visitor is not null and f.visitor = p_visitor))
   order by f.created_at desc
   limit 1;

  if v_id is not null then
    update site_feedback
       set rating = p_rating, tags = v_tags, comment = v_comment, author_name = v_name,
           page = left(coalesce(p_page, ''), 200), updated_at = now()
     where id = v_id;
  else
    insert into site_feedback (user_id, visitor, rating, tags, comment, author_name, page)
    values (v_uid, left(p_visitor, 64), p_rating, v_tags, v_comment, v_name, left(coalesce(p_page, ''), 200))
    returning id into v_id;
  end if;
  return v_id;
end $$;
revoke execute on function public.submit_site_feedback(int, text[], text, text, text, text) from public;
grant execute on function public.submit_site_feedback(int, text[], text, text, text, text) to anon, authenticated;
