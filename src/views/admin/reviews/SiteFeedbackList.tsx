'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { MessageSquareHeart, Trash2 } from 'lucide-react';
import { deleteSiteFeedbackAction } from '@/controllers/site-feedback.controller';
import { formatDate } from '@/lib/utils/format';
import type { SiteFeedback } from '@/models/types';
import { Button } from '@/views/shared/Button';
import { useToast } from '@/views/shared/Toast';
import { Stars } from '@/views/reviews/Stars';

/** Panel → Reseñas: lo que opinan los visitantes de la página (no se publica en la tienda). */
export function SiteFeedbackList({ items }: { items: SiteFeedback[] }) {
  const avg = items.length ? items.reduce((a, f) => a + f.rating, 0) / items.length : 0;
  const tagCount = new Map<string, number>();
  for (const f of items) for (const t of f.tags) tagCount.set(t, (tagCount.get(t) ?? 0) + 1);
  const topTags = [...tagCount.entries()].sort((a, b) => b[1] - a[1]);

  return (
    <section className="mt-10 border-t border-dashed border-cork pt-6">
      <h2 className="flex items-center gap-2 text-lg font-medium">
        <MessageSquareHeart className="size-5 text-ember" /> Opiniones sobre la página
      </h2>
      <p className="mt-1 text-sm text-sand">
        {items.length === 0
          ? 'Todavía no hay opiniones. Los visitantes las dejan desde el botón “¿Qué te parece la página?”. Solo tú las ves.'
          : `${items.length} ${items.length === 1 ? 'opinión' : 'opiniones'} · promedio ${avg.toFixed(1)} ★. Solo tú las ves; no se publican en la tienda.`}
      </p>
      {topTags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {topTags.map(([t, n]) => (
            <span key={t} className="rounded-pill border border-cork px-2.5 py-1 text-[11px] text-sand">
              {t} · <strong className="text-cream">{n}</strong>
            </span>
          ))}
        </div>
      )}
      <ul className="mt-4 space-y-2">
        {items.map((f) => (
          <Row key={f.id} item={f} />
        ))}
      </ul>
    </section>
  );
}

function Row({ item: f }: { item: SiteFeedback }) {
  const router = useRouter();
  const notify = useToast();
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);

  const remove = () =>
    start(async () => {
      const res = await deleteSiteFeedbackAction(f.id);
      if (!res.ok) return notify(res.error ?? 'No se pudo borrar.');
      notify('Opinión borrada');
      router.refresh();
    });

  return (
    <li className="rounded-2xl border border-cork bg-umber p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <span className="flex flex-wrap items-center gap-2 text-[11px] text-sand">
          <Stars value={f.rating} size="xs" /> {f.authorName || 'Anónimo'} · {formatDate(f.createdAt)}
          {f.page && <span className="text-drift">· desde {f.page}</span>}
        </span>
        {confirm ? (
          <Button size="sm" variant="danger" disabled={pending} onClick={remove}>
            ¿Borrar?
          </Button>
        ) : (
          <Button size="sm" variant="ghost" disabled={pending} onClick={() => setConfirm(true)} aria-label="Borrar opinión">
            <Trash2 className="size-3.5" />
          </Button>
        )}
      </div>
      {f.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {f.tags.map((t) => (
            <span key={t} className="rounded-pill bg-bark px-2 py-0.5 text-[11px] text-sand">
              {t}
            </span>
          ))}
        </div>
      )}
      {f.comment && <p className="mt-2 whitespace-pre-line text-sm">{f.comment}</p>}
    </li>
  );
}
