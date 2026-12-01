'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowLeft, Download } from 'lucide-react';
import { PLACEHOLDER_IMAGE } from '@/config/store';
import { fragranceSlug } from '@/lib/utils/slug';
import { whatsappLink } from '@/lib/utils/whatsapp';
import { FAMILY_BY_KEY, familiesOf } from '@/models/domain/families';
import { inspirationTitle } from '@/models/domain/inspiration';
import { BOTTLE, isUnitKind, sellableKeys, sizeInfo, sizeLabel, sizeState, sizesOf } from '@/models/domain/sizes';
import type { FragranceSummary, StoreConfig } from '@/models/types';
import styles from './CatalogSheet.module.css';

type Sort = 'tienda' | 'marca' | 'precio';
type Theme = 'oscuro' | 'claro';

const money = (n: number) => `$${Math.round(n).toLocaleString('es-MX')}`;
/** Notas como lista limpia ("🍋 Limón · 🍊 Naranja · …"), sin títulos ni guiones sueltos. */
const noteList = (text: string | undefined, max = 8) => {
  const items = (text ?? '')
    .split(/\s[-–—]\s|[,\n·•;]|\s{2,}/)
    .map((t) => t.replace(/^[\s\-–—*]+|[\s\-–—.:]+$/g, '').trim())
    .filter((t) => /\p{L}/u.test(t) && !/^(\p{Extended_Pictographic}|\uFE0F|\s)*notas?\s+de\s+(salida|coraz[oó]n|fondo|base)$/iu.test(t));
  return items.slice(0, max).join(' · ') + (items.length > max ? ' …' : '');
};

/** Precios de cada presentación (sin las ocultas ni las piezas agotadas). */
function priceRows(f: FragranceSummary, config: StoreConfig, bottles: boolean) {
  const sizes = sizesOf(config);
  return sellableKeys(sizes)
    .filter((k) => bottles || k !== BOTTLE)
    .map((key) => {
      const s = sizeState(f as never, key, sizes);
      if (s.hidden) return null;
      if (!s.ok && key !== BOTTLE && isUnitKind(sizeInfo(sizes, key).kind)) return null;
      const label = sizeLabel(sizes, key);
      if (s.onDemand) return { label, value: s.noPrice ? 'Cotizar' : money(s.price), note: 'Por encargo', out: false };
      if (!s.ok) return { label, value: 'Agotado', note: '', out: true };
      return { label, value: money(s.price), note: '', out: false };
    })
    .filter((r): r is NonNullable<typeof r> => !!r);
}

/**
 * Catálogo para descargar: portada con la tienda y una tarjeta por perfume (foto, inspiración,
 * familias, notas, duración y precios). "Descargar PDF" abre el diálogo del navegador para guardarlo.
 * Los nombres de los perfumes quedan como enlaces a su ficha dentro del PDF.
 */
export function CatalogSheet({ config, fragrances, site }: { config: StoreConfig; fragrances: FragranceSummary[]; site: string }) {
  const [sort, setSort] = useState<Sort>('tienda');
  const [theme, setTheme] = useState<Theme>('oscuro');
  const [bottles, setBottles] = useState(true);
  const [soon, setSoon] = useState(false);

  const list = useMemo(() => {
    const sizes = sizesOf(config);
    const base = fragrances.filter((f) => soon || !f.comingSoon);
    const minPrice = (f: FragranceSummary) =>
      Math.min(...sizes.map((s) => sizeState(f as never, s.key, sizes)).filter((s) => s.ok && s.price > 0).map((s) => s.price), Infinity);
    if (sort === 'marca') return [...base].sort((a, b) => `${a.brand} ${a.name}`.localeCompare(`${b.brand} ${b.name}`, 'es'));
    if (sort === 'precio') return [...base].sort((a, b) => minPrice(a) - minPrice(b));
    return base;
  }, [fragrances, config, sort, soon]);

  const month = new Date().toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
  const host = site.replace(/^https?:\/\//, '');
  const decantSizes = sizesOf(config)
    .filter((s) => s.kind === 'decant')
    .map((s) => s.label)
    .join(', ');

  const download = () => {
    const prev = document.title;
    // El nombre del archivo PDF sale del título de la página
    document.title = `Catálogo ${config.name} ${month}`;
    window.print();
    setTimeout(() => (document.title = prev), 1000);
  };

  return (
    <div className={`${styles.root} ${theme === 'claro' ? styles.light : ''}`}>
      {/* Barra de opciones: no sale en el PDF */}
      <div className={styles.toolbar}>
        <Link href="/admin/fragancias" className={styles.back}>
          <ArrowLeft className="size-4" /> Panel
        </Link>
        <label>
          Orden
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="tienda">Como en la tienda</option>
            <option value="marca">Por marca (A-Z)</option>
            <option value="precio">Por precio</option>
          </select>
        </label>
        <label>
          Fondo
          <select value={theme} onChange={(e) => setTheme(e.target.value as Theme)}>
            <option value="oscuro">Oscuro (para compartir)</option>
            <option value="claro">Claro (para imprimir)</option>
          </select>
        </label>
        <label className={styles.check}>
          <input type="checkbox" checked={bottles} onChange={(e) => setBottles(e.target.checked)} /> Botellas
        </label>
        <label className={styles.check}>
          <input type="checkbox" checked={soon} onChange={(e) => setSoon(e.target.checked)} /> Próximamente
        </label>
        <button type="button" onClick={download} className={styles.download}>
          <Download className="size-4" /> Descargar PDF
        </button>
        <p className={styles.hint}>Se abre la ventana de impresión: elige “Guardar como PDF”. En celular: Compartir → Imprimir → Guardar.</p>
      </div>

      {/* Portada */}
      <section className={styles.cover}>
        <div className={styles.coverGlow} />
        {config.logo ? (
          // eslint-disable-next-line @next/next/no-img-element -- imagen para imprimir
          <img src={config.logo} alt="" className={styles.logo} />
        ) : null}
        <p className={styles.kicker}>Catálogo · {month}</p>
        <h1 className={styles.brand}>{config.name}</h1>
        <p className={styles.tagline}>{config.tagline}</p>
        <div className={styles.facts}>
          <span>
            <b>{list.length}</b> perfumes
          </span>
          {decantSizes && (
            <span>
              Decants de <b>{decantSizes}</b>
            </span>
          )}
          <span>
            Envío a todo México con <b>guía de rastreo</b>
          </span>
        </div>
        <ol className={styles.steps}>
          <li>
            <b>Elige</b> tu perfume y tamaño en este catálogo o en <a href={site}>{host}</a>
          </li>
          <li>
            <b>Pide</b> en la página o por WhatsApp <a href={whatsappLink(config.whatsapp, 'Hola, vi el catálogo y quiero pedir')}>{config.whatsapp}</a>
          </li>
          <li>
            <b>Paga</b> por transferencia y te mandamos tu guía
          </li>
        </ol>
        <p className={styles.coverFoot}>
          {config.instagram} · {host}
        </p>
      </section>

      {/* Perfumes */}
      <section className={styles.grid}>
        {list.map((f) => {
          const fams = familiesOf(f)
            .slice(0, 3)
            .map((k) => FAMILY_BY_KEY.get(k)?.label)
            .filter(Boolean);
          const p = f.profile ?? {};
          const rows = priceRows(f, config, bottles);
          return (
            <article key={f.id} className={styles.card}>
              <div className={styles.photo}>
                {/* eslint-disable-next-line @next/next/no-img-element -- imagen para imprimir */}
                <img src={f.image || PLACEHOLDER_IMAGE(f.name)} alt={`${f.brand} ${f.name}`} loading="eager" />
              </div>
              <div className={styles.info}>
                <p className={styles.house}>{f.brand}</p>
                <h2 className={styles.name}>
                  <a href={`${site}/perfume/${fragranceSlug(f)}`}>{f.name}</a>
                </h2>
                <p className={styles.meta}>{[f.concentration, f.gender, f.comingSoon && 'Próximamente'].filter(Boolean).join(' · ')}</p>
                {f.inspiration?.name && <p className={styles.insp}>Inspirado en {inspirationTitle(f.inspiration)}</p>}
                {fams.length > 0 && (
                  <p className={styles.fams}>
                    {fams.map((x) => (
                      <span key={x}>{x}</span>
                    ))}
                  </p>
                )}
                {f.notes && <p className={styles.notes}>{noteList(f.notes)}</p>}
                {(p.duracion || p.estela || p.clima) && (
                  <p className={styles.profile}>{[p.duracion && `Dura ${p.duracion}`, p.estela && `Estela ${p.estela}`, p.clima].filter(Boolean).join(' · ')}</p>
                )}
                <div className={styles.prices}>
                  {rows.map((r) => (
                    <span key={r.label} className={r.out ? styles.out : undefined}>
                      <small>{r.label}</small>
                      <b>{r.value}</b>
                      {r.note && <em>{r.note}</em>}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <footer className={styles.footer}>
        {config.name} · Pide por WhatsApp {config.whatsapp} · {host} · Precios sujetos a cambio y a existencias
      </footer>
    </div>
  );
}
