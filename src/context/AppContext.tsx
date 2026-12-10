'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { DatabaseSchema, SpatialPlate, SiteContent, GuestComment } from '@/types';
import { initialDbData } from '@/lib/seedData';

export type Language = 'vi' | 'en';
export type Theme = 'light' | 'dark';

export interface CartSelectedOption {
  groupId?: string;
  labelVi: string;
  labelEn?: string;
  priceDelta?: number;
}

export interface CartItem {
  key: string; // `${menuItemId}::${variantName || ''}::${serializedOptions}`
  menuItemId: string;
  variantId?: string;
  nameVi: string;
  nameEn?: string;
  variantName?: string;
  selectedOptions?: CartSelectedOption[];
  unitPrice: number;
  quantity: number;
}

function serializeSelectedOptions(options?: CartSelectedOption[]): string {
  if (!Array.isArray(options) || options.length === 0) return '';
  return [...options]
    .map(
      (o) =>
        `${(o.groupId || '').trim()}::${(o.labelVi || '').trim().toLowerCase()}::${Math.round(
          Number(o.priceDelta) || 0
        )}`
    )
    .sort()
    .join('|');
}

function buildCartItemKey(
  menuItemId: string,
  variantName?: string,
  selectedOptions?: CartSelectedOption[]
): string {
  const base = `${menuItemId}::${(variantName || '').trim()}`;
  const optSig = serializeSelectedOptions(selectedOptions);
  return optSig ? `${base}::${optSig}` : base;
}

interface AppContextType {
  data: DatabaseSchema;
  content: SiteContent;
  isLoading: boolean;
  refreshData: () => Promise<void>;

  // Shared Guest Comments (single deduplicated fetch across storefront)
  comments: GuestComment[];
  commentsLoading: boolean;
  commentsConnected: boolean;
  refreshComments: () => Promise<void>;

  // Cart State (persisted in localStorage, only surfaced when commerceEnabled=true)
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  addToCart: (item: Omit<CartItem, 'key' | 'quantity'>, qty?: number) => void;
  updateCartQty: (key: string, quantity: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;

  // Bilingual Engine
  language: Language;
  setLanguage: (lang: Language) => void;

  // Daylight / Evening Theme Engine
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;

  // Motion & Page Transitions
  enableAnimations: boolean;
  motionIntensity: 'OFF' | 'SUBTLE' | 'VIVID';

  // Gallery Lightbox
  activeLightboxPlate: SpatialPlate | null;
  openLightbox: (plate: SpatialPlate) => void;
  closeLightbox: () => void;
}

const AppContext = createContext<AppContextType | null>(null);

function isTooBrightForWhiteText(hex: string): boolean {
  const clean = hex.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return false;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const lum = 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
  return lum > 0.175;
}

export function AppProvider({
  children,
  initialLanguage = 'vi',
}: {
  children: React.ReactNode;
  initialLanguage?: Language;
}) {
  const [data, setData] = useState<DatabaseSchema>(initialDbData);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [comments, setComments] = useState<GuestComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState<boolean>(true);
  const [commentsConnected, setCommentsConnected] = useState<boolean>(true);

  // Language & Theme State
  const [language, setLanguageState] = useState<Language>(initialLanguage);
  const [theme, setThemeState] = useState<Theme>('light');

  // Lightbox modal state
  const [activeLightboxPlate, setActiveLightboxPlate] = useState<SpatialPlate | null>(null);

  // Cart state persisted in localStorage
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('camcu_cart_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setCart(parsed.filter((x) => x && typeof x.menuItemId === 'string' && Number(x.quantity) > 0));
        }
      }
    } catch {
      // ignore storage errors
    } finally {
      setCartHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!cartHydrated) return;
    try {
      localStorage.setItem('camcu_cart_v1', JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart, cartHydrated]);

  const addToCart = useCallback((item: Omit<CartItem, 'key' | 'quantity'>, qty = 1) => {
    const safeQty = Math.max(1, Math.min(50, Math.round(qty) || 1));
    const normalizedOptions = Array.isArray(item.selectedOptions) && item.selectedOptions.length > 0
      ? item.selectedOptions
          .filter((o) => o && typeof o.labelVi === 'string' && o.labelVi.trim().length > 0)
          .map((o) => ({
            ...(o.groupId ? { groupId: o.groupId } : {}),
            labelVi: o.labelVi.trim(),
            ...(o.labelEn ? { labelEn: o.labelEn.trim() } : {}),
            ...(typeof o.priceDelta === 'number' ? { priceDelta: Math.max(0, Math.round(o.priceDelta)) } : {}),
          }))
      : undefined;
    const key = buildCartItemKey(item.menuItemId, item.variantName, normalizedOptions);
    setCart((prev) => {
      const existing = prev.find((c) => c.key === key);
      if (existing) {
        return prev.map((c) =>
          c.key === key ? { ...c, quantity: Math.min(50, c.quantity + safeQty) } : c
        );
      }
      return [...prev, { ...item, selectedOptions: normalizedOptions, key, quantity: safeQty }];
    });
  }, []);

  const updateCartQty = useCallback((key: string, quantity: number) => {
    const nextQty = Math.round(Number(quantity) || 0);
    setCart((prev) => {
      if (nextQty <= 0) return prev.filter((c) => c.key !== key);
      return prev.map((c) => (c.key === key ? { ...c, quantity: Math.min(50, nextQty) } : c));
    });
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((c) => c.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  // URL / Server x-locale (initialLanguage) takes precedence over stale localStorage on initial load
  useEffect(() => {
    try {
      const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';
      const urlIsEn = currentPath === '/en' || currentPath.startsWith('/en/');
      const resolvedLang: Language = urlIsEn ? 'en' : initialLanguage;

      setLanguageState(resolvedLang);
      localStorage.setItem('camcu_language', resolvedLang);
      localStorage.setItem('camcu_locale', resolvedLang);
      document.cookie = `NEXT_LOCALE=${resolvedLang}; path=/; max-age=31536000; SameSite=Lax`;
      document.cookie = `camcu_locale=${resolvedLang}; path=/; max-age=31536000; SameSite=Lax`;
      document.documentElement.lang = resolvedLang;
    } catch {
      // LocalStorage not available or SSR
    }
  }, [initialLanguage]);

  // Initialize Theme from localStorage / DB settings
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('camcu_theme') as Theme | null;
      if (savedTheme === 'light' || savedTheme === 'dark') {
        setThemeState(savedTheme);
      } else if (data.settings.defaultTheme === 'dark') {
        setThemeState('dark');
      } else if (data.settings.defaultTheme === 'auto') {
        const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        setThemeState(prefersDark ? 'dark' : 'light');
      } else {
        setThemeState('light');
      }
    } catch {
      // LocalStorage not available or SSR
    }
  }, [data.settings.defaultTheme]);

  // Apply Theme & Font attributes & dynamic custom properties to DOM (enforcing >= 4.5:1 button contrast)
  useEffect(() => {
    try {
      const root = document.documentElement;
      root.setAttribute('data-theme', theme);
      root.classList.toggle('dark', theme === 'dark');
      root.setAttribute('data-font', data.settings.fontPreset || 'sans-be-vietnam');
      root.lang = language;

      if (theme === 'light') {
        const bg = data.settings.lightBgHex || '#F6F3EC';
        const rawAccent = data.settings.lightAccentHex || '#233B2D';
        const accent = isTooBrightForWhiteText(rawAccent) ? '#233B2D' : rawAccent;
        root.style.setProperty('--bg-paper', bg);
        root.style.setProperty('--accent-botanical', accent);
      } else {
        const bg = data.settings.darkBgHex || '#131613';
        const rawAccent = data.settings.darkAccentHex || '#3A5E49';
        const accent = isTooBrightForWhiteText(rawAccent) ? '#3A5E49' : rawAccent;
        root.style.setProperty('--bg-paper', bg);
        root.style.setProperty('--accent-botanical', accent);
      }
    } catch {
      // SSR
    }
  }, [
    theme,
    language,
    data.settings.fontPreset,
    data.settings.lightBgHex,
    data.settings.lightAccentHex,
    data.settings.darkBgHex,
    data.settings.darkAccentHex,
  ]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem('camcu_language', lang);
      localStorage.setItem('camcu_locale', lang);
      document.cookie = `NEXT_LOCALE=${lang}; path=/; max-age=31536000; SameSite=Lax`;
      document.cookie = `camcu_locale=${lang}; path=/; max-age=31536000; SameSite=Lax`;
      document.documentElement.lang = lang;
    } catch {
      // ignore
    }
  };

  const setTheme = (t: Theme) => {
    setThemeState(t);
    try {
      localStorage.setItem('camcu_theme', t);
      document.documentElement.setAttribute('data-theme', t);
    } catch {
      // ignore
    }
  };

  const toggleTheme = () => {
    const nextTheme: Theme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
  };

  // Fetch / Sync Data (hydrates both storefront & /admin from live PostgreSQL)
  const isAdminRoute = () => {
    if (typeof window === 'undefined') return false;
    return (
      window.location.pathname.startsWith('/admin') ||
      window.location.hostname.startsWith('admin.') ||
      window.location.host.startsWith('admin.')
    );
  };

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap', { cache: 'no-store' });
      if (res.ok) {
        const freshData: DatabaseSchema = await res.json();
        setData(freshData);
      }
    } catch (err) {
      console.error('Error polling /api/bootstrap:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchComments = useCallback(async () => {
    if (isAdminRoute()) {
      setCommentsLoading(false);
      return;
    }
    try {
      const res = await fetch('/api/comments', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        const list: GuestComment[] = Array.isArray(json) ? json : json.data || [];
        setComments(list);
        setCommentsConnected(json?.dbConnected !== false);
      } else {
        setCommentsConnected(false);
      }
    } catch {
      setCommentsConnected(false);
    } finally {
      setCommentsLoading(false);
    }
  }, []);

  // Real-time BroadcastChannel + tab focus sync + single initial fetch on mount
  useEffect(() => {
    fetchData();
    fetchComments();

    let lastRefreshAt = Date.now();
    const handleVisibilityOrFocus = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastRefreshAt < 4000) return;
      lastRefreshAt = now;
      fetchData();
      if (!isAdminRoute()) fetchComments();
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityOrFocus);
      window.addEventListener('focus', handleVisibilityOrFocus);
    }

    let channel: BroadcastChannel | null = null;
    if (!isAdminRoute() && typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        channel = new BroadcastChannel('camcu_cms_sync');
        channel.onmessage = (event) => {
          if (
            event.data?.type === 'CMS_UPDATED' ||
            event.data?.type === 'settings' ||
            event.data === 'sync' ||
            event.data?.action
          ) {
            lastRefreshAt = Date.now();
            fetchData();
            fetchComments();
          }
        };
      } catch (err) {
        console.warn('BroadcastChannel sync init:', err);
      }
    }

    return () => {
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
        window.removeEventListener('focus', handleVisibilityOrFocus);
      }
      if (channel) {
        channel.close();
      }
    };
  }, [fetchData, fetchComments]);

  const openLightbox = (plate: SpatialPlate) => setActiveLightboxPlate(plate);
  const closeLightbox = () => setActiveLightboxPlate(null);

  const motionIntensity = ((data.settings.motionIntensity as 'OFF' | 'SUBTLE' | 'VIVID') || 'VIVID');
  const enableAnimations = data.settings.enableAnimations !== false && motionIntensity !== 'OFF';

  return (
    <AppContext.Provider
      value={{
        data,
        content: data.content,
        isLoading,
        refreshData: fetchData,
        comments,
        commentsLoading,
        commentsConnected,
        refreshComments: fetchComments,
        cart,
        cartCount,
        cartSubtotal,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        isCartOpen,
        openCart,
        closeCart,
        language,
        setLanguage,
        theme,
        setTheme,
        toggleTheme,
        enableAnimations,
        motionIntensity,
        activeLightboxPlate,
        openLightbox,
        closeLightbox,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
