'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Compass, UtensilsCrossed } from 'lucide-react';
import Navbar from '@/components/common/Navbar';
import FooterSection from '@/components/home/FooterSection';
import { useApp } from '@/context/AppContext';

export default function NotFoundPage() {
  const { language } = useApp();
  const isEn = language === 'en';

  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-[72px] bg-paper text-ink-primary flex flex-col justify-between">
        <section className="flex-1 flex items-center justify-center px-4 sm:px-8 py-20">
          <div className="max-w-xl w-full text-center space-y-6 p-8 sm:p-12 bg-white dark:bg-forest-900 rounded-3xl border border-forest-200 dark:border-forest-700 shadow-elevated">
            <span className="inline-block px-3 py-1 rounded-full bg-moss-soft border terroir-rule font-mono text-xs uppercase tracking-widest text-accent-earth font-semibold">
              404 · {isEn ? 'PAGE NOT FOUND' : 'KHÔNG TÌM THẤY TRANG'}
            </span>

            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink-primary">
              {isEn ? 'This Streamside Path Does Not Exist' : 'Lối Nhỏ Này Chưa Có Tại Cẩm Cù House'}
            </h1>

            <p className="text-sm sm:text-base text-ink-muted leading-relaxed font-sans">
              {isEn
                ? 'The page you requested may have moved or does not exist. Let us guide you back to our streamside café home, menu, or directions.'
                : 'Trang bạn đang tìm có thể đã được chuyển hoặc không tồn tại. Mời bạn quay lại trang chủ bên bờ suối, xem thực đơn hoặc chỉ đường đến quán.'}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href={isEn ? '/en' : '/'}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-accent-botanical hover:bg-forest-800 text-white text-sm font-sans font-semibold transition-colors shadow-subtle"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{isEn ? 'Back to Home' : 'Về Trang Chủ'}</span>
              </Link>
              <Link
                href={isEn ? '/en/menu' : '/thuc-don'}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-moss-soft hover:bg-forest-100 dark:hover:bg-forest-800 text-ink-primary border terroir-rule text-sm font-sans font-semibold transition-colors"
              >
                <UtensilsCrossed className="w-4 h-4 text-accent-botanical" />
                <span>{isEn ? 'Explore Menu' : 'Xem Thực Đơn'}</span>
              </Link>
              <Link
                href={isEn ? '/en/contact' : '/lien-he'}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-moss-soft hover:bg-forest-100 dark:hover:bg-forest-800 text-ink-primary border terroir-rule text-sm font-sans font-semibold transition-colors"
              >
                <Compass className="w-4 h-4 text-accent-earth" />
                <span>{isEn ? 'Directions' : 'Chỉ Đường'}</span>
              </Link>
            </div>
          </div>
        </section>
        <FooterSection />
      </main>
    </>
  );
}
