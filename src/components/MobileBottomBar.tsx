"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { PhoneCall, Navigation, MessageCircle } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { trackEvent } from "@/lib/analytics";

/**
 * Thanh liên hệ cố định (mobile) - Section 7.4:
 * Gọi · Zalo · Chỉ đường, cao 56px, an toàn vùng tai thỏ
 */
export default function MobileBottomBar() {
  const pathname = usePathname();
  const { data, language } = useApp();
  const isEn = language === "en";
  const s = data.settings;

  const [isAdminHost, setIsAdminHost] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isAdm =
        window.location.hostname.startsWith('admin.') ||
        window.location.hostname === 'admin.camcuhouse.online' ||
        window.location.host.startsWith('admin.');
      if (isAdm) {
        setIsAdminHost(true);
      }
    }
  }, []);

  if (pathname?.startsWith('/admin') || isAdminHost) {
    return null;
  }

  const hotline = (s.hotlineNumber || s.quickChatPhone || '0382851688').replace(/\s+/g, '');
  const zaloUrl = s.zaloUrl || `https://zalo.me/${hotline}`;
  const mapsUrl = s.links?.googleMaps || 'https://maps.app.goo.gl/G6aP51qJ6aDabp676';

  return (
    <aside
      aria-label={isEn ? "Quick contact bar" : "Thanh liên hệ nhanh"}
      className="fixed bottom-0 left-0 right-0 z-50 lg:hidden bg-paper border-t border-forest-200 dark:border-forest-700 px-3 py-2 shadow-2xl pb-[calc(env(safe-area-inset-bottom,0px)+8px)] transition-colors"
    >
      <div className="max-w-md mx-auto grid grid-cols-3 gap-2 h-[44px]">
        {/* Nút 1: Gọi Hotline */}
        <a
          href={`tel:${hotline}`}
          onClick={() => trackEvent("click_call")}
          className="flex items-center justify-center gap-1.5 rounded-lg bg-accent-botanical text-white shadow-sm text-center font-bold text-xs font-mono uppercase min-h-[42px] active:scale-95 transition-transform"
          aria-label={isEn ? "Call hotline now" : "Gọi ngay hotline"}
        >
          <PhoneCall className="w-3.5 h-3.5 shrink-0" />
          <span>{isEn ? "CALL" : "GỌI NGAY"}</span>
        </a>

        {/* Nút 2: Nhắn Zalo */}
        <a
          href={zaloUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent("click_zalo")}
          className="flex items-center justify-center gap-1.5 rounded-lg bg-white dark:bg-forest-900 hover:border-accent-botanical text-ink-primary border border-forest-200 dark:border-forest-700 text-center font-bold text-xs font-mono uppercase min-h-[42px] active:scale-95 transition-transform"
          aria-label={isEn ? "Chat via Zalo" : "Nhắn qua Zalo"}
        >
          <MessageCircle className="w-3.5 h-3.5 text-accent-botanical dark:text-emerald-300 shrink-0" />
          <span>ZALO</span>
        </a>

        {/* Nút 3: Chỉ đường Google Maps */}
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent("click_directions")}
          className="flex items-center justify-center gap-1.5 rounded-lg bg-white dark:bg-forest-900 hover:border-accent-botanical text-ink-primary border border-forest-200 dark:border-forest-700 text-center font-bold text-xs font-mono uppercase min-h-[42px] active:scale-95 transition-transform"
          aria-label={isEn ? "Google Maps directions" : "Chỉ đường Google Maps"}
        >
          <Navigation className="w-3.5 h-3.5 text-accent-earth shrink-0" />
          <span>{isEn ? "MAPS" : "CHỈ ĐƯỜNG"}</span>
        </a>
      </div>
    </aside>
  );
}
