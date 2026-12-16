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
    timeout_milliseconds := 20000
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

-- Última huella con la que se refrescó la tienda: así un aviso repetido (o de alguien de fuera)
-- no vuelve a refrescar si nada cambió.
create table if not exists public.catalog_refresh_state (id int primary key default 1 check (id = 1), version text not null default '', refreshed_at timestamptz);
alter table public.catalog_refresh_state enable row level security;
insert into public.catalog_refresh_state (id, version) values (1, '') on conflict do nothing;

create or replace function public.claim_catalog_refresh()
returns boolean language plpgsql volatile security definer set search_path = public as $$
declare v text := public.catalog_version();
begin
  update public.catalog_refresh_state set version = v, refreshed_at = now() where id = 1 and version is distinct from v;
  return found;
end;
$$;
revoke execute on function public.claim_catalog_refresh() from public;
grant execute on function public.claim_catalog_refresh() to anon, authenticated;

-- Respaldo: si un aviso se pierde (falla de red), cada 5 minutos se revisa la huella
-- y solo se avisa a la tienda si hay un cambio sin aplicar.
create extension if not exists pg_cron;
select cron.unschedule('refrescar-catalogo') where exists (select 1 from cron.job where jobname = 'refrescar-catalogo');
select cron.schedule('refrescar-catalogo', '*/5 * * * *', $cron$
  select net.http_post(
    url := 'https://jcfragances2026.vercel.app/api/refrescar-catalogo',
    body := '{}'::jsonb,
    headers := '{"Content-Type": "application/json"}'::jsonb,
    timeout_milliseconds := 20000
  ) where exists (select 1 from public.catalog_refresh_state where version is distinct from public.catalog_version());
$cron$);
