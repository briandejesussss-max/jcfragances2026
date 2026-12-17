import { compactNotes, composePyramid, guessImage, PYRAMID_DEFAULT_EMOJI, PYRAMID_SECTION_LABEL, PYRAMID_SECTIONS, pyramidFor } from '@/models/domain/pyramid';
import { CompactNotesText } from './CompactNotesText';
import type { Fragrance } from '@/models/types';
import styles from './ProductView.module.css';

/** Cuándo se siente cada piso. */
const WHEN = { top: 'al aplicar', mid: 'a la hora', base: 'lo que queda' } as const;

/** Pirámide olfativa con foto por nota (si la foto no existe, queda el emoji). */
export function NotesPyramid({ fragrance: f }: { fragrance: Fragrance }) {
  const pyramid = pyramidFor(f)!;
  const composed = composePyramid(f.pyramid);
  const freeText = composed && f.notes === composed ? '' : f.notes || 'Composición olfativa con notas nobles y secado elegante.';

  return (
    <section className="min-w-0 rounded-3xl border border-cork bg-umber p-4 sm:p-5">
      <h2 className="pdp-h2">A qué huele</h2>
      <div className="mt-4 space-y-4">
        {PYRAMID_SECTIONS.map((s) => (
          <div key={s} className={styles.floor}>
            <span className={styles.floorTitle}>
              {PYRAMID_SECTION_LABEL[s]}
              <small>{WHEN[s]}</small>
            </span>
            {/* Celular: una fila que se desliza; desde tableta: se acomodan en varias filas */}
            <div className="flex min-w-0 flex-wrap gap-x-2.5 gap-y-3">
              {pyramid[s].length === 0 && <span className="text-xs text-drift">—</span>}
              {pyramid[s].map((n, i) => {
                const img = n.img || guessImage(n.t);
                return (
                  <div key={`${n.t}-${i}`} className={styles.note} title={n.t}>
                    <span className={styles.noteImg}>
                      <span className={styles.noteFallback}>{n.e || PYRAMID_DEFAULT_EMOJI[s]}</span>
                      {/* eslint-disable-next-line @next/next/no-img-element -- fotos de notas pueden ser data URI o externas */}
                      {img && <img src={img} alt="" loading="lazy" />}
                    </span>
                    <span className={styles.noteLabel}>{n.t}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {freeText && (
        <div className="mt-4">
          {/* Celular: compacto con comas; computadora: el texto tal como se escribió */}
          <div className="sm:hidden">
            <CompactNotesText sections={compactNotes(freeText)} />
          </div>
          <p className="hidden whitespace-pre-line text-sm leading-relaxed text-sand sm:block">{freeText}</p>
        </div>
      )}
    </section>
  );
}
