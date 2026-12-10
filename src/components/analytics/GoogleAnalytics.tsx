'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

interface GoogleAnalyticsProps {
  gaId?: string;
  gtmId?: string;
}

function isAdminContext(): boolean {
  if (typeof window === 'undefined') return true;
  return (
    window.location.pathname.startsWith('/admin') ||
    window.location.hostname.startsWith('admin.') ||
    window.location.host.startsWith('admin.')
  );
}

export default function GoogleAnalytics({ gaId, gtmId }: GoogleAnalyticsProps) {
  const pathname = usePathname();
  const [hasConsent, setHasConsent] = useState(false);
  const initializedRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || isAdminContext()) return;

    const syncConsent = () => {
      try {
        setHasConsent(localStorage.getItem('camcu_cookie_consent') === 'granted');
      } catch {
        setHasConsent(false);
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

  // Dynamically load GTM / GA4 ONLY after explicit cookie consent === 'granted'
  useEffect(() => {
    if (!hasConsent || typeof window === 'undefined' || isAdminContext()) return;

    const rawGtm = (gtmId || '').trim();
    const rawGa = (gaId || '').trim();
    const resolvedGtm = /^GTM-[A-Z0-9]+$/i.test(rawGtm)
      ? rawGtm
      : /^GTM-[A-Z0-9]+$/i.test(rawGa)
      ? rawGa
      : '';
    const resolvedGa4 = /^G-[A-Z0-9]+$/i.test(rawGa) ? rawGa : '';

    const w = window as any;

    if (resolvedGtm && initializedRef.current !== resolvedGtm) {
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });

      if (!document.getElementById('camcu-gtm-js')) {
        const script = document.createElement('script');
        script.id = 'camcu-gtm-js';
        script.async = true;
        script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(resolvedGtm)}`;
        document.head.appendChild(script);
      }
      initializedRef.current = resolvedGtm;
      return;
    }

    if (resolvedGa4 && initializedRef.current !== resolvedGa4) {
      w.dataLayer = w.dataLayer || [];
      if (typeof w.gtag !== 'function') {
        w.gtag = function gtag() {
          // eslint-disable-next-line prefer-rest-params
          w.dataLayer.push(arguments);
        };
      }
      w.gtag('js', new Date());
      w.gtag('config', resolvedGa4, {
        page_path: pathname,
        page_location: window.location.href,
        page_title: document.title,
        anonymize_ip: true,
        send_page_view: true,
      });

      if (!document.getElementById('camcu-ga4-js')) {
        const script = document.createElement('script');
        script.id = 'camcu-ga4-js';
        script.async = true;
        script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(resolvedGa4)}`;
        document.head.appendChild(script);
      }
      initializedRef.current = resolvedGa4;
    }
  }, [hasConsent, gaId, gtmId, pathname]);

  // Track SPA route changes only when consent is granted
  useEffect(() => {
    if (!hasConsent || typeof window === 'undefined' || isAdminContext()) return;

    const rawGtm = (gtmId || '').trim();
    const rawGa = (gaId || '').trim();
    const targetId = /^G-[A-Z0-9]+$/i.test(rawGa) ? rawGa : '';
    const w = window as any;

    if (typeof w.gtag === 'function') {
      if (targetId) {
        w.gtag('config', targetId, {
          page_path: pathname,
          page_location: window.location.href,
          page_title: document.title,
          anonymize_ip: true,
          send_page_view: true,
        });
      } else {
        w.gtag('event', 'page_view', {
          page_path: pathname,
          page_location: window.location.href,
          page_title: document.title,
        });
      }
    } else if (/^GTM-[A-Z0-9]+$/i.test(rawGtm) && Array.isArray(w.dataLayer)) {
      w.dataLayer.push({
        event: 'page_view',
        page_path: pathname,
        page_location: window.location.href,
        page_title: document.title,
      });
    }
  }, [pathname, hasConsent, gaId, gtmId]);

  return null;
}
