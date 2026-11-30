import type { Metadata } from 'next';
import { requireAdminPage } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { countUnpaidOrders } from '@/models/repositories/order.repository';
import { countPendingReviews } from '@/models/repositories/review.repository';
import { AdminShell } from '@/views/admin/layout/AdminShell';

export const metadata: Metadata = { title: 'Panel', robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireAdminPage();
  // Numeritos del menú: si la consulta falla, simplemente no se muestran
  const db = await createSupabaseServerClient();
  const [reviews, orders] = await Promise.all([countPendingReviews(db).catch(() => 0), countUnpaidOrders(db).catch(() => 0)]);
  return (
    <AdminShell email={user.email ?? ''} badges={{ '/admin/resenas': reviews, '/admin/pedidos': orders }}>
      {children}
    </AdminShell>
  );
}
