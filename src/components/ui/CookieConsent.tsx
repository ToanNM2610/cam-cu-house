'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Cookie, Check } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useApp } from '@/context/AppContext';

export default function CookieConsent() {
  const pathname = usePathname();
  const { language } = useApp();
  const isEn = language === 'en';
  const [visible, setVisible] = useState(false);
  const [isAdminHost, setIsAdminHost] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isAdm =
      window.location.hostname.startsWith('admin.') ||
      window.location.hostname === 'admin.camcuhouse.online' ||
      window.location.host.startsWith('admin.') ||
      window.location.pathname.startsWith('/admin') ||
      Boolean(pathname?.startsWith('/admin'));

    setIsAdminHost(isAdm);
    if (isAdm) return;

    try {
      const consent = localStorage.getItem('camcu_cookie_consent');
      if (!consent) {
        const timer = setTimeout(() => {
          setVisible(true);
        }, 900);
        return () => clearTimeout(timer);
      }
    } catch {
      // ignore storage access issues
    }
  }, [pathname]);

  const dispatchConsentChange = (status: 'granted' | 'denied') => {
    try {
      localStorage.setItem('camcu_cookie_consent', status);
      document.cookie = `camcu_cookie_consent=${status}; path=/; max-age=31536000; SameSite=Lax`;
      window.dispatchEvent(
        new CustomEvent('camcu-cookie-consent-changed', { detail: { status } })
      );
      window.dispatchEvent(
        new CustomEvent('camcu_cookie_consent_updated', { detail: { status } })
      );
    } catch {
      // ignore
    }
    setVisible(false);
  };

  if (!visible || isAdminHost || pathname?.startsWith('/admin')) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label={isEn ? 'Cookie consent notice' : 'Thông báo chấp thuận cookie'}
      className="fixed bottom-[76px] left-3 right-[76px] sm:left-6 sm:right-auto sm:max-w-md lg:bottom-6 z-[70] p-4 sm:p-5 rounded-2xl bg-[#0F1713] border border-[#FAF6EE]/25 text-[#F4EEE2] shadow-2xl flex flex-col gap-3.5"
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-full bg-[#1F3A2A] border border-[#9DC183]/40 text-[#9DC183] flex items-center justify-center shrink-0 mt-0.5">
          <Cookie className="w-4 h-4" />
        </div>
        <div className="flex-1 text-sm leading-relaxed text-[#F4EEE2]">
          <span className="font-semibold text-white block mb-0.5">
            {isEn ? 'Privacy & Cookie Notice (Decree 13/2023)' : 'Quyền Riêng Tư & Cookie (NĐ 13/2023)'}
          </span>
          <p className="text-sm text-[#F4EEE2]/90">
            {isEn
              ? 'We only enable analytics cookies (GA4/Pixel) after your consent to protect your personal data.'
              : 'Chúng tôi chỉ bật cookie thống kê ẩn danh (GA4/Pixel) khi bạn đồng ý, tuân thủ NĐ 13/2023.'}{' '}
            <Link
              href={isEn ? '/en/phap-ly/chinh-sach-bao-mat' : '/phap-ly/chinh-sach-bao-mat'}
              className="underline text-[#9DC183] hover:text-white font-medium"
            >
              {isEn ? 'Privacy Policy' : 'Chính sách bảo mật'}
            </Link>
          </p>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => dispatchConsentChange('denied')}
          className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold text-[#F4EEE2] bg-white/10 hover:bg-white/20 border border-[#FAF6EE]/25 transition-colors cursor-pointer"
        >
          {isEn ? 'Decline' : 'Từ chối'}
        </button>
        <button
          type="button"
          onClick={() => dispatchConsentChange('granted')}
          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-xl bg-[#2E5A3C] hover:bg-[#23472F] text-white text-sm font-bold transition-colors shadow-md cursor-pointer"
        >
          <Check className="w-4 h-4" />
          <span>{isEn ? 'Accept' : 'Đồng ý'}</span>
        </button>
      </div>
    </div>
  );
}
