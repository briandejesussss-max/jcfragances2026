import { loadAdminFragrance, loadAdminStoreConfig } from '@/controllers/admin-data.controller';
import type { Fragrance } from '@/models/types';
import { FragranceForm } from '@/views/admin/fragrances/FragranceForm';
import { PageTitle } from '@/views/admin/shared/PageTitle';

/**
 * Nueva fragancia. Con ?copiar=<id> se abre ya llena con los datos de otra (fotos, notas, perfil,
 * precios, inspiración) para cambiar solo lo distinto. No se guarda nada hasta presionar "Agregar".
 * La copia empieza sin existencias, sin reseñas y visible en la tienda.
 */
export default async function NewFragrancePage({ searchParams }: { searchParams: Promise<{ copiar?: string }> }) {
  const { copiar } = await searchParams;
  if (copiar) {
    const { config, fragrance } = await loadAdminFragrance(copiar);
    if (fragrance) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- se quitan id, existencias, archivado y oferta
      const { id, stock, archived, offer, ...rest } = fragrance;
      const copy: Fragrance = { ...rest, id: '', name: `${fragrance.name} (copia)` };
      return (
        <>
          <PageTitle title={`Clonar: ${fragrance.brand} ${fragrance.name}`} />
          <p className="-mt-3 mb-5 text-sm text-sand">
            Todo viene copiado de la original. Cambia el nombre y lo que sea diferente (por ejemplo las notas) y presiona <b className="text-cream">Agregar fragancia</b>. La copia empieza sin
            existencias ni reseñas.
          </p>
          <FragranceForm initial={copy} config={config} />
        </>
      );
    }
  }
  const config = await loadAdminStoreConfig();
  return (
    <>
      <PageTitle title="Nueva fragancia" />
      <FragranceForm initial={null} config={config} />
    </>
  );
}
