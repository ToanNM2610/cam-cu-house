'use client';

import React, { useState, useEffect } from 'react';
import { Bell, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export default function AnnouncementBar() {
  const { data, language } = useApp();
  const isEn = language === 'en';
  const [dismissed, setDismissed] = useState(false);

  const rawText = isEn
    ? (data?.settings?.announcementEn || data?.settings?.announcement || '').trim()
    : (data?.settings?.announcement || '').trim();

  useEffect(() => {
    try {
      if (sessionStorage.getItem('camcu_announcement_dismissed') === rawText && rawText) {
        setDismissed(true);
      } else {
        setDismissed(false);
      }
    } catch {
      // ignore
    }
  }, [rawText]);

  if (!rawText || dismissed) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem('camcu_announcement_dismissed', rawText);
    } catch {
      // ignore
    }
  };

  return (
    <div className="pt-[72px] w-full">
      <div
        role="region"
        aria-label={isEn ? 'Store Announcement' : 'Thông báo khẩn của quán'}
        className="w-full bg-[#233B2D] dark:bg-[#1C211D] border-b border-white/15 text-[#F6F3EC] py-2.5 px-4"
      >
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="px-2 py-0.5 rounded bg-[#9E472A] dark:bg-[#C96A47] text-white text-xs font-mono font-bold uppercase tracking-wider shrink-0 inline-flex items-center gap-1">
              <Bell className="w-3 h-3" />
              <span>{isEn ? 'NOTICE' : 'THÔNG BÁO'}</span>
            </span>
            <p className="text-sm font-sans font-medium truncate text-[#F6F3EC]">{rawText}</p>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label={isEn ? 'Dismiss announcement' : 'Đóng thông báo'}
            className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-[#F6F3EC] flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
