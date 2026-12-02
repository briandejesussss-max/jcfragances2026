'use client';

import { BOTTLE } from '@/models/domain/sizes';
import { activeOffer, OFFER_MAX, offerPrice, todayMx } from '@/models/domain/offers';
import type { Fragrance, Offer } from '@/models/types';
import { Field, Input, Select } from '@/views/shared/Field';

const addDays = (day: string, n: number) => new Date(Date.parse(day) + n * 86_400_000).toISOString().slice(0, 10);

/** Oferta del perfume: % de descuento, hasta cuándo y si incluye la botella. */
export function OfferFields({ value, prices, onChange }: { value: Offer | undefined; prices: Fragrance['prices']; onChange: (o: Offer | undefined) => void }) {
  const today = todayMx();
  const on = !!value;
  const pct = value?.percent ?? 0;
  const set = (patch: Partial<Offer>) => onChange({ percent: pct || 15, scope: 'decants', ...value, ...patch });
  const expired = !!value && !activeOffer({ offer: value }, today) && pct >= 1;
  const sample = Object.entries(prices ?? {})
    .filter(([k, p]) => (value?.scope === 'all' || k !== BOTTLE) && Number(p?.price) > 0)
    .slice(0, 4);

  return (
    <div className={`space-y-3 rounded-2xl border p-3 ${on ? 'border-[#e5243b]/60 bg-[#e5243b]/5' : 'border-cork'}`}>
      <label className="flex cursor-pointer items-center gap-2 text-sm text-cream">
        <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked ? { percent: 15, endsAt: today, scope: 'decants' } : undefined)} className="size-4 accent-[#e5243b]" />
        🏷️ Poner en oferta
      </label>
      {on && (
        <>
          <div className="flex flex-wrap gap-1.5">
            {[10, 15, 20, 25, 30].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => set({ percent: n })}
                className={`rounded-pill border px-3 py-1 text-xs ${pct === n ? 'border-[#e5243b] bg-[#e5243b] text-white' : 'border-cork text-sand hover:text-cream'}`}
              >
                −{n}%
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Descuento (%)">
              <Input type="number" inputMode="numeric" min={1} max={OFFER_MAX} value={pct || ''} onChange={(e) => set({ percent: Number(e.target.value) })} />
            </Field>
            <Field label="Termina el" hint="Vacío = hasta que la quites">
              <Input type="date" min={today} value={value?.endsAt ?? ''} onChange={(e) => set({ endsAt: e.target.value || undefined })} />
            </Field>
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs">
            {[
              ['Solo hoy', today],
              ['3 días', addDays(today, 2)],
              ['1 semana', addDays(today, 6)],
              ['Sin fecha', ''],
            ].map(([label, day]) => (
              <button
                key={label}
                type="button"
                onClick={() => set({ endsAt: day || undefined })}
                className={`rounded-pill border px-3 py-1 ${(value?.endsAt ?? '') === day ? 'border-cream text-cream' : 'border-cork text-sand hover:text-cream'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <Field label="Aplica a">
            <Select value={value?.scope ?? 'decants'} onChange={(e) => set({ scope: e.target.value as Offer['scope'] })}>
              <option value="decants">Solo decants</option>
              <option value="all">Decants y botella</option>
            </Select>
          </Field>
          {expired && <p className="text-xs text-bad">Esta oferta ya terminó: no se ve en la tienda. Cambia la fecha para volver a activarla.</p>}
          {pct >= 1 && sample.length > 0 && (
            <p className="text-xs text-sand">
              Así queda:{' '}
              {sample.map(([k, p], i) => (
                <span key={k}>
                  {i > 0 && ' · '}
                  {k === BOTTLE ? 'Botella' : k} <s className="text-drift">${Number(p?.price)}</s> <b className="text-[#ff4d5e]">${offerPrice(Number(p?.price), pct)}</b>
                </span>
              ))}
            </p>
          )}
        </>
      )}
    </div>
  );
}
