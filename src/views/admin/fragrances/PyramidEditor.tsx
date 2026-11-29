'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, ClipboardPaste, ImageOff, ImageUp, Wand2, X } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { guessEmoji, guessImage, hasPyramid, mergePyramids, parseNotesBlock, PYRAMID_SECTION_LABEL, PYRAMID_SECTIONS } from '@/models/domain/pyramid';
import type { Pyramid, PyramidNote, PyramidSection } from '@/models/types';
import { Button } from '@/views/shared/Button';
import { Input, Label, Textarea } from '@/views/shared/Field';
import { useToast } from '@/views/shared/Toast';
import { resizeImage } from '../shared/image-tools';
import { uploadImage } from '../shared/upload';

const QUICK_EMOJIS = ['🍋', '🍊', '🌹', '🌸', '🌼', '💜', '🍦', '☕', '🍫', '🌰', '🪵', '🟠', '🤍', '💨', '🍂', '🌶️', '🌿', '🌊'];

type Draft = { e: string; t: string; img: string };
const EMPTY: Draft = { e: '', t: '', img: '' };

/**
 * Editor de la pirámide olfativa.
 * 1) Pegar todas las notas de una vez (o tomarlas de la descripción): se reparten solas en
 *    salida, corazón y fondo, con emoji y foto automática cuando hay.
 * 2) Tocar una nota para editarla: nombre, emoji, foto (subir o link) y sección.
 * 3) Agregar notas sueltas como antes.
 */
export function PyramidEditor({ value, onChange, fragranceId, notesText = '' }: { value: Pyramid; onChange: (p: Pyramid) => void; fragranceId: string; notesText?: string }) {
  const [drafts, setDrafts] = useState<Record<PyramidSection, Draft>>({ top: EMPTY, mid: EMPTY, base: EMPTY });
  const [active, setActive] = useState<PyramidSection>('top');
  const [uploading, setUploading] = useState<string | null>(null);
  const [bulk, setBulk] = useState('');
  const [bulkOpen, setBulkOpen] = useState(!hasPyramid(value));
  const [editing, setEditing] = useState<{ s: PyramidSection; i: number } | null>(null);
  const notify = useToast();

  const setDraft = (s: PyramidSection, patch: Partial<Draft>) => setDrafts((d) => ({ ...d, [s]: { ...d[s], ...patch } }));
  const total = PYRAMID_SECTIONS.reduce((a, s) => a + value[s].length, 0);
  const missingPhotos = PYRAMID_SECTIONS.reduce((a, s) => a + value[s].filter((n) => !n.img).length, 0);

  const add = (s: PyramidSection) => {
    const d = drafts[s];
    const t = d.t.trim();
    if (!t) return;
    const img = d.img.trim() || guessImage(t);
    onChange({ ...value, [s]: [...value[s], { e: d.e.trim() || guessEmoji(t, s), t, ...(img ? { img } : {}) }] });
    setDraft(s, EMPTY);
  };

  const remove = (s: PyramidSection, i: number) => {
    onChange({ ...value, [s]: value[s].filter((_, j) => j !== i) });
    setEditing(null);
  };

  const move = (s: PyramidSection, i: number, d: number) => {
    const list = [...value[s]];
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    onChange({ ...value, [s]: list });
    if (editing?.s === s && editing.i === i) setEditing({ s, i: j });
  };

  const patchNote = (s: PyramidSection, i: number, patch: Partial<PyramidNote>) =>
    onChange({ ...value, [s]: value[s].map((n, j) => (j === i ? { ...n, ...patch } : n)) });

  /** Cambia la nota de sección (queda al final de la nueva). */
  const moveToSection = (s: PyramidSection, i: number, to: PyramidSection) => {
    if (s === to) return;
    const note = value[s][i];
    onChange({ ...value, [s]: value[s].filter((_, j) => j !== i), [to]: [...value[to], note] });
    setEditing({ s: to, i: value[to].length });
  };

  const uploadPhoto = async (file: File | undefined, key: string, done: (url: string) => void) => {
    if (!file) return;
    setUploading(key);
    try {
      done(await uploadImage(await resizeImage(file, 320, 'image/webp', 0.8), `${fragranceId}-nota`));
      notify('Foto de la nota lista ✓');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'No se pudo subir la foto', 4000);
    } finally {
      setUploading(null);
    }
  };

  const fill = (text: string, mode: 'replace' | 'add') => {
    const parsed = parseNotesBlock(text, value);
    const n = PYRAMID_SECTIONS.reduce((a, s) => a + parsed[s].length, 0);
    if (!n) return notify('No encontré notas en ese texto. Sepáralas con comas o una por renglón.', 4000);
    onChange(mode === 'replace' ? parsed : mergePyramids(value, parsed));
    setBulk('');
    setBulkOpen(false);
    setEditing(null);
    const noPhoto = PYRAMID_SECTIONS.reduce((a, s) => a + parsed[s].filter((x) => !x.img).length, 0);
    notify(`✓ ${n} notas acomodadas${noPhoto ? ` · ${noPhoto} sin foto (tócalas para agregarla)` : ''}`, 4500);
  };

  const editingNote = editing ? value[editing.s][editing.i] : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label>Pirámide olfativa (notas por sección)</Label>
        {total > 0 && (
          <span className="text-[11px] text-drift">
            {total} notas{missingPhotos ? ` · ${missingPhotos} sin foto` : ' · todas con foto'}
          </span>
        )}
      </div>

      {/* Pegar todas las notas de una vez */}
      <div className="rounded-2xl border border-ember/40 bg-ember/5 p-3">
        {bulkOpen ? (
          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-cream">
              <Wand2 className="size-4 text-ember" /> Pega todas las notas y se acomodan solas
            </p>
            <Textarea
              value={bulk}
              onChange={(e) => setBulk(e.target.value)}
              rows={5}
              placeholder={'Notas de salida\n🍋 Limón, 💜 Lavanda, 🍊 Naranja\nNotas de corazón\nFlores blancas, Jazmín\nNotas de fondo\nMusgo de roble, Almizcle blanco'}
              aria-label="Todas las notas"
            />
            <p className="text-[11px] text-drift">Con o sin títulos (Salida / Corazón / Fondo), con emojis, guiones o comas. Sin títulos se reparten en tercios.</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="cream" disabled={!bulk.trim()} onClick={() => fill(bulk, total ? 'add' : 'replace')}>
                <Wand2 className="size-3.5" /> {total ? 'Agregar a las que ya tengo' : 'Llenar la pirámide'}
              </Button>
              {total > 0 && (
                <Button size="sm" variant="ghost" disabled={!bulk.trim()} onClick={() => confirm('¿Reemplazar todas las notas actuales por las nuevas?') && fill(bulk, 'replace')}>
                  Reemplazar todas
                </Button>
              )}
              {notesText.trim() && (
                <Button size="sm" variant="ghost" onClick={() => setBulk(notesText)}>
                  <ClipboardPaste className="size-3.5" /> Usar las de la descripción
                </Button>
              )}
              {total > 0 && (
                <Button size="sm" variant="link" onClick={() => setBulkOpen(false)}>
                  Cerrar
                </Button>
              )}
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setBulkOpen(true)} className="flex w-full items-center gap-2 text-left text-xs text-cream">
            <Wand2 className="size-4 text-ember" /> Pegar varias notas de una vez
            <span className="ml-auto text-drift">Tocar una nota = editarla</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1">
        {QUICK_EMOJIS.map((e) => (
          <button
            key={e}
            type="button"
            onClick={() => (editing ? patchNote(editing.s, editing.i, { e }) : setDraft(active, { e }))}
            className="rounded-md border border-cork px-1.5 py-0.5 text-sm hover:bg-bark"
            aria-label={`Usar ${e}`}
          >
            {e}
          </button>
        ))}
      </div>

      {PYRAMID_SECTIONS.map((s) => (
        <div key={s} className="space-y-2 rounded-2xl border border-cork p-3">
          <span className="text-[10px] uppercase tracking-[0.1em] text-ember">{PYRAMID_SECTION_LABEL[s]}</span>
          <div className="flex flex-wrap gap-1.5">
            {value[s].length === 0 && <span className="text-[11px] text-drift">Sin notas todavía</span>}
            {value[s].map((n, i) => {
              const on = editing?.s === s && editing.i === i;
              return (
                <button
                  key={`${n.t}-${i}`}
                  type="button"
                  onClick={() => setEditing(on ? null : { s, i })}
                  aria-pressed={on}
                  title={n.img ? 'Tocar para editar' : 'Sin foto: toca para agregarla'}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg border bg-walnut py-1 pl-1 pr-2 text-xs',
                    on ? 'border-ember ring-1 ring-ember' : n.img ? 'border-cork' : 'border-dashed border-ember/60',
                  )}
                >
                  {n.img ? (
                    // eslint-disable-next-line @next/next/no-img-element -- miniatura de la nota
                    <img src={n.img} alt="" className="size-6 rounded object-cover" />
                  ) : (
                    <span className="grid size-6 place-items-center rounded bg-bark">{n.e}</span>
                  )}
                  {n.t}
                  {!n.img && <ImageOff className="size-3 text-ember" aria-label="sin foto" />}
                </button>
              );
            })}
          </div>

          {/* Editor de la nota tocada */}
          {editing?.s === s && editingNote && (
            <div className="space-y-2 rounded-xl border border-ember/50 bg-walnut/60 p-2.5">
              <div className="flex items-center gap-2">
                <span className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-bark">
                  {editingNote.img ? (
                    // eslint-disable-next-line @next/next/no-img-element -- vista previa
                    <img src={editingNote.img} alt="" className="size-full object-cover" />
                  ) : (
                    <span className="grid size-full place-items-center text-2xl">{editingNote.e}</span>
                  )}
                </span>
                <div className="grid min-w-0 flex-1 grid-cols-[3.25rem_1fr] gap-1.5">
                  <Input className="px-1 text-center" value={editingNote.e} onChange={(e) => patchNote(s, editing.i, { e: e.target.value })} aria-label="Emoji de la nota" />
                  <Input value={editingNote.t} onChange={(e) => patchNote(s, editing.i, { t: e.target.value })} aria-label="Nombre de la nota" />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <label className={cn('inline-flex cursor-pointer items-center gap-1.5 rounded-pill border border-cork px-3 py-1.5 text-xs text-cream hover:bg-bark', uploading === 'edit' && 'opacity-50')}>
                  <ImageUp className="size-3.5" /> {uploading === 'edit' ? 'Subiendo…' : editingNote.img ? 'Cambiar foto' : 'Subir foto'}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadPhoto(e.target.files?.[0], 'edit', (img) => patchNote(s, editing.i, { img }))} />
                </label>
                {!editingNote.img && guessImage(editingNote.t) && (
                  <Button size="sm" variant="ghost" onClick={() => patchNote(s, editing.i, { img: guessImage(editingNote.t) })}>
                    Foto automática
                  </Button>
                )}
                {editingNote.img && (
                  <Button size="sm" variant="ghost" onClick={() => patchNote(s, editing.i, { img: undefined })}>
                    Quitar foto
                  </Button>
                )}
              </div>
              <Input className="text-xs" value={editingNote.img ?? ''} placeholder="…o pega el link de una foto (https://…)" onChange={(e) => patchNote(s, editing.i, { img: e.target.value.trim() || undefined })} aria-label="Link de la foto" />
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-sand">Sección:</span>
                {PYRAMID_SECTIONS.map((to) => (
                  <button
                    key={to}
                    type="button"
                    onClick={() => moveToSection(s, editing.i, to)}
                    className={cn('rounded-pill border px-2.5 py-1', to === s ? 'border-ember bg-ember/15 text-ember' : 'border-cork text-sand hover:text-cream')}
                  >
                    {PYRAMID_SECTION_LABEL[to]}
                  </button>
                ))}
                <span className="ml-auto flex gap-1">
                  <button type="button" onClick={() => move(s, editing.i, -1)} aria-label="Mover antes" className="grid size-7 place-items-center rounded-full border border-cork text-sand hover:text-cream">
                    <ChevronLeft className="size-3.5" />
                  </button>
                  <button type="button" onClick={() => move(s, editing.i, 1)} aria-label="Mover después" className="grid size-7 place-items-center rounded-full border border-cork text-sand hover:text-cream">
                    <ChevronRight className="size-3.5" />
                  </button>
                </span>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="cream" onClick={() => setEditing(null)}>
                  Listo
                </Button>
                <Button size="sm" variant="danger" onClick={() => remove(s, editing.i)}>
                  <X className="size-3.5" /> Quitar nota
                </Button>
              </div>
            </div>
          )}

          {/* Agregar una nota suelta */}
          <div className="grid grid-cols-12 gap-1.5">
            <Input className="col-span-2 px-2 text-center" value={drafts[s].e} placeholder="🙂" onFocus={() => (setActive(s), setEditing(null))} onChange={(e) => setDraft(s, { e: e.target.value })} aria-label="Emoji" />
            <Input
              className="col-span-6"
              value={drafts[s].t}
              placeholder={s === 'top' ? 'Ej. Bergamota' : s === 'mid' ? 'Ej. Jazmín' : 'Ej. Ámbar'}
              onFocus={() => (setActive(s), setEditing(null))}
              onChange={(e) => setDraft(s, { t: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  add(s);
                }
              }}
              aria-label="Nota"
            />
            <label className="col-span-1 grid cursor-pointer place-items-center rounded-xl border border-cork text-sand hover:text-cream" title="Subir foto de la nota">
              <ImageUp className="size-4" />
              <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadPhoto(e.target.files?.[0], s, (img) => setDraft(s, { img }))} />
            </label>
            <Button size="sm" className="col-span-3" onClick={() => add(s)} disabled={uploading === s}>
              {uploading === s ? '…' : 'Agregar'}
            </Button>
            {drafts[s].img && <p className="col-span-12 truncate text-[11px] text-ok">📷 Foto lista para esta nota</p>}
          </div>
        </div>
      ))}
    </div>
  );
}
