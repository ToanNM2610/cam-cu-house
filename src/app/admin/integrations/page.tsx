import AdminPageClient from "@/components/admin/AdminPageClient";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Tích hợp & Khóa | Cẩm Cù Admin",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminIntegrationsPage() {
  const initialUser = await getSessionUser().catch(() => null);
  return <AdminPageClient initialTab="integrations" initialUser={initialUser} authPrechecked />;
}
