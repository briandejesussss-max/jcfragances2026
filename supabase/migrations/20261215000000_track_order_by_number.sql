-- Seguimiento rápido solo con el número de pedido (para quien compró sin cuenta).
-- Devuelve solo el estado, la paquetería y las fechas: sin productos, montos,
-- datos del cliente ni notas. Con número + correo sigue la consulta completa (track_order).
-- Acepta "JS-1020", "js1020" o solo "1020".
create or replace function public.track_order_status(p_number text)
returns table(number text, status text, carrier text, tracking text, tracking_url text, created_at timestamptz, events jsonb)
language sql
security definer
set search_path to 'public'
as $$
  with q as (
    select case
      when trim(coalesce(p_number, '')) ~ '^\d{3,8}$' then 'JS-' || trim(p_number)
      else regexp_replace(upper(trim(coalesce(p_number, ''))), '^JS\s*-?\s*', 'JS-')
    end as n
  )
  select o.number, o.status, o.carrier, o.tracking, o.tracking_url, o.created_at,
         coalesce((select jsonb_agg(jsonb_build_object('at', e->>'at', 'status', e->>'status'))
                   from jsonb_array_elements(coalesce(o.events, '[]'::jsonb)) e), '[]'::jsonb)
  from orders o, q
  where upper(o.number) = q.n;
$$;

revoke all on function public.track_order_status(text) from public;
grant execute on function public.track_order_status(text) to anon, authenticated;
