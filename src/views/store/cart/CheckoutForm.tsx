'use client';

import { useEffect, useState, useTransition } from 'react';
import { getCheckoutDefaultsAction } from '@/controllers/account.controller';
import { placeOrder, type PlacedOrder } from '@/controllers/checkout.controller';
import { prefersReducedMotion, TruckButton, wait, type TruckState } from './TruckButton';
import { track } from '@/lib/analytics/track';
import { MEXICAN_STATES } from '@/models/domain/address';
import { CUSTOMER_REQUIRED } from '@/models/domain/orders';
import type { Customer } from '@/models/types';
import { Alert } from '@/views/shared/Alert';
import { Field, Input, Select, Textarea } from '@/views/shared/Field';
import { usePersistentState } from '../state/usePersistentState';
import { useStore } from '../state/StoreProvider';
import { useZipLookup } from './useZipLookup';

const EMPTY: Customer = { name: '', phone: '', email: '', street: '', numExt: '', numInt: '', cp: '', colonia: '', city: '', state: '', references: '' };

/** Datos de entrega y envío del pedido. El total definitivo lo calcula el servidor. */
export function CheckoutForm({ onPlaced, disabled, coupon }: { onPlaced: (o: PlacedOrder, email: string) => void; disabled: boolean; coupon?: string }) {
  const { cart } = useStore();
  // Se recuerdan los datos en este dispositivo para la próxima compra.
  const [c, setC] = usePersistentState<Customer>('jf26_customer', EMPTY);
  const [noExt, setNoExt] = useState(false);
  // La colonia se escribe a mano si no aparece en la lista del C.P.
  const [manualCol, setManualCol] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [truck, setTruck] = useState<TruckState>('idle');
  const zip = useZipLookup(c.cp);

  const set = (k: keyof Customer, v: string) => setC((prev) => ({ ...prev, [k]: v }));

  useEffect(() => track('checkout_start'), []);

  // Con sesión iniciada, llena los campos vacíos con los datos guardados en su cuenta.
  useEffect(() => {
    let cancelled = false;
    getCheckoutDefaultsAction()
      .then((d) => {
        if (cancelled || !d) return;
        setC((prev) => {
          const next = { ...prev };
          (Object.keys(d) as Array<keyof Customer>).forEach((k) => {
            if (!String(next[k] ?? '').trim() && d[k]) next[k] = String(d[k]);
          });
          return next;
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [setC]);

  useEffect(() => {
    if (zip.status !== 'ok' || !zip.info) return;
    const info = zip.info;
     
    setC((prev) => ({
      ...prev,
      city: prev.city || info.city,
      state: prev.state || info.state,
      colonia: prev.colonia || (info.colonias.length === 1 ? info.colonias[0] : ''),
    }));
  }, [zip, setC]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const missing = CUSTOMER_REQUIRED.filter((k) => !String(c[k] ?? '').trim());
    if (missing.length) {
      setError('Completa tus datos de entrega');
      return;
    }
    const reduced = prefersReducedMotion();
    const started = Date.now();
    setTruck('loading');
    startTransition(async () => {
      const res = await placeOrder({ customer: { ...c, numExt: noExt ? 'S/N' : c.numExt }, lines: cart, coupon });
      if (!res.ok) {
        setTruck('idle');
        setError(res.error);
        return;
      }
      track('order_placed');
      // El camión termina de cargar la caja, se va y el botón confirma; luego aparece el pago
      if (!reduced) {
        await wait(Math.max(0, 1500 - (Date.now() - started)));
        setTruck('go');
        await wait(850);
      }
      setTruck('done');
      await wait(reduced ? 400 : 1000);
      onPlaced(res.data, c.email);
      setTruck('idle');
    });
  };

  const colonias = zip.info?.colonias ?? [];
  const useList = colonias.length > 1 && !manualCol && (!c.colonia || colonias.includes(c.colonia));
  const OTHER = '__otra__';

  return (
    <form onSubmit={submit} className="space-y-3">
      <p className="text-[11px] uppercase tracking-[0.14em] text-sand">Datos de entrega</p>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Nombre completo" className="col-span-2">
          <Input value={c.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" required />
        </Field>
        <Field label="Teléfono">
          <Input value={c.phone} onChange={(e) => set('phone', e.target.value.replace(/\D/g, '').slice(0, 10))} inputMode="tel" autoComplete="tel" required />
        </Field>
        <Field label="Correo">
          <Input type="email" value={c.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" required />
        </Field>
        <Field label="Calle" className="col-span-2">
          <Input value={c.street} onChange={(e) => set('street', e.target.value)} autoComplete="address-line1" required />
        </Field>
        <Field label="No. exterior">
          <Input value={noExt ? 'S/N' : c.numExt} disabled={noExt} onChange={(e) => set('numExt', e.target.value)} required={!noExt} />
        </Field>
        <Field label="No. interior">
          <Input value={c.numInt} onChange={(e) => set('numInt', e.target.value)} />
        </Field>
        <label className="col-span-2 -mt-1 flex items-center gap-2 text-[11px] text-sand">
          <input type="checkbox" checked={noExt} onChange={(e) => setNoExt(e.target.checked)} className="accent-ember" /> Sin número exterior
        </label>
        <Field
          label="Código postal"
          hint={zip.status === 'loading' ? 'Buscando C.P. …' : zip.status === 'error' ? 'No pude validar el C.P.: llena colonia, ciudad y estado a mano.' : zip.status === 'ok' ? '✓ C.P. encontrado' : undefined}
        >
          <Input value={c.cp} onChange={(e) => set('cp', e.target.value.replace(/\D/g, '').slice(0, 5))} inputMode="numeric" autoComplete="postal-code" required />
        </Field>
        <Field label="Colonia">
          {useList ? (
            <Select
              value={c.colonia}
              onChange={(e) => {
                if (e.target.value === OTHER) {
                  setManualCol(true);
                  set('colonia', '');
                } else set('colonia', e.target.value);
              }}
              required
            >
              <option value="">Selecciona una colonia</option>
              {colonias.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
              <option value={OTHER}>No aparece, la escribo</option>
            </Select>
          ) : (
            <Input value={c.colonia} onChange={(e) => set('colonia', e.target.value)} placeholder="Escribe tu colonia" autoFocus={manualCol} required />
          )}
          {colonias.length > 1 && !useList && (
            <button
              type="button"
              onClick={() => {
                setManualCol(false);
                set('colonia', '');
              }}
              className="mt-1 text-[11px] text-sand underline underline-offset-2"
            >
              Elegir de la lista
            </button>
          )}
        </Field>
        <Field label="Ciudad / municipio">
          <Input value={c.city} onChange={(e) => set('city', e.target.value)} autoComplete="address-level2" required />
        </Field>
        <Field label="Estado">
          <Select value={c.state} onChange={(e) => set('state', e.target.value)} required>
            <option value="">Selecciona</option>
            {[...new Set([...MEXICAN_STATES, ...(c.state ? [c.state] : [])])].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Referencias de la vivienda (opcional)" className="col-span-2">
          <Textarea
            value={c.references ?? ''}
            onChange={(e) => set('references', e.target.value.slice(0, 300))}
            rows={2}
            placeholder="Ej. casa blanca de dos pisos, portón negro, entre calle Juárez y Morelos"
          />
        </Field>
      </div>
      {error && <Alert>{error}</Alert>}
      <TruckButton state={truck} disabled={disabled || pending} />
    </form>
  );
}
