import type { Metadata } from 'next';
import { loadAdminCatalog } from '@/controllers/admin-data.controller';
import { siteUrl } from '@/lib/services/email';
import { CatalogSheet } from '@/views/admin/catalog/CatalogSheet';

export const metadata: Metadata = { title: 'Catálogo para descargar', robots: { index: false, follow: false } };

/** Panel → Fragancias → Descargar catálogo: catálogo listo para guardar como PDF o imprimir. */
export default async function CatalogDownloadPage() {
  const { config, fragrances } = await loadAdminCatalog();
  return <CatalogSheet config={config} fragrances={fragrances.filter((f) => !f.archived)} site={siteUrl()} />;
}
