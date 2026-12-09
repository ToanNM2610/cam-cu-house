import AdminPageClient from "@/components/admin/AdminPageClient";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Google Analytics 4 | Cẩm Cù Admin",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminAnalyticsPage() {
  const initialUser = await getSessionUser().catch(() => null);
  return <AdminPageClient initialTab="analytics" initialUser={initialUser} authPrechecked />;
}
