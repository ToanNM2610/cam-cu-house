'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, X, Coffee, Calendar, HelpCircle, FileText, Camera, ArrowRight, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '@/context/AppContext';

const LEGAL_SLUGS = new Set([
  'chinh-sach-bao-mat',
  'chinh-sach-doi-tra',
  'chinh-sach-bao-hanh',
  'chinh-sach-thanh-toan',
  'dieu-khoan-su-dung',
  'noi-quy-khong-gian',
]);

interface SearchResultPayload {
  menu: Array<{
    id: string;
    name: string;
    nameEn?: string;
    vietnameseTitle: string;
    description: string;
    priceDisplay?: string;
    highlight?: string;
  }>;
  events: Array<{
    id: string;
    slug?: string;
    title: string;
    titleEn?: string;
    subtitle: string;
    badge: string;
  }>;
  faqs: Array<{
    id: string;
    question: string;
    questionEn?: string;
    answer: string;
    answerEn?: string;
    category: string;
  }>;
  pages: Array<{
    id: string;
    slug: string;
    pageType?: 'legal' | 'static';
    title: string;
    titleEn?: string;
  }>;
  plates: Array<{
    id: string;
    titleVi: string;
    titleEn?: string;
    chapterTitleVi: string;
    locationVi: string;
  }>;
}

export default function GlobalSearchModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { language, data } = useApp();
  const isEn = language === 'en';

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 80);
    } else {
      setQuery('');
      setResults(null);
    }
  }, [isOpen]);

  // Global Ctrl + K listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
      } else if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Debounced search fetch
  useEffect(() => {
    if (!query || query.trim().length < 2) {
      setResults(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    const timeout = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
        if (res.ok) {
          const json = await res.json();
          setResults(json);
        }
      } catch (err) {
        console.error('Search query failed:', err);
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => clearTimeout(timeout);
  }, [query]);

  const handleSelect = (url: string) => {
    onClose();
    router.push(url);
  };

  const getPageHref = (pg: { slug: string; pageType?: 'legal' | 'static' }) => {
    const isLegal = pg.pageType === 'legal' || (!pg.pageType && LEGAL_SLUGS.has(pg.slug));
    if (isLegal) {
      return isEn ? `/en/phap-ly/${pg.slug}` : `/phap-ly/${pg.slug}`;
    }
    return isEn ? `/en/p/${pg.slug}` : `/p/${pg.slug}`;
  };

  const fullSearchHref = isEn
    ? `/en/search${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`
    : `/tim-kiem${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`;

  const addressText = isEn
    ? data?.settings?.addressEn || 'Alley 437 Hung Vuong, Nghia Trung Ward, Gia Nghia, Dak Nong'
    : data?.settings?.address || 'Hẻm 437 Hùng Vương, Phường Nghĩa Trung, TP. Gia Nghĩa, Đắk Nông';

  const hasAnyResults =
    results &&
    (results.menu.length > 0 ||
      results.events.length > 0 ||
      results.faqs.length > 0 ||
      results.pages.length > 0 ||
      results.plates.length > 0);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/80">
          {/* Overlay dismissal */}
          <div className="fixed inset-0" onClick={onClose} />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -12 }}
            transition={{ duration: 0.2 }}
            className="relative w-full max-w-2xl bg-paper dark:bg-forest-900 rounded-3xl border border-forest-200 dark:border-forest-700 shadow-2xl overflow-hidden flex flex-col max-h-[82vh] z-10"
          >
            {/* Header Search Input */}
            <div className="flex items-center gap-3 px-5 py-4 border-b border-forest-200 dark:border-forest-700 bg-white dark:bg-forest-950">
              <Search className="w-5 h-5 text-accent-botanical dark:text-emerald-300 flex-shrink-0" />
              <label htmlFor="global-search-input" className="sr-only">
                {isEn ? 'Global search' : 'Tìm kiếm toàn trang'}
              </label>
              <input
                id="global-search-input"
                name="globalSearch"
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && query.trim().length >= 2) {
                    handleSelect(fullSearchHref);
                  }
                }}
                placeholder={
                  isEn
                    ? 'Search coffee, smoothies, herbal teas, events, FAQs, policies...'
                    : 'Tìm kiếm cà phê muối, trà thảo mộc, bơ sáp, sự kiện, FAQ...'
                }
                className="w-full bg-transparent text-sm sm:text-base text-ink-primary placeholder:text-ink-muted/60 focus:outline-none"
              />
              {loading && <Loader2 className="w-4 h-4 text-accent-botanical animate-spin" />}
              {query && !loading && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={isEn ? 'Clear search query' : 'Xóa từ khóa tìm kiếm'}
                  className="p-1.5 text-ink-muted hover:text-ink-primary rounded-md"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <div className="hidden sm:flex items-center gap-1 text-xs uppercase font-mono text-ink-muted bg-forest-100 dark:bg-forest-800 px-2 py-0.5 rounded border border-forest-200 dark:border-forest-700">
                <span>ESC</span>
              </div>
            </div>

            {/* Results Body */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-6">
              {!query && (
                <div className="py-8 text-center space-y-3">
                  <p className="font-serif text-lg text-ink-primary">
                    {isEn ? 'Global Search Across Cẩm Cù House' : 'Tìm Kiếm Toàn Diện Hệ Thống Cẩm Cù House'}
                  </p>
                  <p className="text-sm text-ink-muted max-w-sm mx-auto">
                    {isEn
                      ? 'Type any drink name, avocado smoothie, streamside schedule, directions, or policies.'
                      : 'Nhập tên món đồ uống, nông sản bơ sáp, không gian suối, hướng dẫn đường đi hoặc chính sách.'}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-2 text-sm font-sans">
                    <button
                      type="button"
                      onClick={() => setQuery('Cà phê muối')}
                      className="px-2.5 py-1 rounded-lg bg-forest-100 dark:bg-forest-800 text-accent-botanical cursor-pointer hover:bg-forest-200"
                    >
                      # Cà phê muối
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuery('Bơ sáp')}
                      className="px-2.5 py-1 rounded-lg bg-forest-100 dark:bg-forest-800 text-accent-botanical cursor-pointer hover:bg-forest-200"
                    >
                      # Bơ sáp Đăk Nông
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuery('Trà thảo mộc')}
                      className="px-2.5 py-1 rounded-lg bg-forest-100 dark:bg-forest-800 text-accent-botanical cursor-pointer hover:bg-forest-200"
                    >
                      # Trà thảo mộc
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuery('Đậu xe')}
                      className="px-2.5 py-1 rounded-lg bg-forest-100 dark:bg-forest-800 text-accent-botanical cursor-pointer hover:bg-forest-200"
                    >
                      # Đậu xe ô tô
                    </button>
                  </div>
                </div>
              )}

              {query && query.length >= 2 && !loading && !hasAnyResults && (
                <div className="py-12 text-center text-ink-muted space-y-2">
                  <p className="font-serif text-base text-ink-primary italic">
                    {isEn
                      ? `No results found for "${query}".`
                      : `Không tìm thấy kết quả phù hợp với "${query}".`}
                  </p>
                  <p className="text-sm">
                    {isEn
                      ? 'Try searching with shorter keywords like "muoi", "bo", "tra", or "suoi".'
                      : 'Hãy thử tìm với các từ khóa ngắn hơn như "muối", "bơ", "trà", hoặc "suối".'}
                  </p>
                </div>
              )}

              {results && hasAnyResults && (
                <div className="space-y-6">
                  {/* 1. Menu Items -> direct to /thuc-don/[slug] or /en/menu/[slug] */}
                  {results.menu.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="text-xs font-mono uppercase tracking-wider text-accent-botanical font-bold flex items-center gap-2">
                        <Coffee className="w-3.5 h-3.5" />
                        <span>{isEn ? `Menu Items (${results.menu.length})` : `Thực Đơn Đồ Uống (${results.menu.length})`}</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {results.menu.map((m) => (
                          <div
                            key={m.id}
                            onClick={() =>
                              handleSelect(
                                isEn
                                  ? `/en/menu/${encodeURIComponent(m.id)}`
                                  : `/thuc-don/${encodeURIComponent(m.id)}`
                              )
                            }
                            className="p-3 bg-white dark:bg-forest-800/80 rounded-xl border border-forest-100 dark:border-forest-700 hover:border-accent-botanical hover:shadow-subtle cursor-pointer transition-all flex items-center justify-between"
                          >
                            <div className="pr-2">
                              <p className="font-serif font-bold text-sm text-ink-primary">
                                {isEn && m.nameEn ? m.nameEn : m.vietnameseTitle}
                              </p>
                              <p className="text-sm text-ink-muted line-clamp-1">{m.description}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-sans text-sm font-bold text-accent-botanical whitespace-nowrap">
                                {m.priceDisplay}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 2. Events & News */}
                  {results.events.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="text-xs font-mono uppercase tracking-wider text-accent-botanical font-bold flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{isEn ? `Events & News (${results.events.length})` : `Tin Tức & Sự Kiện (${results.events.length})`}</span>
                      </div>
                      <div className="space-y-2">
                        {results.events.map((e) => (
                          <div
                            key={e.id}
                            onClick={() =>
                              handleSelect(
                                e.slug
                                  ? isEn
                                    ? `/en/news/${encodeURIComponent(e.slug)}`
                                    : `/tin-tuc/${encodeURIComponent(e.slug)}`
                                  : isEn
                                  ? '/en/news'
                                  : '/su-kien'
                              )
                            }
                            className="p-3 bg-white dark:bg-forest-800/80 rounded-xl border border-forest-100 dark:border-forest-700 hover:border-accent-botanical hover:shadow-subtle cursor-pointer transition-all flex items-center justify-between"
                          >
                            <div>
                              <p className="font-serif font-bold text-sm text-ink-primary">
                                {isEn && e.titleEn ? e.titleEn : e.title}
                              </p>
                              <p className="text-sm text-ink-muted">{e.subtitle}</p>
                            </div>
                            <ArrowRight className="w-4 h-4 text-accent-botanical shrink-0" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 3. FAQs */}
                  {results.faqs.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="text-xs font-mono uppercase tracking-wider text-accent-botanical font-bold flex items-center gap-2">
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>{isEn ? `Guest FAQs (${results.faqs.length})` : `Câu Hỏi Thường Gặp (${results.faqs.length})`}</span>
                      </div>
                      <div className="space-y-2">
                        {results.faqs.map((f) => (
                          <div
                            key={f.id}
                            onClick={() => handleSelect(isEn ? '/en/news' : '/su-kien')}
                            className="p-3 bg-white dark:bg-forest-800/80 rounded-xl border border-forest-100 dark:border-forest-700 hover:border-accent-botanical hover:shadow-subtle cursor-pointer transition-all space-y-1"
                          >
                            <p className="font-serif font-bold text-sm text-ink-primary">
                              {isEn && f.questionEn ? f.questionEn : f.question}
                            </p>
                            <p className="text-sm text-ink-muted line-clamp-2">{isEn && f.answerEn ? f.answerEn : f.answer}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 4. Spatial Plates */}
                  {results.plates.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="text-xs font-mono uppercase tracking-wider text-accent-botanical font-bold flex items-center gap-2">
                        <Camera className="w-3.5 h-3.5" />
                        <span>{isEn ? `Spatial Plates (${results.plates.length})` : `Góc Không Gian 30 Plates (${results.plates.length})`}</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {results.plates.map((p) => (
                          <div
                            key={p.id}
                            onClick={() => handleSelect(isEn ? '/en/space' : '/khong-gian')}
                            className="p-3 bg-white dark:bg-forest-800/80 rounded-xl border border-forest-100 dark:border-forest-700 hover:border-accent-botanical hover:shadow-subtle cursor-pointer transition-all flex items-center justify-between"
                          >
                            <div>
                              <span className="text-sm font-sans font-bold text-accent-botanical block">
                                {p.id} • {p.locationVi}
                              </span>
                              <p className="font-serif font-bold text-sm text-ink-primary">
                                {isEn && p.titleEn ? p.titleEn : p.titleVi}
                              </p>
                            </div>
                            <ArrowRight className="w-4 h-4 text-accent-botanical shrink-0" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 5. Static & Legal Pages -> /p/[slug] or /phap-ly/[slug] */}
                  {results.pages.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="text-xs font-mono uppercase tracking-wider text-accent-botanical font-bold flex items-center gap-2">
                        <FileText className="w-3.5 h-3.5" />
                        <span>{isEn ? `Policies & Pages (${results.pages.length})` : `Trang Thông Tin & Chính Sách (${results.pages.length})`}</span>
                      </div>
                      <div className="space-y-2">
                        {results.pages.map((pg) => (
                          <div
                            key={pg.id}
                            onClick={() => handleSelect(getPageHref(pg))}
                            className="p-3 bg-white dark:bg-forest-800/80 rounded-xl border border-forest-100 dark:border-forest-700 hover:border-accent-botanical hover:shadow-subtle cursor-pointer transition-all flex items-center justify-between"
                          >
                            <p className="font-serif font-bold text-sm text-ink-primary">
                              {isEn && pg.titleEn ? pg.titleEn : pg.title}
                            </p>
                            <ArrowRight className="w-4 h-4 text-accent-botanical shrink-0" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3 border-t border-forest-200/80 dark:border-forest-700/80 bg-forest-50/60 dark:bg-forest-950/40 text-sm font-sans text-ink-muted flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <Link
                href={fullSearchHref}
                onClick={onClose}
                className="font-semibold text-accent-botanical hover:underline inline-flex items-center gap-1.5"
              >
                <span>{isEn ? 'Open full search page' : 'Mở trang tìm kiếm đầy đủ'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <span className="truncate">{addressText}</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
