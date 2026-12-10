'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Navbar from '@/components/common/Navbar';
import AnnouncementBar from '@/components/home/AnnouncementBar';
import CinematicIntro8K from '@/components/motion/CinematicIntro8K';
import GalleryLightboxModal from '@/components/modals/GalleryLightboxModal';
import QuickSupportWidget from '@/components/common/QuickSupportWidget';
import MobileBottomBar from '@/components/MobileBottomBar';
import GoogleAnalytics from '@/components/analytics/GoogleAnalytics';
import CookieConsent from '@/components/ui/CookieConsent';
import CartDrawer from '@/components/commerce/CartDrawer';
import { useApp } from '@/context/AppContext';

/**
 * StorefrontShell
 * Strictly isolates storefront interactive elements from the /admin management console
 * and admin.camcuhouse.online subdomain.
 */
export default function StorefrontShell({ children }: { children: React.ReactNode }) {
  const { data } = useApp();
  const pathname = usePathname();
  const [isAdminHost, setIsAdminHost] = useState<boolean>(false);
  const [cookieConsentGranted, setCookieConsentGranted] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isAdm =
        window.location.hostname.startsWith('admin.') ||
        window.location.hostname === 'admin.camcuhouse.online' ||
        window.location.host.startsWith('admin.') ||
        window.location.pathname.startsWith('/admin') ||
        pathname?.startsWith('/admin');
      setIsAdminHost(Boolean(isAdm));
    }
  }, [pathname]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncConsent = () => {
      try {
        setCookieConsentGranted(localStorage.getItem('camcu_cookie_consent') === 'granted');
      } catch {
        setCookieConsentGranted(false);
      }
    };
    syncConsent();

    window.addEventListener('camcu-cookie-consent-changed', syncConsent);
    window.addEventListener('camcu_cookie_consent_updated', syncConsent);
    window.addEventListener('storage', syncConsent);

    return () => {
      window.removeEventListener('camcu-cookie-consent-changed', syncConsent);
      window.removeEventListener('camcu_cookie_consent_updated', syncConsent);
      window.removeEventListener('storage', syncConsent);
    };
  }, []);

  // Wire Meta (Facebook) Pixel & TikTok Pixel ONLY when user granted cookie consent AND IDs are configured
  const fbPixelId = (data?.settings?.facebookPixelId || '').trim();
  const ttPixelId = (data?.settings?.tiktokPixelId || '').trim();

  useEffect(() => {
    if (!cookieConsentGranted) return;
    if (typeof window === 'undefined' || pathname?.startsWith('/admin') || isAdminHost) return;
    if (!/^\d{5,30}$/.test(fbPixelId)) return;

    const w = window as any;
    if (!w.fbq) {
      const n: any = function (...args: any[]) {
        if (n.callMethod) {
          n.callMethod.apply(n, args);
        } else {
          n.queue.push(args);
        }
      };
      if (!w._fbq) w._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = '2.0';
      n.queue = [];
      w.fbq = n;

      if (!document.getElementById('camcu-fb-pixel-js')) {
        const script = document.createElement('script');
        script.id = 'camcu-fb-pixel-js';
        script.async = true;
        script.src = 'https://connect.facebook.net/en_US/fbevents.js';
        document.head.appendChild(script);
      }
      w.fbq('init', fbPixelId);
    }
    w.fbq('track', 'PageView');
  }, [cookieConsentGranted, fbPixelId, pathname, isAdminHost]);

  useEffect(() => {
    if (!cookieConsentGranted) return;
    if (typeof window === 'undefined' || pathname?.startsWith('/admin') || isAdminHost) return;
    if (!/^[A-Za-z0-9_-]{5,40}$/.test(ttPixelId)) return;

    const w = window as any;
    if (!w.ttq) {
      w.TiktokAnalyticsObject = 'ttq';
      const ttq: any = (w.ttq = w.ttq || []);
      ttq.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie'];
      ttq.setAndDefer = function (t: any, e: string) {
        t[e] = function (...args: any[]) {
          t.push([e, ...args]);
        };
      };
      for (let i = 0; i < ttq.methods.length; i++) {
        ttq.setAndDefer(ttq, ttq.methods[i]);
      }
      ttq.instance = function (t: string) {
        const e = ttq._i[t] || [];
        for (let n = 0; n < ttq.methods.length; n++) {
          ttq.setAndDefer(e, ttq.methods[n]);
        }
        return e;
      };
      ttq.load = function (e: string, n?: any) {
        const i = 'https://analytics.tiktok.com/i18n/pixel/events.js';
        ttq._i = ttq._i || {};
        ttq._i[e] = [];
        ttq._i[e]._u = i;
        ttq._t = ttq._t || {};
        ttq._t[e] = +new Date();
        ttq._o = ttq._o || {};
        ttq._o[e] = n || {};
        if (!document.getElementById('camcu-tt-pixel-js')) {
          const o = document.createElement('script');
          o.id = 'camcu-tt-pixel-js';
          o.type = 'text/javascript';
          o.async = true;
          o.src = `${i}?sdkid=${encodeURIComponent(e)}&lib=ttq`;
          document.head.appendChild(o);
        }
      };
      ttq.load(ttPixelId);
    }
    w.ttq.page();
  }, [cookieConsentGranted, ttPixelId, pathname, isAdminHost]);

  if (pathname?.startsWith('/admin') || isAdminHost) {
    return <>{children}</>;
  }

  return (
    <>
      {/* Cookie-gated Google Analytics / Tag Manager */}
      <GoogleAnalytics
        gaId={data?.settings?.gaMeasurementId}
        gtmId={data?.settings?.gtmContainerId}
      />
      {/* Subtle tactile organic paper-grain overlay */}
      <div aria-hidden="true" className="terroir-grain-overlay fixed inset-0 z-[5] pointer-events-none" />
      {/* 120Hz/120fps 8K Cinematic Intro Preloader Overlay (Storefront Home Only) */}
      <Suspense fallback={null}>
        <CinematicIntro8K />
      </Suspense>
      <Navbar />
      {/* Compensate for desktop Topbar (32px) + main header (68px) = 100px vs pages' built-in pt-[72px] */}
      <div className="lg:pt-[28px] bg-paper">
        <AnnouncementBar />
        {children}
      </div>
      {/* Global Interactive Modals, Cart Drawer, Cookie Consent & Quick Chat */}
      <GalleryLightboxModal />
      <CartDrawer />
      <CookieConsent />
      <QuickSupportWidget />
      <MobileBottomBar />
    </>
  );
}
