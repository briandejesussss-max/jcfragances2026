'use client';

import Link from 'next/link';
import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Archive, ArchiveRestore, Copy, FileDown, Pencil, Plus, Trash2 } from 'lucide-react';
import { PLACEHOLDER_IMAGE } from '@/config/store';
import { deleteFragranceAction, setFragranceArchivedAction } from '@/controllers/fragrance.controller';
import { fragranceSlug } from '@/lib/utils/slug';
import { formatMl, formatPrice } from '@/lib/utils/format';
import { filterCatalog, DEFAULT_FILTER } from '@/models/domain/catalog';
import { activeOffer } from '@/models/domain/offers';
import { hasBottleStock, hasMlStock, minSizePrice, sizesOf } from '@/models/domain/sizes';
import type { FragranceSummary, StoreConfig } from '@/models/types';
import { buttonClass } from '@/views/shared/Button';
import { Input } from '@/views/shared/Field';
import { useToast } from '@/views/shared/Toast';
import { PageTitle } from '../shared/PageTitle';

export function FragranceList({ fragrances, config }: { fragrances: FragranceSummary[]; config: StoreConfig }) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'activas' | 'archivadas'>('activas');
  const [pending, start] = useTransition();
  const router = useRouter();
  const notify = useToast();
  const sizes = sizesOf(config);
  const active = useMemo(() => fragrances.filter((f) => !f.archived), [fragrances]);
  const archived = useMemo(() => fragrances.filter((f) => f.archived), [fragrances]);
  const list = useMemo(() => filterCatalog([...(tab === 'activas' ? active : archived)], { ...DEFAULT_FILTER, query }), [tab, active, archived, query]);

  const setArchived = (f: FragranceSummary, value: boolean) => {
    if (value && !confirm(`¿Archivar ${f.brand} ${f.name}?\n\nDeja de verse y venderse en la tienda, pero no se borra nada. La puedes restaurar cuando quieras en «Archivadas».`)) return;
    start(async () => {
      const res = await setFragranceArchivedAction(f.id, value);
      notify(res.ok ? (value ? `${f.name} archivada · ya no se ve en la tienda` : `${f.name} restaurada · ya está otra vez en la tienda`) : res.error);
      router.refresh();
    });
  };

  const remove = (f: FragranceSummary) => {
    if (!confirm(`¿Eliminar ${f.brand} ${f.name}? No se puede deshacer.`)) return;
    start(async () => {
      const res = await deleteFragranceAction(f.id);
      notify(res.ok ? 'Fragancia eliminada' : res.error);
      router.refresh();
    });
  };

  return (
    <>
      <PageTitle title={`Fragancias (${active.length})`}>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/catalogo" className={buttonClass('ghost', 'md')}>
            <FileDown className="size-4" /> Descargar catálogo
          </Link>
          <Link href="/admin/fragancias/nueva" className={buttonClass('cream', 'md')}>
            <Plus className="size-4" /> Nueva fragancia
          </Link>
        </div>
      </PageTitle>
      <div className="mb-3 inline-flex rounded-pill border border-cork bg-umber p-1" role="tablist" aria-label="Fragancias activas o archivadas">
        {(
          [
            ['activas', `Activas (${active.length})`],
            ['archivadas', `Archivadas (${archived.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`rounded-pill px-4 py-1.5 text-xs font-medium ${tab === key ? 'bg-cream text-walnut' : 'text-sand hover:text-cream'}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'archivadas' && (
        <p className="mb-3 text-xs text-sand">No se ven ni se venden en la tienda, pero conservan fotos, notas, precios y reseñas. Restáuralas cuando las vuelvas a conseguir.</p>
      )}
      <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nombre, casa o nota…" className="mb-4" />
      <div className="divide-y divide-dashed divide-cork overflow-hidden rounded-3xl border border-cork bg-umber">
        {list.map((f) => (
          <div key={f.id} className="flex items-center gap-3 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- miniatura del panel */}
            <img src={f.image || PLACEHOLDER_IMAGE(f.name)} alt="" className="size-12 shrink-0 rounded-xl bg-walnut object-contain" />
            <div className="min-w-0 flex-1">
              <span className="block text-[10px] uppercase tracking-[0.08em] text-sand">{f.brand}</span>
              {f.archived ? (
                <span className="block truncate text-sm text-sand">{f.name}</span>
              ) : (
                <Link href={`/perfume/${fragranceSlug(f)}`} target="_blank" className="block truncate text-sm hover:text-ember">
                  {f.name}
                </Link>
              )}
              <span className="text-[11px] text-drift">
                {activeOffer(f) && <b className="mr-1 rounded-pill bg-[#e5243b] px-1.5 py-0.5 text-[10px] text-white">−{activeOffer(f)!.percent}%</b>}
                {f.comingSoon ? '⏳ Próximamente' : `Desde ${formatPrice(minSizePrice(sizes, f))}`} · 🍾 {hasBottleStock(f) ? f.stock?.bottles : '—'} · 💧{' '}
                {hasMlStock(f) ? `${formatMl(f.stock?.ml ?? 0)} ml` : '—'}
              </span>
            </div>
            <Link href={`/admin/fragancias/${encodeURIComponent(f.id)}`} className={buttonClass('ghost', 'sm')} aria-label={`Editar ${f.name}`} title="Editar">
              <Pencil className="size-3.5" />
            </Link>
            <Link
              href={`/admin/fragancias/nueva?copiar=${encodeURIComponent(f.id)}`}
              className={buttonClass('ghost', 'sm')}
              aria-label={`Clonar ${f.name}`}
              title="Clonar: crea otra con los mismos datos para cambiar solo lo distinto"
            >
              <Copy className="size-3.5" />
            </Link>
            {f.archived ? (
              <button type="button" onClick={() => setArchived(f, false)} disabled={pending} className={buttonClass('ghost', 'sm')} aria-label={`Restaurar ${f.name}`} title="Restaurar a la tienda">
                <ArchiveRestore className="size-3.5" /> <span className="hidden sm:inline">Restaurar</span>
              </button>
            ) : (
              <button type="button" onClick={() => setArchived(f, true)} disabled={pending} className={buttonClass('ghost', 'sm')} aria-label={`Archivar ${f.name}`} title="Archivar (ocultar de la tienda)">
                <Archive className="size-3.5" />
              </button>
            )}
            <button type="button" onClick={() => remove(f)} disabled={pending} className={buttonClass('danger', 'sm')} aria-label={`Eliminar ${f.name}`}>
              <Trash2 className="size-3.5" />
            </button>
          </div>
        ))}
        {list.length === 0 && <p className="p-6 text-center text-sm text-sand">{tab === 'archivadas' && !archived.length ? 'No tienes fragancias archivadas' : 'Sin resultados'}</p>}
      </div>
    </>
  );
}
