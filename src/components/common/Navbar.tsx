'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Menu,
  X,
  Phone,
  Sun,
  Moon,
  Search,
  ShoppingBag,
  User,
  Clock,
  Mail,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useApp } from '@/context/AppContext';
import { SPRING_PILL_TRANSITION } from '@/components/motion/EditorialMotion';
import GlobalSearchModal from '@/components/common/GlobalSearchModal';
import OpenStatusBadge from '@/components/common/OpenStatusBadge';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { language, setLanguage, theme, toggleTheme, content, data, cartCount, openCart } = useApp();
  const commerceEnabled = Boolean(
    data.commerceSettings?.commerceEnabled ?? data.settings?.commerceEnabled ?? false
  );
  const enableCustomerPortal = Boolean(
    data.commerceSettings?.enableCustomerPortal ?? data.settings?.enableCustomerPortal ?? false
  );
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Close mobile drawer on Escape
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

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

  // Do not render customer navbar inside admin console or on admin subdomain
  if (pathname?.startsWith('/admin') || isAdminHost) {
    return null;
  }

  const isEn = language === 'en';
  const checkoutHref = isEn ? '/en/checkout' : '/thanh-toan';
  const accountHref = isEn ? '/en/account' : '/tai-khoan';
  const s = data.settings;
  const contactEmail = s?.email || 'thuynhu8788@gmail.com';
  const fbUrl = s?.links?.facebook || 'https://www.facebook.com/share/1DVLMySW8H/';
  const ttUrl =
    s?.links?.tiktok ||
    'https://www.tiktok.com/@camcuhousedaknong?is_from_webapp=1&sender_device=pc';
  const ytUrl = s?.links?.youtube || 'https://www.youtube.com/@Cam_Cu_House';

  const switchLanguage = (targetLang: 'vi' | 'en') => {
    if (targetLang === language) return;
    setLanguage(targetLang);
    const curr = pathname || '/';
    if (targetLang === 'en') {
      if (curr === '/' || curr === '') {
        router.push('/en');
      } else if (curr === '/gioi-thieu') {
        router.push('/en/about');
      } else if (curr === '/khong-gian') {
        router.push('/en/space');
      } else if (curr === '/thuc-don') {
        router.push('/en/menu');
      } else if (curr.startsWith('/thuc-don/')) {
        router.push(`/en/menu${curr.slice('/thuc-don'.length)}`);
      } else if (curr === '/tim-kiem') {
        router.push('/en/search');
      } else if (curr === '/khach-hang') {
        router.push('/en/reviews');
      } else if (curr === '/tin-tuc' || curr === '/su-kien') {
        router.push('/en/news');
      } else if (curr.startsWith('/tin-tuc/')) {
        router.push(`/en/news${curr.slice('/tin-tuc'.length)}`);
      } else if (curr === '/lien-he') {
        router.push('/en/contact');
      } else if (curr === '/thanh-toan') {
        router.push('/en/checkout');
      } else if (curr === '/tai-khoan') {
        router.push('/en/account');
      } else if (curr.startsWith('/phap-ly/')) {
        router.push(`/en${curr}`);
      } else if (!curr.startsWith('/en')) {
        router.push(`/en${curr}`);
      }
    } else {
      if (curr === '/en' || curr === '/en/') {
        router.push('/');
      } else if (curr === '/en/about' || curr === '/about') {
        router.push('/gioi-thieu');
      } else if (curr === '/en/space' || curr === '/space') {
        router.push('/khong-gian');
      } else if (curr === '/en/menu' || curr === '/menu') {
        router.push('/thuc-don');
      } else if (curr.startsWith('/en/menu/')) {
        router.push(`/thuc-don${curr.slice('/en/menu'.length)}`);
      } else if (curr === '/en/search' || curr === '/search') {
        router.push('/tim-kiem');
      } else if (curr === '/en/reviews' || curr === '/reviews') {
        router.push('/khach-hang');
      } else if (
        curr === '/en/news' ||
        curr === '/en/events' ||
        curr === '/news' ||
        curr === '/events'
      ) {
        router.push('/su-kien');
      } else if (curr.startsWith('/en/news/')) {
        router.push(`/tin-tuc${curr.slice('/en/news'.length)}`);
      } else if (curr === '/en/contact' || curr === '/contact') {
        router.push('/lien-he');
      } else if (curr === '/en/checkout' || curr === '/checkout') {
        router.push('/thanh-toan');
      } else if (curr === '/en/account' || curr === '/account') {
        router.push('/tai-khoan');
      } else if (curr.startsWith('/en/phap-ly/')) {
        router.push(curr.replace(/^\/en/, ''));
      } else if (curr.startsWith('/en/')) {
        router.push(curr.replace(/^\/en/, '') || '/');
      }
    }
  };

  const rawNavLinks = isEn
    ? [
        { label: 'Home', href: '/en' },
        { label: 'About Us', href: '/en/about', pageKey: 'about' },
        { label: 'Sanctuary', href: '/en/space', pageKey: 'space' },
        { label: 'Menu', href: '/en/menu', pageKey: 'menu' },
        { label: 'Reviews', href: '/en/reviews', pageKey: 'reviews' },
        { label: 'News & FAQ', href: '/en/news', pageKey: 'news' },
        { label: 'Contact', href: '/en/contact', pageKey: 'contact' },
      ]
    : [
        { label: 'Trang chủ', href: '/' },
        { label: 'Giới thiệu', href: '/gioi-thieu', pageKey: 'about' },
        { label: 'Không gian', href: '/khong-gian', pageKey: 'space' },
        { label: 'Thực đơn', href: '/thuc-don', pageKey: 'menu' },
        { label: 'Khách hàng', href: '/khach-hang', pageKey: 'reviews' },
        { label: 'Tin tức & FAQ', href: '/su-kien', pageKey: 'news' },
        { label: 'Liên hệ', href: '/lien-he', pageKey: 'contact' },
      ];

  const navLinks = rawNavLinks.filter((link) => {
    if (!link.pageKey) return true;
    if (link.pageKey === 'about' && content?.showPageAbout === false) return false;
    if (link.pageKey === 'space' && content?.showPageSpace === false) return false;
    if (link.pageKey === 'menu' && content?.showPageMenu === false) return false;
    if (link.pageKey === 'reviews' && content?.showPageReviews === false) return false;
    if (link.pageKey === 'news' && content?.showPageNews === false) return false;
    if (link.pageKey === 'contact' && content?.showPageContact === false) return false;
    return true;
  });

  const isActiveLink = (href: string) => {
    if (href === '/' || href === '/en') {
      return pathname === '/' || pathname === '/en';
    }
    if (href === '/gioi-thieu' || href === '/en/about') {
      return pathname === '/gioi-thieu' || pathname === '/en/about' || pathname === '/about';
    }
    if (href === '/khong-gian' || href === '/en/space') {
      return pathname === '/khong-gian' || pathname === '/en/space' || pathname === '/space';
    }
    if (href === '/thuc-don' || href === '/en/menu') {
      return (
        pathname === '/thuc-don' ||
        pathname === '/en/menu' ||
        pathname === '/menu' ||
        Boolean(pathname?.startsWith('/thuc-don/')) ||
        Boolean(pathname?.startsWith('/en/menu/'))
      );
    }
    if (href === '/khach-hang' || href === '/en/reviews') {
      return pathname === '/khach-hang' || pathname === '/en/reviews' || pathname === '/reviews';
    }
    if (href === '/su-kien' || href === '/tin-tuc' || href === '/en/news') {
      return (
        pathname === '/su-kien' ||
        pathname === '/tin-tuc' ||
        pathname === '/en/news' ||
        pathname === '/en/events'
      );
    }
    if (href === '/lien-he' || href === '/en/contact') {
      return pathname === '/lien-he' || pathname === '/en/contact' || pathname === '/contact';
    }
    return pathname === href || pathname?.startsWith(href + '/');
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40">
        {/* Desktop Editorial Topbar (Flatsome-inspired, hidden on mobile/tablet < lg) */}
        <div className="hidden lg:flex h-8 bg-[#1E3126] dark:bg-[#0D110E] text-[#ECE7DF] text-xs border-b border-white/10">
          <div className="w-full max-w-[1440px] mx-auto px-5 lg:px-6 h-full flex items-center justify-between gap-4">
            {/* Topbar Left: Tagline + OpenStatusBadge */}
            <div className="flex items-center gap-3 min-w-0">
              <span className="font-serif italic tracking-wide text-[#ECE7DF] truncate">
                {isEn
                  ? 'A Peaceful Nook, Rich in Every Drop'
                  : 'Góc Nhỏ Bình Yên, Đậm Đà Từng Giọt'}
              </span>
              <span aria-hidden="true" className="text-white/30">
                |
              </span>
              <div className="shrink-0 scale-[0.86] origin-left">
                <OpenStatusBadge compact />
              </div>
            </div>

            {/* Topbar Right: Hotline, Hours, Email, Socials (Facebook, TikTok, YouTube only) */}
            <div className="flex items-center gap-3 shrink-0 whitespace-nowrap font-sans">
              <a
                href="tel:0382851688"
                className="inline-flex items-center gap-1.5 text-[#ECE7DF] hover:text-emerald-300 transition-colors font-mono font-semibold"
                title="Hotline: 038 285 1688"
              >
                <Phone className="w-3 h-3 text-emerald-300 shrink-0" />
                <span>038 285 1688</span>
              </a>
              <span aria-hidden="true" className="text-white/25">
                |
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#ECE7DF]">
                <Clock className="w-3 h-3 text-emerald-300 shrink-0" />
                <span>
                  {isEn
                    ? 'Mon–Thu: 07:00–18:00 · Fri–Sun: 07:00–22:00'
                    : 'T2–T5: 07:00–18:00 · T6–CN: 07:00–22:00'}
                </span>
              </span>
              <span aria-hidden="true" className="hidden xl:inline text-white/25">
                |
              </span>
              <a
                href={`mailto:${contactEmail}`}
                className="hidden xl:inline-flex items-center gap-1.5 text-[#ECE7DF] hover:text-emerald-300 transition-colors"
              >
                <Mail className="w-3 h-3 text-emerald-300 shrink-0" />
                <span>{contactEmail}</span>
              </a>
              <span aria-hidden="true" className="text-white/25">
                |
              </span>
              <div className="flex items-center gap-2 uppercase font-mono tracking-wider">
                {fbUrl && (
                  <a
                    href={fbUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#ECE7DF] hover:text-emerald-300 transition-colors"
                    aria-label="Facebook Cẩm Cù House"
                  >
                    FB
                  </a>
                )}
                {ttUrl && (
                  <a
                    href={ttUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#ECE7DF] hover:text-emerald-300 transition-colors"
                    aria-label="TikTok Cẩm Cù House"
                  >
                    TikTok
                  </a>
                )}
                {ytUrl && (
                  <a
                    href={ytUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#ECE7DF] hover:text-emerald-300 transition-colors"
                    aria-label="YouTube Cẩm Cù House"
                  >
                    YouTube
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Main Navbar Row (68px) */}
        <div
          className={`transition-all duration-200 h-[68px] flex items-center terroir-rule border-b ${
            scrolled
              ? 'bg-paper/90 backdrop-blur-md shadow-subtle'
              : 'bg-paper/95 backdrop-blur-sm'
          }`}
        >
          <div className="w-full max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 h-full flex items-center justify-between gap-2 xl:gap-4">
            {/* Zone 1: Brand Crest + Editorial Serif Wordmark */}
            <Link
              href={isEn ? '/en' : '/'}
              prefetch={true}
              className="flex items-center gap-2 sm:gap-2.5 group shrink-0 whitespace-nowrap"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/camcu-logo.png"
                alt="Cẩm Cù House"
                className="h-9 w-9 sm:h-10 sm:w-10 object-contain shrink-0 transition-transform duration-200 group-hover:scale-105"
              />
              <span className="font-serif text-lg sm:text-xl xl:text-2xl font-bold tracking-tight text-ink-primary whitespace-nowrap">
                CẨM CÙ <span className="font-normal italic text-accent-botanical">HOUSE</span>
              </span>
            </Link>

            {/* Zone 2: Navigation Links (Center, desktop xl+) */}
            <nav
              aria-label={isEn ? 'Primary Navigation' : 'Điều hướng chính'}
              className="hidden xl:flex items-center gap-3 2xl:gap-5 text-sm font-sans font-medium tracking-wide shrink-0 whitespace-nowrap"
            >
              {navLinks.map((link) => {
                const active = isActiveLink(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    prefetch={true}
                    className={`py-1 transition-colors relative whitespace-nowrap shrink-0 ${
                      active
                        ? 'text-accent-botanical font-bold'
                        : 'text-ink-muted hover:text-ink-primary'
                    }`}
                  >
                    <span className="whitespace-nowrap">{link.label}</span>
                    {active && (
                      <motion.span
                        layoutId="storefront-nav-indicator"
                        className="absolute -bottom-1 left-0 right-0 h-0.5 bg-accent-botanical rounded-full"
                        transition={SPRING_PILL_TRANSITION}
                      />
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Zone 3: Utility Controls (Right) */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 whitespace-nowrap">
              {/* Compact Global Search Button (sm+) */}
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="hidden sm:flex h-9 w-9 2xl:w-auto 2xl:px-3 justify-center rounded-full bg-moss-soft/90 border terroir-rule text-ink-primary hover:text-accent-botanical transition-all shadow-xs text-sm font-sans items-center gap-1.5 shrink-0 whitespace-nowrap"
                title={isEn ? 'Search (Ctrl + K)' : 'Tìm kiếm (Ctrl + K)'}
                aria-label={isEn ? 'Search' : 'Tìm kiếm'}
              >
                <Search className="w-4 h-4 text-accent-botanical shrink-0" />
                <span className="hidden 2xl:inline text-xs uppercase text-ink-muted font-mono whitespace-nowrap">
                  Ctrl K
                </span>
              </button>

              {/* Bilingual Switcher Pill (VI / EN) (sm+) */}
              <div className="relative hidden sm:flex h-9 items-center rounded-full bg-forest-100 dark:bg-forest-900 p-0.5 border border-forest-200 dark:border-forest-700 text-xs uppercase font-sans shadow-xs shrink-0 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => switchLanguage('vi')}
                  className={`relative z-10 px-2.5 py-1 rounded-full transition-colors whitespace-nowrap ${
                    language === 'vi'
                      ? 'text-white font-bold'
                      : 'text-ink-muted hover:text-ink-primary'
                  }`}
                  title="VI — Tiếng Việt"
                  aria-label="VI — Tiếng Việt"
                >
                  {language === 'vi' && (
                    <motion.span
                      layoutId="navbar-lang-pill"
                      className="absolute inset-0 rounded-full bg-accent-botanical shadow-xs -z-10"
                      transition={SPRING_PILL_TRANSITION}
                    />
                  )}
                  VI
                </button>
                <button
                  type="button"
                  onClick={() => switchLanguage('en')}
                  className={`relative z-10 px-2.5 py-1 rounded-full transition-colors whitespace-nowrap ${
                    language === 'en'
                      ? 'text-white font-bold'
                      : 'text-ink-muted hover:text-ink-primary'
                  }`}
                  title="EN — English"
                  aria-label="EN — English"
                >
                  {language === 'en' && (
                    <motion.span
                      layoutId="navbar-lang-pill"
                      className="absolute inset-0 rounded-full bg-accent-botanical shadow-xs -z-10"
                      transition={SPRING_PILL_TRANSITION}
                    />
                  )}
                  EN
                </button>
              </div>

              {/* Theme Switcher Button (Always visible) */}
              <button
                type="button"
                onClick={toggleTheme}
                className="h-9 w-9 flex items-center justify-center rounded-full bg-forest-100 dark:bg-forest-900 border border-forest-200 dark:border-forest-700 text-ink-primary hover:text-accent-botanical transition-all shadow-xs relative shrink-0 whitespace-nowrap"
                title={
                  theme === 'dark'
                    ? isEn
                      ? 'Switch to Light Mode'
                      : 'Chuyển sang chế độ Sáng'
                    : isEn
                      ? 'Switch to Dark Mode'
                      : 'Chuyển sang chế độ Tối'
                }
                aria-label={isEn ? 'Toggle Theme' : 'Đổi chế độ Sáng / Tối'}
              >
                <motion.div
                  key={theme}
                  initial={{ rotate: -30, opacity: 0.6, scale: 0.85 }}
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                >
                  {theme === 'dark' ? (
                    <Sun className="w-4 h-4 text-amber-400" />
                  ) : (
                    <Moon className="w-4 h-4 text-forest-700" />
                  )}
                </motion.div>
              </button>

              {/* Customer Account Button (md+ in bar, also inside mobile drawer) */}
              {enableCustomerPortal && (
                <Link
                  href={accountHref}
                  className="hidden md:flex h-9 w-9 items-center justify-center rounded-full bg-forest-100 dark:bg-forest-900 border border-forest-200 dark:border-forest-700 text-ink-primary hover:text-accent-botanical transition-colors shrink-0"
                  title={isEn ? 'Customer Account' : 'Tài khoản khách hàng'}
                  aria-label={isEn ? 'Customer Account' : 'Tài khoản khách hàng'}
                >
                  <User className="w-4 h-4" />
                </Link>
              )}

              {/* Prominent Cart Button (ALWAYS visible on BOTH Desktop AND Mobile 390px!) */}
              {commerceEnabled && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={openCart}
                    className="relative h-9 px-2.5 flex items-center justify-center gap-1.5 rounded-full bg-forest-100 dark:bg-forest-900 border border-forest-200 dark:border-forest-700 text-ink-primary hover:border-accent-botanical hover:text-accent-botanical transition-colors shrink-0 whitespace-nowrap text-xs uppercase font-mono font-bold shadow-xs"
                    title={isEn ? 'Open Cart Drawer' : 'Mở giỏ hàng'}
                    aria-label={
                      isEn ? `Open Cart (${cartCount} items)` : `Mở giỏ hàng (${cartCount} món)`
                    }
                  >
                    <ShoppingBag className="w-4 h-4 shrink-0" />
                    <span className="min-w-[20px] px-1.5 py-0.5 rounded-full bg-accent-botanical text-white text-xs uppercase leading-none font-bold text-center">
                      {cartCount}
                    </span>
                  </button>
                  <Link
                    href={checkoutHref}
                    className="hidden md:flex h-9 px-3 items-center justify-center rounded-full bg-accent-botanical text-white hover:opacity-90 transition-opacity shrink-0 whitespace-nowrap text-xs uppercase font-mono font-bold shadow-xs"
                    title={isEn ? 'Checkout' : 'Thanh toán'}
                    aria-label={isEn ? 'Order & Checkout' : 'Đặt món & Thanh toán'}
                  >
                    <span>{isEn ? 'Order' : 'Đặt món'}</span>
                  </Link>
                </div>
              )}

              {/* Compact Direct Hotline Button (Visible only on md..lg where Topbar is hidden) */}
              <a
                href="tel:0382851688"
                className="hidden md:flex lg:hidden h-9 px-2.5 items-center justify-center gap-1.5 rounded-full bg-forest-100 dark:bg-forest-900 border border-forest-200 dark:border-forest-700 text-accent-botanical hover:bg-forest-200 dark:hover:bg-forest-800 transition-colors shrink-0 whitespace-nowrap text-sm font-sans font-semibold shadow-xs"
                title="Hotline: 0382 851 688"
                aria-label="Hotline: 0382 851 688"
              >
                <Phone className="w-3.5 h-3.5 shrink-0" />
                <span>0382 851 688</span>
              </a>

              {/* Mobile Hamburger Drawer Button */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="h-9 w-9 flex items-center justify-center rounded-xl border border-forest-200 dark:border-forest-700 xl:hidden text-ink-primary bg-paper shadow-xs shrink-0 whitespace-nowrap"
                aria-label={mobileMenuOpen ? (isEn ? 'Close Menu' : 'Đóng menu') : 'Menu'}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile & Tablet Drawer (Below xl breakpoint) - 100% Solid Opaque */}
        {mobileMenuOpen && (
          <div className="xl:hidden fixed top-[68px] lg:top-[100px] left-0 right-0 max-h-[calc(100vh-68px)] lg:max-h-[calc(100vh-100px)] overflow-y-auto bg-paper border-b border-forest-200 dark:border-forest-700 px-5 sm:px-6 py-5 space-y-4 shadow-elevated z-50">
            {/* Mobile Open Status */}
            <div className="flex items-center justify-between gap-2 lg:hidden">
              <OpenStatusBadge compact />
              <span className="text-xs font-mono uppercase text-ink-muted">
                {isEn ? 'GMT+7' : '07:00 – 22:00'}
              </span>
            </div>

            {/* Mobile Quick Controls Bar: Search & Language */}
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-forest-100 dark:border-forest-800">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setSearchOpen(true);
                }}
                className="flex-1 h-10 px-3.5 rounded-xl bg-forest-100 dark:bg-forest-900 border border-forest-200 dark:border-forest-700 text-ink-primary text-sm font-sans flex items-center gap-2"
              >
                <Search className="w-4 h-4 text-accent-botanical shrink-0" />
                <span className="truncate">
                  {isEn ? 'Search menu, events...' : 'Tìm kiếm món, tin tức...'}
                </span>
              </button>

              <div className="flex items-center rounded-xl bg-forest-100 dark:bg-forest-900 p-0.5 border border-forest-200 dark:border-forest-700 text-xs uppercase font-mono shrink-0">
                <button
                  type="button"
                  onClick={() => switchLanguage('vi')}
                  aria-label="VI — Tiếng Việt"
                  className={`px-3 py-1.5 rounded-lg transition-colors font-bold ${
                    language === 'vi' ? 'bg-accent-botanical text-white' : 'text-ink-muted'
                  }`}
                >
                  VI
                </button>
                <button
                  type="button"
                  onClick={() => switchLanguage('en')}
                  aria-label="EN — English"
                  className={`px-3 py-1.5 rounded-lg transition-colors font-bold ${
                    language === 'en' ? 'bg-accent-botanical text-white' : 'text-ink-muted'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>

            {/* Mobile Commerce & Account Quick Actions */}
            {(enableCustomerPortal || commerceEnabled) && (
              <div className="flex flex-wrap gap-2 pb-3 border-b border-forest-100 dark:border-forest-800">
                {enableCustomerPortal && (
                  <Link
                    href={accountHref}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex-1 min-w-[120px] h-10 px-3 rounded-xl bg-forest-100 dark:bg-forest-900 border border-forest-200 dark:border-forest-700 text-ink-primary text-sm font-semibold inline-flex items-center justify-center gap-2"
                  >
                    <User className="w-4 h-4 text-accent-botanical" />
                    <span>{isEn ? 'Account' : 'Tài khoản'}</span>
                  </Link>
                )}
                {commerceEnabled && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        openCart();
                      }}
                      className="h-10 px-3.5 rounded-xl bg-moss-soft border terroir-rule text-ink-primary text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <ShoppingBag className="w-4 h-4 text-accent-botanical" />
                      <span>
                        {isEn ? `Cart (${cartCount})` : `Giỏ (${cartCount})`}
                      </span>
                    </button>
                    <Link
                      href={checkoutHref}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex-1 min-w-[120px] h-10 px-3 rounded-xl bg-accent-botanical text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                    >
                      <span>{isEn ? 'Order & Checkout' : 'Đặt món'}</span>
                    </Link>
                  </>
                )}
              </div>
            )}

            {/* Mobile Nav Links */}
            <nav
              aria-label={isEn ? 'Mobile Navigation' : 'Điều hướng di động'}
              className="flex flex-col space-y-2.5 pt-1"
            >
              {navLinks.map((link) => {
                const active = isActiveLink(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    prefetch={true}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`text-base font-serif font-bold py-2 border-b border-forest-100/60 dark:border-forest-800/60 flex items-center justify-between whitespace-nowrap ${
                      active
                        ? 'text-accent-botanical'
                        : 'text-ink-primary hover:text-accent-botanical'
                    }`}
                  >
                    <span>{link.label}</span>
                    {active && <span className="w-2 h-2 rounded-full bg-accent-botanical" />}
                  </Link>
                );
              })}
            </nav>

            {/* Mobile Hotlines */}
            <div className="pt-2 flex flex-col gap-2">
              <a
                href="tel:0382851688"
                className="flex items-center justify-center gap-2 py-3 rounded-xl bg-forest-100 dark:bg-forest-800 text-accent-botanical text-sm font-mono font-bold whitespace-nowrap"
              >
                <Phone className="w-4 h-4" />
                <span>
                  {isEn ? 'Hotline 1: +84 382 851 688' : 'Hotline 1: 0382 851 688'}
                </span>
              </a>
              <a
                href="tel:0774659000"
                className="flex items-center justify-center gap-2 py-3 rounded-xl bg-forest-50 dark:bg-forest-900 text-accent-botanical text-sm font-mono font-bold border border-forest-200 dark:border-forest-700 whitespace-nowrap"
              >
                <Phone className="w-4 h-4" />
                <span>
                  {isEn ? 'Hotline 2: +84 774 659 000' : 'Hotline 2: 0774 659 000'}
                </span>
              </a>
            </div>
          </div>
        )}
      </header>

      {/* Global Ctrl+K Search Modal */}
      <GlobalSearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
