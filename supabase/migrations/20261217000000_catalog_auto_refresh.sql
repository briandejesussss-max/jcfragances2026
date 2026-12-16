-- La tienda se actualiza sola cuando cambia un perfume o la configuración,
-- aunque el cambio no venga del panel (por ejemplo, altas directas en la base de datos).

-- Huella del catálogo: cambia en cuanto cambia cualquier perfume o la configuración.
create or replace function public.catalog_version()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select md5(
    coalesce((select string_agg(id || ':' || position::text || ':' || md5(data::text), ',' order by id) from public.fragrances), '')
    || '|' || coalesce((select md5(data::text) from public.store_config where id = 1), '')
  );
$$;
grant execute on function public.catalog_version() to anon, authenticated;

-- Aviso a la tienda: una llamada por operación (no por fila).
create extension if not exists pg_net with schema extensions;

create or replace function public.notify_catalog_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform net.http_post(
    url := 'https://jcfragances2026.vercel.app/api/refrescar-catalogo',
    body := '{}'::jsonb,
    headers := '{"Content-Type": "application/json"}'::jsonb,
    timeout_milliseconds := 5000
  );
  return null;
exception when others then
  return null; -- nunca bloquear un cambio por el aviso
end;
$$;

revoke execute on function public.notify_catalog_change() from public, anon, authenticated;

drop trigger if exists fragrances_notify_store on public.fragrances;
create trigger fragrances_notify_store
  after insert or update or delete on public.fragrances
  for each statement execute function public.notify_catalog_change();

drop trigger if exists store_config_notify_store on public.store_config;
create trigger store_config_notify_store
  after insert or update on public.store_config
  for each statement execute function public.notify_catalog_change();
