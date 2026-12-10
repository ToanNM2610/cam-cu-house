'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Clock,
  Phone,
  ArrowRight,
  Compass,
  Sparkles,
  HelpCircle,
  ChevronDown,
  Share2,
  Check,
  Calendar,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '@/context/AppContext';
import { FaqItem } from '@/types';
import FooterSection from '@/components/home/FooterSection';
import { ScrollLayoutCard3D } from '@/components/motion/ScrollMotion120';
import { InteractiveTiltCard } from '@/components/motion/VividMotion';

export default function SuKienPage() {
  const { data, content, language } = useApp();
  const c = content || data.content;
  const isEn = language === 'en';
  const activeEvents = (data.events || []).filter((e) => e.active);
  const shouldShowEvents = (c?.showNewsEvents !== false) && (data.settings.showEventsSection !== false) && activeEvents.length > 0;
  const shouldShowFaq = c?.showNewsFaq !== false;
  const faqs: FaqItem[] = data.faqs || [];

  const newsEyebrow = isEn && c?.newsEyebrowEn
    ? c.newsEyebrowEn
    : (c?.newsEyebrow || (isEn ? 'LATEST PROGRAMS, BLOG & FAQS' : 'CHƯƠNG TRÌNH, TIN TỨC & GIẢI ĐÁP THẮC MẮC'));
  const newsTitle = isEn && c?.newsTitleEn
    ? c.newsTitleEn
    : (c?.newsTitle || (isEn ? 'Happenings & News' : 'Nhịp Sống & Sự Kiện'));
  const newsSubtitle = isEn && c?.newsSubtitleEn
    ? c.newsSubtitleEn
    : (c?.newsSubtitle || (isEn ? 'Beside Natural Mountain Stream' : 'Bên Bờ Suối Tự Nhiên'));
  const newsIntro = isEn && c?.newsIntroEn
    ? c.newsIntroEn
    : (c?.newsIntro || (isEn ? 'Direct live updates from sanctuary management — Seasonal agricultural harvests, eco-journal updates, and comprehensive guest answers.' : 'Cập nhật trực tiếp từ hệ thống quản lý quán — Các chương trình nông sản thảo mộc theo mùa, bản tin sinh thái và giải đáp chi tiết mọi thắc mắc.'));

  const [activeFaqCategory, setActiveFaqCategory] = useState<string>('all');
  const [openFaqId, setOpenFaqId] = useState<string | null>('faq-1');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const faqCategories = isEn ? [
    { id: 'all', label: 'All FAQs' },
    { id: 'Đường đi & Đỗ xe', label: 'Directions & Parking' },
    { id: 'Thực đơn xanh sạch', label: 'Botanical Menu' },
    { id: 'Giờ mở cửa', label: 'Operating Hours' },
    { id: 'Họp nhóm & Mang về', label: 'Gatherings & Takeaway' },
  ] : [
    { id: 'all', label: 'Tất cả' },
    { id: 'Đường đi & Đỗ xe', label: 'Đường đi & Đỗ xe' },
    { id: 'Thực đơn xanh sạch', label: 'Thực đơn xanh sạch' },
    { id: 'Giờ mở cửa', label: 'Giờ mở cửa' },
    { id: 'Họp nhóm & Mang về', label: 'Họp nhóm & Mang về' },
  ];

  const baseFaqs = faqs.filter(
    (f) => !f.question?.includes('Đêm nhạc Acoustic') && !f.questionEn?.includes('Acoustic Live sessions')
  );

  const filteredFaqs = activeFaqCategory === 'all'
    ? baseFaqs
    : baseFaqs.filter(
        (f) =>
          f.category === activeFaqCategory ||
          (activeFaqCategory === 'Giờ mở cửa' && f.category === 'Giờ mở cửa & Acoustic') ||
          (activeFaqCategory === 'Họp nhóm & Mang về' && f.category === 'Họp nhóm & Đặt tiệc')
      );

  const toggleFaq = (id: string) => {
    setOpenFaqId(openFaqId === id ? null : id);
  };

  const handleShare = (id: string) => {
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}${isEn ? '/en/news' : '/su-kien'}#${id}`;
      navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const newsLayout = c?.sectionLayouts?.['news-newsEvents'] || 'cards-grid';
  const defaultNewsOrder = ['header', 'newsEvents', 'faqAccordion'];
  const newsOrder = (c?.newsSectionOrder && Array.isArray(c.newsSectionOrder) && c.newsSectionOrder.length > 0)
    ? c.newsSectionOrder
    : defaultNewsOrder;

  const isSectionVisible = (id: string) => {
    if (
      c?.sectionVisibility &&
      (c.sectionVisibility['news-' + id] === false ||
        (c.sectionVisibility['news-events'] === false && id === 'newsEvents') ||
        (c.sectionVisibility['news-faq'] === false && id === 'faqAccordion'))
    ) {
      return false;
    }
    if (id === 'newsEvents' && !shouldShowEvents) return false;
    if (id === 'faqAccordion' && !shouldShowFaq) return false;
    return true;
  };

  /* ========================================================= */
  /* SECTION RENDERERS                                         */
  /* ========================================================= */

  // 1. Header
  const renderHeader = () => (
    <section
      key="header"
      className="py-12 sm:py-18 bg-paper border-b border-forest-200/70 dark:border-forest-700/60"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="space-y-4 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-mono text-xs uppercase tracking-wider font-semibold bg-moss-soft border terroir-rule text-accent-earth">
              {isEn ? 'ECO-JOURNAL' : 'BẢN TIN SINH THÁI'}
            </span>
            <span className="text-xs font-mono uppercase tracking-widest text-accent-botanical font-semibold">
              {newsEyebrow}
            </span>
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold text-ink-primary leading-[1.06]">
            {newsTitle}{' '}
            <span className="block italic font-normal text-accent-botanical mt-1 text-2xl sm:text-3xl lg:text-4xl">
              {newsSubtitle}
            </span>
          </h1>

          <p className="text-sm sm:text-base text-ink-muted leading-relaxed font-sans">
            {newsIntro}
          </p>

          {/* Quick Jump Pills */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            {shouldShowEvents && (
              <a
                href="#events-section"
                className="px-4 py-2 rounded-full bg-white dark:bg-forest-900 border terroir-rule text-sm font-sans font-semibold text-ink-primary hover:border-accent-botanical hover:text-accent-botanical transition-colors inline-flex items-center gap-1.5"
              >
                <Calendar className="w-3.5 h-3.5 text-accent-botanical" />
                <span>
                  {isEn
                    ? `Programs & Events (${activeEvents.length})`
                    : `Hoạt động & Bản tin (${activeEvents.length})`}
                </span>
              </a>
            )}
            {shouldShowFaq && (
              <a
                href="#faq-section"
                className="px-4 py-2 rounded-full bg-white dark:bg-forest-900 border terroir-rule text-sm font-sans font-semibold text-ink-primary hover:border-accent-botanical hover:text-accent-botanical transition-colors inline-flex items-center gap-1.5"
              >
                <HelpCircle className="w-3.5 h-3.5 text-accent-botanical" />
                <span>
                  {isEn
                    ? `Guest FAQs (${baseFaqs.length})`
                    : `Hỏi đáp thực khách (${baseFaqs.length})`}
                </span>
              </a>
            )}
            <a
              href="tel:0382851688"
              className="px-4 py-2 rounded-full bg-accent-botanical text-white text-sm font-sans font-semibold hover:bg-forest-800 transition-colors inline-flex items-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>038 285 1688</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );

  // 2. Events & Programs Grid (Respects news-newsEvents: cards-grid | list-horizontal)
  const renderNewsEvents = () => (
    <section
      id="events-section"
      key="newsEvents"
      className="py-16 sm:py-24 bg-moss-soft/45 dark:bg-forest-950/40 border-b border-forest-200/60 dark:border-forest-700/50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="space-y-3 mb-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="text-xs font-mono uppercase tracking-widest text-accent-botanical font-semibold flex items-center gap-2 mb-1.5">
                <Sparkles className="w-4 h-4 text-accent-botanical" />
                <span>
                  {isEn
                    ? `SCHEDULE & HAPPENINGS (${activeEvents.length} PROGRAMS)`
                    : `LỊCH HOẠT ĐỘNG & BẢN TIN (${activeEvents.length} CHƯƠNG TRÌNH)`}
                </span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink-primary">
                {isEn ? 'Ongoing Programs & Activities' : 'Các Hoạt Động Đang Diễn Ra'}
              </h2>
            </div>

            <div className="inline-flex items-center gap-2 text-sm font-sans text-ink-muted bg-white dark:bg-forest-900 px-3.5 py-2 rounded-xl border terroir-rule shadow-subtle self-start sm:self-auto">
              <Sparkles className="w-4 h-4 text-accent-earth" />
              <span>{isEn ? 'Seasonal dispatches' : 'Cập nhật định kỳ theo mùa'}</span>
            </div>
          </div>
        </div>

        <div
          className={
            newsLayout === 'list-horizontal'
              ? 'space-y-6 max-w-5xl mx-auto'
              : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7'
          }
        >
          {activeEvents.map((event) => {
            const title = isEn && event.titleEn ? event.titleEn : event.title;
            const subtitle = isEn && event.subtitleEn ? event.subtitleEn : event.subtitle;
            const badge = isEn && event.badgeEn ? event.badgeEn : (event.badge || 'Event');
            const schedule = isEn && event.dateOrScheduleEn ? event.dateOrScheduleEn : event.dateOrSchedule;
            const description = isEn && event.descriptionEn ? event.descriptionEn : event.description;
            const articleHref = isEn
              ? `/en/news/${(event as any).slug || event.id}`
              : `/tin-tuc/${(event as any).slug || event.id}`;

            return (
              <ScrollLayoutCard3D key={event.id} delay={0.06} className="h-full">
                <InteractiveTiltCard maxTilt={2.5} spotlight={true} className="h-full">
                  <article
                    id={event.id}
                    className={
                      newsLayout === 'list-horizontal'
                        ? 'h-full bg-white dark:bg-forest-900 rounded-2xl border terroir-rule shadow-subtle hover:shadow-elevated hover:border-accent-botanical/60 transition-all duration-300 flex flex-col md:flex-row overflow-hidden group'
                        : 'h-full bg-white dark:bg-forest-900 rounded-2xl border terroir-rule shadow-subtle hover:shadow-elevated hover:border-accent-botanical/60 transition-all duration-300 flex flex-col justify-between overflow-hidden group'
                    }
                  >
                    <div className={newsLayout === 'list-horizontal' ? 'md:w-72 lg:w-80 shrink-0' : ''}>
                      {event.imageUrl ? (
                        <Link
                          href={articleHref}
                          className={`block ${
                            newsLayout === 'list-horizontal' ? 'h-56 md:h-full' : 'h-52'
                          } w-full bg-moss-soft relative overflow-hidden border-b md:border-b-0 border-forest-100 dark:border-forest-800`}
                        >
                          <img
                            src={event.imageUrl}
                            alt={title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            loading="lazy"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/25" />
                          <span className="absolute top-3 right-3 bg-black/80 backdrop-blur-md text-white text-xs font-mono uppercase font-bold px-3 py-1 rounded-md border border-white/20">
                            {badge}
                          </span>
                        </Link>
                      ) : (
                        <div
                          className={`${
                            newsLayout === 'list-horizontal' ? 'h-36 md:h-full' : 'h-32'
                          } bg-moss-soft p-6 flex items-center justify-between border-b terroir-rule`}
                        >
                          <span className="text-xs font-mono uppercase font-bold text-accent-botanical bg-white dark:bg-forest-900 px-3 py-1 rounded-md border terroir-rule shadow-xs">
                            {badge}
                          </span>
                          <Sparkles className="w-6 h-6 text-accent-botanical/50" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 flex flex-col justify-between">
                      <div className="p-6 space-y-3.5">
                        <div className="flex items-center gap-2 text-sm font-sans text-ink-muted">
                          <Clock className="w-4 h-4 text-accent-botanical flex-shrink-0" />
                          <span className="font-semibold text-accent-earth">{schedule}</span>
                        </div>

                        <h3 className="font-serif text-xl sm:text-2xl font-bold text-ink-primary leading-snug">
                          <Link href={articleHref} className="hover:text-accent-botanical transition-colors">
                            {title}
                          </Link>
                        </h3>

                        {subtitle && (
                          <p className="text-sm font-sans text-accent-botanical font-semibold">
                            {subtitle}
                          </p>
                        )}

                        <p className="text-sm text-ink-muted leading-relaxed whitespace-pre-line font-sans">
                          {description}
                        </p>
                      </div>

                      <div className="px-6 pb-6 pt-0">
                        <div className="pt-4 border-t border-forest-100 dark:border-forest-800 flex flex-wrap items-center justify-between gap-2">
                          <Link
                            href={articleHref}
                            className="px-3.5 py-2.5 rounded-xl bg-accent-botanical hover:bg-forest-800 text-white text-sm font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap font-sans"
                          >
                            <span>{isEn ? 'Read Article' : 'Xem bài viết'}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                          <a
                            href="tel:0382851688"
                            className="flex-1 py-2.5 px-3 bg-moss-soft hover:bg-accent-botanical hover:text-white text-accent-botanical rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-1.5 font-sans whitespace-nowrap border terroir-rule"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>038 285 1688</span>
                          </a>

                          <button
                            type="button"
                            onClick={() => handleShare(event.id)}
                            title={isEn ? 'Copy link' : 'Sao chép liên kết'}
                            aria-label={isEn ? 'Copy link' : 'Sao chép liên kết'}
                            className="p-2.5 rounded-xl border terroir-rule bg-white dark:bg-forest-900 hover:border-accent-botanical text-ink-muted transition-colors flex items-center gap-1"
                          >
                            {copiedId === event.id ? (
                              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Share2 className="w-4 h-4 text-accent-botanical" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                </InteractiveTiltCard>
              </ScrollLayoutCard3D>
            );
          })}
        </div>
      </div>
    </section>
  );

  // 3. FAQ Accordion
  const renderFaqAccordion = () => (
    <section
      id="faq-section"
      key="faqAccordion"
      className="py-16 sm:py-24 bg-paper border-b border-forest-200/60 dark:border-forest-700/50"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-8">
        <div className="space-y-4 mb-10 text-center max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-moss-soft border terroir-rule text-accent-botanical text-xs uppercase font-mono font-bold">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>{isEn ? 'FREQUENTLY ASKED QUESTIONS' : 'HỎI ĐÁP THỰC KHÁCH'}</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink-primary">
            {isEn ? 'Everything You Need to Know' : 'Những Thắc Mắc Thường Gặp'}
          </h2>
          <p className="text-sm sm:text-base text-ink-muted leading-relaxed font-sans">
            {isEn
              ? 'Quick answers on road access, spacious parking, botanical drinks, peaceful streamside dining, and group gatherings.'
              : 'Giải đáp nhanh về đường dốc vào quán, bãi đậu xe ô tô, hạt cà phê rang mộc, không gian bên suối và đặt tiệc BBQ.'}
          </p>

          {/* FAQ Category Filter Buttons */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
            {faqCategories.map((cat) => (
              <button
                type="button"
                key={cat.id}
                onClick={() => setActiveFaqCategory(cat.id)}
                className={`px-4 py-2 rounded-xl text-sm font-sans font-semibold transition-colors ${
                  activeFaqCategory === cat.id
                    ? 'bg-accent-botanical text-white shadow-subtle'
                    : 'bg-white dark:bg-forest-900 text-ink-muted hover:text-ink-primary border terroir-rule hover:border-accent-botanical/50'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Accordion List */}
        <div className="space-y-3">
          {filteredFaqs.map((faq) => {
            const isOpen = openFaqId === faq.id;
            const question = isEn && faq.questionEn ? faq.questionEn : faq.question;
            const answer = isEn && faq.answerEn ? faq.answerEn : faq.answer;

            return (
              <div
                key={faq.id}
                className={`bg-white dark:bg-forest-900 rounded-2xl border shadow-subtle overflow-hidden transition-colors ${
                  isOpen ? 'border-accent-botanical/60' : 'terroir-rule'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleFaq(faq.id)}
                  className="w-full p-5 sm:p-6 text-left flex items-center justify-between gap-4 group"
                >
                  <span className="font-serif font-bold text-base sm:text-lg text-ink-primary group-hover:text-accent-botanical transition-colors">
                    {question}
                  </span>
                  <div
                    className={`p-1.5 rounded-full bg-moss-soft text-accent-botanical transition-transform duration-200 shrink-0 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </button>

                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24 }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 sm:px-6 pb-6 pt-3 text-sm sm:text-base text-ink-muted leading-relaxed border-t border-forest-100/80 dark:border-forest-800/80 font-sans">
                        {answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );

  return (
    <main className="min-h-screen pt-[72px] bg-paper text-ink-primary">
      {newsOrder.map((sectionId) => {
        if (!isSectionVisible(sectionId)) return null;
        switch (sectionId) {
          case 'header':
            return renderHeader();
          case 'newsEvents':
            return renderNewsEvents();
          case 'faqAccordion':
            return renderFaqAccordion();
          default:
            return null;
        }
      })}

      {/* Persistent Bottom Editorial Callout */}
      <section className="py-16 sm:py-20 bg-moss-soft/45 dark:bg-forest-950/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="bg-white dark:bg-forest-900 rounded-3xl border terroir-rule shadow-subtle p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-xl">
              <span className="text-xs font-mono uppercase tracking-widest text-accent-botanical font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                <span>{isEn ? 'COMPLETE SANCTUARY EXPERIENCE' : 'TRẢI NGHIỆM TRỌN VẸN CÙNG CẨM CÙ HOUSE'}</span>
              </span>
              <h2 className="font-serif text-3xl font-bold text-ink-primary">
                {isEn ? 'Enjoy Crafted Drinks & Visit the Sanctuary' : 'Thưởng Thức Đồ Uống & Ghé Thăm Quán'}
              </h2>
              <p className="text-sm sm:text-base text-ink-muted leading-relaxed font-sans">
                {isEn
                  ? (c?.newsContactPromptEn || 'Join us for a relaxing afternoon beside the waterfall rocks, savor wood-roasted coffee, and immerse yourself in mountain greenery.')
                  : (c?.newsContactPrompt || 'Dành một buổi chiều thảnh thơi bên ghềnh đá suối mát, thưởng thức tách cà phê muối rang mộc và lắng nghe tiếng suối reo giữa lòng Gia Nghĩa.')}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <Link
                href={isEn ? '/en/menu' : '/thuc-don'}
                className="px-6 py-3.5 bg-accent-botanical text-white font-semibold text-sm font-sans rounded-xl hover:bg-forest-800 transition-all shadow-md flex items-center justify-center gap-2 group active:scale-95"
              >
                <span>{isEn ? 'Explore Menu (67 Items)' : 'Xem Thực Đơn (67 Món)'}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>

              <Link
                href={isEn ? '/en/contact' : '/lien-he'}
                className="px-6 py-3.5 bg-moss-soft text-accent-botanical font-semibold text-sm font-sans rounded-xl hover:border-accent-botanical transition-all shadow-subtle flex items-center justify-center gap-2 active:scale-95 border terroir-rule"
              >
                <Compass className="w-4 h-4" />
                <span>{isEn ? 'Directions & Contact' : 'Chỉ Đường & Liên Hệ'}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <FooterSection />
    </main>
  );
}
