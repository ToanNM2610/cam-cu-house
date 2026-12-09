import AdminPageClient from '@/components/admin/AdminPageClient';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const initialUser = await getSessionUser().catch(() => null);
  return <AdminPageClient initialUser={initialUser} authPrechecked />;
}
