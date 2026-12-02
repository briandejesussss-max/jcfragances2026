-- Ofertas por perfume: data.offer = { percent: 1-90, endsAt?: 'AAAA-MM-DD', scope?: 'decants' | 'all' }.
-- El precio que se cobra (y el que cuentan los códigos de descuento) ya trae la oferta.
-- Misma regla que src/models/domain/offers.ts. Las funciones son las mismas de antes; solo cambia
-- de dónde sale el precio.

create or replace function public.fragrance_price(p_data jsonb, p_size text)
returns numeric
language plpgsql
stable
set search_path = public
as $$
declare
  v_price numeric := (p_data->'prices'->p_size->>'price')::numeric;
  v_pct numeric;
  v_end text := p_data->'offer'->>'endsAt';
  v_today text := to_char((now() at time zone 'America/Mexico_City')::date, 'YYYY-MM-DD');
begin
  if v_price is null or v_price <= 0 then return v_price; end if;
  begin
    v_pct := round((p_data->'offer'->>'percent')::numeric);
  exception when others then
    v_pct := null;
  end;
  if v_pct is null or v_pct < 1 or v_pct > 90 then return v_price; end if;
  if v_end is not null and v_end <> '' and v_end < v_today then return v_price; end if;
  if p_size = 'bottle' and coalesce(p_data->'offer'->>'scope', 'decants') <> 'all' then return v_price; end if;
  return round(v_price * (100 - v_pct) / 100);
end $$;

create or replace function public.coupon_quote(p_code text, p_items jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  c public.coupons;
  v_code text := upper(trim(coalesce(p_code, '')));
  it jsonb;
  v_price numeric;
  v_qty int;
  v_sub numeric := 0;
  v_eligible numeric := 0;
  v_is_bottle boolean;
  v_used int;
  v_disc numeric;
  v_today date := (now() at time zone 'America/Mexico_City')::date;
begin
  if v_code = '' then return jsonb_build_object('ok', false, 'message', 'Escribe tu código'); end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 60 then
    return jsonb_build_object('ok', false, 'message', 'Agrega productos a tu bolsa');
  end if;

  select * into c from public.coupons where code = v_code;
  if not found or not c.active then return jsonb_build_object('ok', false, 'message', 'Ese código no existe o ya no está activo'); end if;
  if c.ends_at is not null and c.ends_at < v_today then return jsonb_build_object('ok', false, 'message', 'Ese código ya venció'); end if;
  if c.max_uses is not null then
    select count(*) into v_used from public.orders where coupon = c.code and status <> 'cancelado';
    if v_used >= c.max_uses then return jsonb_build_object('ok', false, 'message', 'Ese código ya se agotó'); end if;
  end if;

  for it in select * from jsonb_array_elements(p_items) loop
    v_qty := greatest(least(coalesce((it->>'qty')::int, 0), 50), 0);
    select public.fragrance_price(f.data, it->>'size') into v_price from public.fragrances f where f.id = it->>'fragId' and coalesce((f.data->>'archived')::boolean, false) = false;
    if v_price is null or v_price <= 0 or v_qty = 0 then continue; end if;
    v_sub := v_sub + v_price * v_qty;
    v_is_bottle := (it->>'size') = 'bottle';
    if c.applies_to = 'all' or (c.applies_to = 'bottles' and v_is_bottle) or (c.applies_to = 'decants' and not v_is_bottle) then
      v_eligible := v_eligible + v_price * v_qty;
    end if;
  end loop;

  if v_sub < c.min_subtotal then
    return jsonb_build_object('ok', false, 'message', 'Este código aplica en compras desde $' || to_char(c.min_subtotal, 'FM999G999'));
  end if;
  if v_eligible <= 0 then
    return jsonb_build_object('ok', false, 'message', case c.applies_to when 'decants' then 'Este código solo aplica en decants' else 'Este código solo aplica en botellas' end);
  end if;

  v_disc := case when c.kind = 'percent' then round(v_eligible * c.value / 100) else least(c.value, v_eligible) end;
  return jsonb_build_object(
    'ok', true,
    'code', c.code,
    'discount', v_disc,
    'subtotal', v_sub,
    'message', case when c.kind = 'percent' then c.value::text || '% de descuento' else '$' || to_char(c.value, 'FM999G999') || ' de descuento' end
      || case c.applies_to when 'decants' then ' en decants' when 'bottles' then ' en botellas' else '' end
  );
end $$;

create or replace function public.create_order(p_customer jsonb, p_items jsonb, p_total numeric, p_shipping numeric default 0, p_coupon text default null)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  n text;
  v_items jsonb := '[]'::jsonb;
  v_sub numeric := 0;
  v_ship numeric := greatest(coalesce(p_shipping, 0), 180);
  v_free numeric;
  v_disc numeric := 0;
  v_code text := null;
  v_quote jsonb;
  it jsonb;
  v_price numeric;
  v_qty int;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'sin productos'; end if;
  if jsonb_array_length(p_items) > 60 then raise exception 'demasiados productos'; end if;
  if coalesce(p_customer->>'email', '') = '' then raise exception 'falta correo'; end if;

  for it in select * from jsonb_array_elements(p_items) loop
    v_qty := (it->>'qty')::int;
    if v_qty is null or v_qty < 1 or v_qty > 50 then raise exception 'cantidad no válida'; end if;
    select public.fragrance_price(f.data, it->>'size') into v_price
      from fragrances f where f.id = it->>'fragId' and coalesce((f.data->>'archived')::boolean, false) = false;
    if v_price is null or v_price <= 0 then raise exception 'producto no disponible: %', it->>'fragId'; end if;
    v_sub := v_sub + v_price * v_qty;
    v_items := v_items || jsonb_set(it, '{price}', to_jsonb(v_price));
  end loop;

  if coalesce(trim(p_coupon), '') <> '' then
    v_quote := public.coupon_quote(p_coupon, p_items);
    if not coalesce((v_quote->>'ok')::boolean, false) then raise exception 'cupón: %', v_quote->>'message'; end if;
    v_disc := least((v_quote->>'discount')::numeric, v_sub);
    v_code := v_quote->>'code';
  end if;

  select nullif((data->>'freeShippingFrom')::numeric, 0) into v_free from store_config where id = 1;
  if v_free is not null and v_sub - v_disc >= v_free then v_ship := 0; end if;

  insert into orders(customer, items, total, shipping, discount, coupon, user_id)
  values (p_customer, v_items, v_sub - v_disc + v_ship, v_ship, v_disc, v_code, auth.uid())
  returning number into n;
  return n;
end $$;
