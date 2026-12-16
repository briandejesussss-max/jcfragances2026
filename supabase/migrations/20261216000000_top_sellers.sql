-- Perfumes más pedidos (para la sección "Los que más se piden" de la portada).
-- Solo devuelve ids y cantidad de piezas; nada de clientes ni montos.
create or replace function public.top_sellers(p_limit int default 10)
returns table (fragrance_id text, pieces bigint)
language sql
security definer
set search_path = public
stable
as $$
  select item->>'fragId' as fragrance_id, sum(greatest(coalesce((item->>'qty')::int, 1), 1))::bigint as pieces
  from orders o, jsonb_array_elements(coalesce(o.items, '[]'::jsonb)) item
  where o.status <> 'cancelado' and item ? 'fragId'
  group by 1
  order by 2 desc
  limit least(greatest(coalesce(p_limit, 10), 1), 30);
$$;

revoke all on function public.top_sellers(int) from public;
grant execute on function public.top_sellers(int) to anon, authenticated;
