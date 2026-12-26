import { redirect } from 'next/navigation';
import { loadAdminCatalog } from '@/controllers/admin-data.controller';
import { normalizeText } from '@/lib/utils/slug';
import { FragranceForm } from '@/views/admin/fragrances/FragranceForm';
import { PageTitle } from '@/views/admin/shared/PageTitle';
import { cellJr4 } from './fragancia';

/** Alta desde el panel privado. Si ya se guardó, abre esa ficha en lugar de ofrecer otra copia. */
export default async function CellJr4Page() {
  const { config, fragrances } = await loadAdminCatalog();
  const existing = fragrances.find(
    (f) => /^pisello(?:parfums?)?$/.test(normalizeText(f.brand)) &&
      /^cell(?:jr|junior)0?4(?:50ml)?$/.test(normalizeText(f.name)),
  );
  if (existing) redirect(`/admin/fragancias/${encodeURIComponent(existing.id)}`);

  return (
    <>
      <PageTitle title="Agregar Cell Jr 4 de Pisello Parfum" />
      <FragranceForm initial={cellJr4} config={config} />
    </>
  );
}
