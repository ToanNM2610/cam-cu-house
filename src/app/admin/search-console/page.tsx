import AdminPageClient from "@/components/admin/AdminPageClient";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Search Console | Cẩm Cù Admin",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminSearchConsolePage() {
  const initialUser = await getSessionUser().catch(() => null);
  return <AdminPageClient initialTab="searchConsole" initialUser={initialUser} authPrechecked />;
}
