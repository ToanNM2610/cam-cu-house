'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Search,
  X,
  Coffee,
  Camera,
  Calendar,
  HelpCircle,
  FileText,
  ArrowRight,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import FooterSection from '@/components/home/FooterSection';

const LEGAL_SLUGS = new Set([
  'chinh-sach-bao-mat',
  'chinh-sach-doi-tra',
  'chinh-sach-bao-hanh',
  'chinh-sach-thanh-toan',
  'dieu-khoan-su-dung',
  'noi-quy-khong-gian',
]);

interface SearchPayload {
  menu: Array<{
    id: string;
    name: string;
    nameEn?: string;
    vietnameseTitle: string;
    description: string;
    priceDisplay?: string;
    highlight?: string;
    categoryId?: string;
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

function normalizeVi(str: string | null | undefined): string {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim();
}

function SearchPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data, language } = useApp();
  const isEn = language === 'en';

  const initialQ = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQ);
  const [activeGroup, setActiveGroup] = useState<'all' | 'menu' | 'space' | 'news'>('all');
  const [results, setResults] = useState<SearchPayload | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const paramQ = searchParams.get('q') || '';
    setQuery(paramQ);
  }, [searchParams]);

  // Client-side fallback filter over AppContext data when DB is offline
  const buildLocalFallback = useMemo(() => {
    return (q: string): SearchPayload => {
      const lower = q.toLowerCase().trim();
      const unaccented = normalizeVi(q);
      const matches = (fields: Array<string | null | undefined>) =>
        fields.some((f) => {
          if (!f) return false;
          return f.toLowerCase().includes(lower) || normalizeVi(f).includes(unaccented);
        });

      const menu = (data.menu || [])
        .filter(
          (m) =>
            m.isVisible !== false &&
            matches([
              m.name,
              m.vietnameseTitle,
              m.nameEn,
              m.description,
              m.descriptionEn,
              ...(m.ingredients || []),
            ])
        )
        .slice(0, 24)
        .map((m) => ({
          id: m.id,
          name: m.name,
          nameEn: m.nameEn,
          vietnameseTitle: m.vietnameseTitle || m.name,
          description: isEn && m.descriptionEn ? m.descriptionEn : m.description,
          priceDisplay: m.priceDisplay || `${Number(m.price || 0).toLocaleString('vi-VN')}đ`,
          highlight: m.highlight,
          categoryId: m.categoryId,
        }));

      const plates = (data.spatialPlates || [])
        .filter((p) =>
          matches([p.id, p.titleVi, p.titleEn, p.locationVi, p.locationEn, p.descriptionVi])
        )
        .slice(0, 12)
        .map((p) => ({
          id: p.id,
          titleVi: p.titleVi,
          titleEn: p.titleEn,
          chapterTitleVi: p.chapterTitleVi,
          locationVi: p.locationVi,
        }));

      const events = (data.events || [])
        .filter((e) => e.active !== false && matches([e.title, e.titleEn, e.subtitle, e.description]))
        .slice(0, 8)
        .map((e) => ({
          id: e.id,
          slug: e.id,
          title: e.title,
          titleEn: e.titleEn,
          subtitle: e.subtitle,
          badge: e.badge,
        }));

      const faqs = (data.faqs || [])
        .filter((f) =>
          matches([f.question, f.questionEn, f.answer, f.answerEn, f.category])
        )
        .slice(0, 8)
        .map((f) => ({
          id: f.id,
          question: f.question,
          questionEn: f.questionEn || undefined,
          answer: f.answer,
          answerEn: f.answerEn || undefined,
          category: f.category,
        }));

      const pages = (data.staticPages || [])
        .filter((pg) => matches([pg.title, pg.titleEn, pg.content, pg.contentEn]))
        .slice(0, 8)
        .map((pg) => ({
          id: pg.id,
          slug: pg.slug,
          pageType: (LEGAL_SLUGS.has(pg.slug) ? 'legal' : 'static') as 'legal' | 'static',
          title: pg.title,
          titleEn: pg.titleEn || undefined,
        }));

      return { menu, plates, events, faqs, pages };
    };
  }, [data, isEn]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
          cache: 'no-store',
        });
        if (!cancelled && res.ok) {
          const json = await res.json();
          const emptyFromApi =
            (!json.menu || json.menu.length === 0) &&
            (!json.plates || json.plates.length === 0) &&
            (!json.events || json.events.length === 0) &&
            (!json.faqs || json.faqs.length === 0) &&
            (!json.pages || json.pages.length === 0);
          setResults(emptyFromApi ? buildLocalFallback(trimmed) : json);
        } else if (!cancelled) {
          setResults(buildLocalFallback(trimmed));
        }
      } catch {
        if (!cancelled) {
          setResults(buildLocalFallback(trimmed));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, buildLocalFallback]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    const base = isEn ? '/en/search' : '/tim-kiem';
    router.replace(trimmed ? `${base}?q=${encodeURIComponent(trimmed)}` : base);
  };

  const getPageHref = (pg: { slug: string; pageType?: 'legal' | 'static' }) => {
    const isLegal = pg.pageType === 'legal' || (!pg.pageType && LEGAL_SLUGS.has(pg.slug));
    if (isLegal) {
      return isEn ? `/en/phap-ly/${pg.slug}` : `/phap-ly/${pg.slug}`;
    }
    return isEn ? `/en/p/${pg.slug}` : `/p/${pg.slug}`;
  };

  const counts = {
    menu: results?.menu.length || 0,
    space: results?.plates.length || 0,
    news: (results?.events.length || 0) + (results?.faqs.length || 0) + (results?.pages.length || 0),
  };
  const totalCount = counts.menu + counts.space + counts.news;

  const showMenu = activeGroup === 'all' || activeGroup === 'menu';
  const showSpace = activeGroup === 'all' || activeGroup === 'space';
  const showNews = activeGroup === 'all' || activeGroup === 'news';

  const groupTabs: Array<{ id: 'all' | 'menu' | 'space' | 'news'; label: string; count: number }> = [
    { id: 'all', label: isEn ? 'All' : 'Tất cả', count: totalCount },
    { id: 'menu', label: isEn ? 'Menu' : 'Thực đơn', count: counts.menu },
    { id: 'space', label: isEn ? 'Spaces' : 'Không gian', count: counts.space },
    { id: 'news', label: isEn ? 'News & Legal' : 'Tin tức & Pháp lý', count: counts.news },
  ];

  const suggestedTags = isEn
    ? ['Salted Coffee', 'Butter Avocado', 'Herbal Tea', 'Streamside BBQ', 'Parking']
    : ['Cà phê muối', 'Bơ sáp', 'Trà thảo mộc', 'Suối đá', 'Đậu xe'];

  return (
    <main className="min-h-screen pt-[72px] bg-paper text-ink-primary">
      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-8">
        {/* Page Header */}
        <div className="space-y-3 border-b terroir-rule pb-6">
          <div className="text-xs font-mono uppercase tracking-widest text-accent-earth font-bold flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isEn ? 'CẨM CÙ HOUSE • DIRECTORY SEARCH' : 'CẨM CÙ HOUSE • TÌM KIẾM TOÀN TRANG'}</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-ink-primary">
            {isEn ? 'Search Cẩm Cù House' : 'Tìm Kiếm Tại Cẩm Cù House'}
          </h1>
          <p className="text-sm sm:text-base text-ink-muted max-w-2xl">
            {isEn
              ? 'Find 67 botanical drinks & dishes, 30 streamside spatial plates, weekend events, FAQs, and official policies.'
              : 'Tra cứu nhanh 67 món đồ uống & điểm tâm, 30 góc không gian bên suối, sự kiện, câu hỏi thường gặp và chính sách chính thức.'}
          </p>
        </div>

        {/* Search Input Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <label htmlFor="standalone-search-input" className="block text-sm font-medium text-ink-primary">
            {isEn ? 'Search keyword (at least 2 characters)' : 'Từ khóa tìm kiếm (tối thiểu 2 ký tự)'}
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-accent-botanical absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="standalone-search-input"
                name="q"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isEn
                    ? 'Type e.g. salted coffee, avocado, herbal tea, parking...'
                    : 'Nhập vd: cà phê muối, bơ sáp, trà thảo mộc, đậu xe...'
                }
                className="w-full pl-11 pr-10 py-3 rounded-xl bg-white dark:bg-forest-900 border terroir-rule text-sm sm:text-base text-ink-primary focus:outline-none focus:border-accent-botanical shadow-subtle"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={isEn ? 'Clear search input' : 'Xóa từ khóa'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-ink-muted hover:text-ink-primary"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-accent-botanical text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 transition-opacity shrink-0"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              <span>{isEn ? 'Search' : 'Tìm kiếm'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-sm text-ink-muted">{isEn ? 'Popular:' : 'Gợi ý:'}</span>
            {suggestedTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setQuery(tag)}
                className="px-3 py-1 rounded-lg bg-moss-soft border terroir-rule text-sm text-accent-botanical font-medium hover:border-accent-botanical transition-colors"
              >
                # {tag}
              </button>
            ))}
          </div>
        </form>

        {/* Group Filter Tabs */}
        {query.trim().length >= 2 && results && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 border-b terroir-rule">
            {groupTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveGroup(tab.id)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors mb-2 ${
                  activeGroup === tab.id
                    ? 'bg-accent-botanical text-white'
                    : 'bg-white dark:bg-forest-900 border terroir-rule text-ink-muted hover:text-ink-primary'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>
        )}

        {/* Search Results */}
        {query.trim().length < 2 ? (
          <div className="p-8 rounded-2xl bg-white dark:bg-forest-900 border terroir-rule text-center space-y-2">
            <p className="font-serif text-xl font-bold text-ink-primary">
              {isEn ? 'Ready when you are' : 'Nhập từ khóa để bắt đầu tìm kiếm'}
            </p>
            <p className="text-sm text-ink-muted">
              {isEn
                ? 'Enter at least 2 characters or tap one of the suggested keywords above.'
                : 'Vui lòng nhập ít nhất 2 ký tự hoặc chọn nhanh các từ khóa gợi ý ở trên.'}
            </p>
          </div>
        ) : loading ? (
          <div className="py-12 text-center space-y-3">
            <Loader2 className="w-7 h-7 animate-spin text-accent-botanical mx-auto" />
            <p className="text-sm text-ink-muted">{isEn ? 'Searching...' : 'Đang tìm kiếm...'}</p>
          </div>
        ) : totalCount === 0 ? (
          <div className="p-10 rounded-2xl bg-white dark:bg-forest-900 border terroir-rule text-center space-y-3">
            <p className="font-serif text-xl font-bold text-ink-primary">
              {isEn
                ? `No matching results for "${query.trim()}"`
                : `Không tìm thấy kết quả phù hợp với "${query.trim()}"`}
            </p>
            <p className="text-sm text-ink-muted">
              {isEn
                ? 'Try shorter keywords or browse our full 67-item menu.'
                : 'Hãy thử từ khóa ngắn hơn hoặc xem trực tiếp Thực đơn 67 món.'}
            </p>
            <Link
              href={isEn ? '/en/menu' : '/thuc-don'}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent-botanical text-white text-sm font-semibold"
            >
              <span>{isEn ? 'Browse Menu' : 'Xem Thực Đơn'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {/* 1. Menu Results (100% Text-Only — Zero image tags) */}
            {showMenu && results && results.menu.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between border-b terroir-rule pb-2">
                  <h2 className="font-serif text-2xl font-bold flex items-center gap-2">
                    <Coffee className="w-5 h-5 text-accent-botanical" />
                    <span>{isEn ? `Menu Items (${results.menu.length})` : `Thực Đơn Thuần Chữ (${results.menu.length})`}</span>
                  </h2>
                  <Link
                    href={isEn ? '/en/menu' : '/thuc-don'}
                    className="text-sm font-medium text-accent-botanical hover:underline"
                  >
                    {isEn ? 'View full menu →' : 'Xem toàn bộ thực đơn →'}
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {results.menu.map((m) => (
                    <Link
                      key={m.id}
                      href={
                        isEn
                          ? `/en/menu/${encodeURIComponent(m.id)}`
                          : `/thuc-don/${encodeURIComponent(m.id)}`
                      }
                      className="p-5 rounded-xl bg-white dark:bg-forest-900 border terroir-rule hover:border-accent-botanical shadow-subtle transition-all flex items-start justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-serif text-lg font-bold text-ink-primary">
                            {isEn && m.nameEn ? m.nameEn : m.vietnameseTitle}
                          </h3>
                          {m.highlight && (
                            <span className="text-xs font-mono uppercase px-2 py-0.5 rounded bg-moss-soft border terroir-rule text-accent-earth font-semibold">
                              {m.highlight}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-ink-muted line-clamp-2">{m.description}</p>
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        <div className="font-mono text-base font-bold text-accent-botanical">
                          {m.priceDisplay}
                        </div>
                        <span className="text-sm text-accent-earth font-medium inline-flex items-center gap-1">
                          <span>{isEn ? 'Details' : 'Chi tiết'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* 2. Spatial Plates */}
            {showSpace && results && results.plates.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between border-b terroir-rule pb-2">
                  <h2 className="font-serif text-2xl font-bold flex items-center gap-2">
                    <Camera className="w-5 h-5 text-accent-botanical" />
                    <span>{isEn ? `Streamside Spaces (${results.plates.length})` : `Không Gian Suối (${results.plates.length})`}</span>
                  </h2>
                  <Link
                    href={isEn ? '/en/space' : '/khong-gian'}
                    className="text-sm font-medium text-accent-botanical hover:underline"
                  >
                    {isEn ? 'View 30 Plates →' : 'Xem 30 góc không gian →'}
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {results.plates.map((p) => (
                    <Link
                      key={p.id}
                      href={isEn ? '/en/space' : '/khong-gian'}
                      className="p-4 rounded-xl bg-white dark:bg-forest-900 border terroir-rule hover:border-accent-botanical transition-all flex items-center justify-between gap-3"
                    >
                      <div>
                        <span className="text-xs font-mono uppercase text-accent-earth font-bold">
                          {p.id} · {p.locationVi}
                        </span>
                        <h3 className="font-serif text-base font-bold text-ink-primary mt-0.5">
                          {isEn && p.titleEn ? p.titleEn : p.titleVi}
                        </h3>
                        <p className="text-sm text-ink-muted">{p.chapterTitleVi}</p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-accent-botanical shrink-0" />
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* 3. Events, FAQs & Legal Pages */}
            {showNews && results && counts.news > 0 && (
              <section className="space-y-5">
                <div className="border-b terroir-rule pb-2">
                  <h2 className="font-serif text-2xl font-bold flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-accent-botanical" />
                    <span>{isEn ? `News, FAQs & Policies (${counts.news})` : `Tin Tức, FAQ & Pháp Lý (${counts.news})`}</span>
                  </h2>
                </div>

                {results.events.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="text-xs font-mono uppercase tracking-wider text-ink-muted font-bold">
                      {isEn ? 'Events & Stories' : 'Tin tức & Sự kiện'}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {results.events.map((e) => (
                        <Link
                          key={e.id}
                          href={
                            e.slug
                              ? isEn
                                ? `/en/news/${encodeURIComponent(e.slug)}`
                                : `/tin-tuc/${encodeURIComponent(e.slug)}`
                              : isEn
                              ? '/en/news'
                              : '/su-kien'
                          }
                          className="p-4 rounded-xl bg-white dark:bg-forest-900 border terroir-rule hover:border-accent-botanical transition-all flex items-center justify-between gap-3"
                        >
                          <div>
                            <h3 className="font-serif text-base font-bold text-ink-primary">
                              {isEn && e.titleEn ? e.titleEn : e.title}
                            </h3>
                            {e.subtitle && <p className="text-sm text-ink-muted mt-0.5">{e.subtitle}</p>}
                          </div>
                          <ArrowRight className="w-4 h-4 text-accent-botanical shrink-0" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {results.faqs.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="text-xs font-mono uppercase tracking-wider text-ink-muted font-bold flex items-center gap-1.5">
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Frequently Asked Questions' : 'Câu hỏi thường gặp'}</span>
                    </div>
                    <div className="space-y-2.5">
                      {results.faqs.map((f) => (
                        <Link
                          key={f.id}
                          href={isEn ? '/en/news' : '/su-kien'}
                          className="block p-4 rounded-xl bg-white dark:bg-forest-900 border terroir-rule hover:border-accent-botanical transition-all space-y-1"
                        >
                          <h3 className="font-serif text-base font-bold text-ink-primary">
                            {isEn && f.questionEn ? f.questionEn : f.question}
                          </h3>
                          <p className="text-sm text-ink-muted">
                            {isEn && f.answerEn ? f.answerEn : f.answer}
                          </p>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {results.pages.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="text-xs font-mono uppercase tracking-wider text-ink-muted font-bold flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Official Policies & Pages' : 'Trang thông tin & Chính sách'}</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {results.pages.map((pg) => (
                        <Link
                          key={pg.id}
                          href={getPageHref(pg)}
                          className="p-4 rounded-xl bg-white dark:bg-forest-900 border terroir-rule hover:border-accent-botanical transition-all flex items-center justify-between gap-3"
                        >
                          <h3 className="font-serif text-base font-bold text-ink-primary">
                            {isEn && pg.titleEn ? pg.titleEn : pg.title}
                          </h3>
                          <ArrowRight className="w-4 h-4 text-accent-botanical shrink-0" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </div>

      <FooterSection />
    </main>
  );
}

export default function TimKiemPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen pt-[72px] bg-paper text-ink-primary">
          <div className="max-w-5xl mx-auto px-4 py-20 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-accent-botanical mx-auto" />
          </div>
        </main>
      }
    >
      <SearchPageContent />
    </Suspense>
  );
}
