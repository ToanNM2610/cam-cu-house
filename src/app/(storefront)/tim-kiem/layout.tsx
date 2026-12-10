import React from 'react';
import type { Metadata } from 'next';
import { getPageSeoMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  return getPageSeoMetadata('/tim-kiem', {
    title: 'Tìm Kiếm — Cẩm Cù House | Thực Đơn, Không Gian & Tin Tức',
    description:
      'Tìm kiếm món ăn, thức uống thảo mộc, 30 góc không gian bên suối, tin tức và chính sách chính thức của Cẩm Cù House.',
  });
}

export default function TimKiemLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
