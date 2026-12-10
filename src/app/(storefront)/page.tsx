'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  ArrowRight,
  Compass,
  MapPin,
  Waves,
  Sprout,
  Heart,
  Droplets,
  Coffee,
  Clock,
  Phone,
  Camera,
  Leaf,
  Citrus,
  Sun,
  Flame,
  Utensils,
  ShoppingBag,
  Check,
  Trees,
} from 'lucide-react';
import OpenStatusBadge from '@/components/common/OpenStatusBadge';
import FooterSection from '@/components/home/FooterSection';
import ReviewShowcase3 from '@/components/testimonials/ReviewShowcase3';
import { useApp } from '@/context/AppContext';
import { CategoryId, MenuItem } from '@/types';
import { motion } from 'framer-motion';
import { EDITORIAL_EASE } from '@/components/motion/EditorialMotion';
import { ScrollLayoutCard3D } from '@/components/motion/ScrollMotion120';
import {
  StreamMarquee120,
  MagneticButton,
} from '@/components/motion/VividMotion';

function BestSellerCard({
  item,
  isEn,
  commerceEnabled,
  justAdded,
  onQuickAdd,
  compact = false,
}: {
  item: MenuItem;
  isEn: boolean;
  commerceEnabled: boolean;
  justAdded: boolean;
  onQuickAdd: (item: MenuItem) => void;
  compact?: boolean;
}) {
  const isAvailable = item.inStock !== false && item.isAvailable !== false;
  const name = isEn && item.nameEn ? item.nameEn : (item.vietnameseTitle || item.name);
  const highlight = isEn && item.highlightEn ? item.highlightEn : item.highlight;
  const note = isEn && item.editorialNoteEn ? item.editorialNoteEn : (item.tastingNotes || item.editorialNote);
  const desc = isEn && item.descriptionEn ? item.descriptionEn : item.description;
  const detailHref = isEn
    ? `/en/menu/${encodeURIComponent(item.id)}`
    : `/thuc-don/${encodeURIComponent(item.id)}`;

  const hasSale = Boolean(item.salePriceVnd && item.salePriceVnd > 0 && item.salePriceVnd < item.price);
  const discountPct = hasSale && item.salePriceVnd
    ? Math.max(1, Math.round(((item.price - item.salePriceVnd) / item.price) * 100))
    : 0;

  const categoryLabel =
    item.categoryId === 'coffee'
      ? (isEn ? 'Wood-roasted coffee' : 'Cà phê rang mộc')
      : item.categoryId === 'tea'
      ? (isEn ? 'Herbal botanicals' : 'Trà & Thảo mộc')
      : item.categoryId === 'smoothie'
      ? (isEn ? 'Fresh highland fruit' : 'Sinh tố trái cây')
      : item.categoryId === 'juice'
      ? (isEn ? 'Cold-pressed juice' : 'Nước ép nguyên chất')
      : item.categoryId === 'soda-yogurt'
      ? (isEn ? 'Soda & Yogurt' : 'Soda & Sữa chua')
      : item.categoryId === 'food'
      ? (isEn ? 'Hearty warm dishes' : 'Đồ ăn no & Ăn vặt')
      : (isEn ? 'House specialty' : 'Đặc sản Cẩm Cù');

  return (
    <article
      className={`group rounded-2xl bg-white dark:bg-forest-900 border terroir-rule hover:border-accent-botanical/60 shadow-subtle hover:shadow-elevated transition-all duration-200 flex flex-col justify-between h-full ${
        compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6'
      }`}
    >
      <div>
        {/* Category Eyebrow & Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <span className="text-xs font-mono uppercase tracking-wider text-accent-botanical font-semibold">
            {categoryLabel}
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {hasSale && (
              <span className="text-xs font-mono uppercase tracking-wider bg-accent-earth text-white px-2 py-0.5 rounded-[4px] font-bold">
                -{discountPct}%
              </span>
            )}
            {highlight && (
              <span className="text-xs font-mono uppercase tracking-wider text-accent-earth bg-moss-soft px-2 py-0.5 rounded-[4px] border terroir-rule font-semibold inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3 shrink-0" />
                <span>{highlight}</span>
              </span>
            )}
          </div>
        </div>

        {/* Title + Dotted Leader + Price */}
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-serif text-lg sm:text-xl font-bold text-ink-primary leading-snug">
            <Link
              href={detailHref}
              className="hover:text-accent-botanical transition-colors focus:outline-none focus-visible:underline"
            >
              {name}
            </Link>
          </h3>

          <span className="hidden sm:block flex-1 border-b border-dotted border-ink-primary/25 mx-1.5 min-w-[20px]" />

          <div className="text-right shrink-0 whitespace-nowrap">
            {hasSale && item.salePriceVnd ? (
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono text-base font-bold text-accent-earth">
                  {item.salePriceVnd.toLocaleString('vi-VN')}₫
                </span>
                <span className="font-mono text-sm text-ink-muted line-through">
                  {item.price.toLocaleString('vi-VN')}₫
                </span>
              </div>
            ) : (
              <span className="font-mono text-base font-bold text-accent-botanical">
                {item.priceDisplay || `${item.price.toLocaleString('vi-VN')}₫`}
              </span>
            )}
          </div>
        </div>

        {/* Tasting Notes */}
        {note && (
          <p className="text-sm font-serif italic text-accent-earth mt-1.5 leading-snug">
            {note}
          </p>
        )}

        {/* Description */}
        <p className="text-sm text-ink-muted leading-relaxed line-clamp-2 mt-2 font-sans">
          {desc}
        </p>
      </div>

      {/* Footer Actions: Detail Link + Quick-Add */}
      <div className="mt-4 pt-3.5 border-t border-forest-100 dark:border-forest-800 flex items-center justify-between gap-3">
        <Link
          href={detailHref}
          className="text-sm font-sans font-semibold text-accent-botanical inline-flex items-center gap-1 hover:underline"
        >
          <span>{isEn ? 'Dish details' : 'Chi tiết món'}</span>
          <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>

        {commerceEnabled && isAvailable ? (
          <button
            type="button"
            onClick={() => onQuickAdd(item)}
            aria-label={isEn ? `Add ${name} to cart` : `Thêm ${name} vào giỏ`}
            className={`px-3.5 py-2 rounded-xl text-xs font-mono uppercase tracking-wider font-bold inline-flex items-center gap-1.5 transition-all active:scale-95 ${
              justAdded
                ? 'bg-emerald-700 text-white'
                : 'bg-accent-botanical hover:bg-forest-800 text-white shadow-subtle'
            }`}
          >
            {justAdded ? <Check className="w-3.5 h-3.5" /> : <ShoppingBag className="w-3.5 h-3.5" />}
            <span>
              {justAdded
                ? (isEn ? 'Added ✓' : 'Đã thêm ✓')
                : (isEn ? '+ Add' : '+ Thêm giỏ')}
            </span>
          </button>
        ) : !isAvailable ? (
          <span className="text-xs font-mono uppercase tracking-wider text-red-700 dark:text-red-300 bg-red-100 dark:bg-red-950/60 px-2.5 py-1 rounded-lg font-bold">
            {isEn ? 'Sold out' : 'Tạm hết'}
          </span>
        ) : null}
      </div>
    </article>
  );
}

export default function HomePage() {
  const { data, content, language, comments, addToCart, openCart, cartCount } = useApp();
  const c = content || data.content;
  const s = data.settings;
  const isEn = language === 'en';
  const commerceEnabled = Boolean(data.commerceSettings?.commerceEnabled ?? s?.commerceEnabled ?? false);

  const [addedItemId, setAddedItemId] = useState<string | null>(null);

  const handleQuickAdd = (dish: MenuItem) => {
    const vList = isEn && dish.variantsEn && dish.variantsEn.length > 0 ? dish.variantsEn : dish.variants;
    const chosenVariant = vList && vList.length > 0 ? vList[0] : undefined;
    const basePrice =
      dish.salePriceVnd && dish.salePriceVnd > 0 && dish.salePriceVnd < dish.price
        ? dish.salePriceVnd
        : dish.price;
    const unitPrice = chosenVariant ? chosenVariant.price : basePrice;

    addToCart(
      {
        menuItemId: dish.id,
        nameVi: dish.vietnameseTitle || dish.name,
        nameEn: dish.nameEn,
        variantName: chosenVariant?.name,
        unitPrice,
      },
      1
    );
    setAddedItemId(dish.id);
    window.setTimeout(() => {
      setAddedItemId((curr) => (curr === dish.id ? null : curr));
    }, 1500);
  };

  const approvedComments = useMemo(() => {
    return (comments || []).filter((cm) => cm.status === 'APPROVED');
  }, [comments]);
  const approvedCount = approvedComments.length;
  const recommendedCount = approvedComments.filter((cm) => (cm.rating ?? 5) >= 4).length;
  const recommendedPercent = approvedCount > 0 ? Math.round((recommendedCount / approvedCount) * 100) : 0;

  // Active events toggle & count check
  const activeEvents = useMemo(() => {
    return (data.events || []).filter((e) => e.active);
  }, [data.events]);
  const shouldShowEvents = (c?.showFeaturedEvents !== false) && (s.showEventsSection !== false) && activeEvents.length > 0;

  // Visible menu items & Highlights / Signatures
  const visibleMenu = useMemo(() => {
    return (data.menu || []).filter((m) => m.isVisible !== false);
  }, [data.menu]);

  const highlightedItems = useMemo(() => {
    return visibleMenu.filter((m) => Boolean(m.highlight)).slice(0, 6);
  }, [visibleMenu]);

  // Quick 7-Category Discovery Strip (text + Lucide icon only, 0 dish images)
  const categoryTiles = useMemo(() => {
    const defs: { id: CategoryId; labelVi: string; labelEn: string; icon: React.ComponentType<{ className?: string }> }[] = [
      { id: 'coffee', labelVi: 'Cà phê', labelEn: 'Coffee', icon: Coffee },
      { id: 'tea', labelVi: 'Trà & Thảo mộc', labelEn: 'Herbal Tea', icon: Leaf },
      { id: 'smoothie', labelVi: 'Sinh tố', labelEn: 'Smoothie', icon: Citrus },
      { id: 'juice', labelVi: 'Nước ép', labelEn: 'Fresh Juice', icon: Sun },
      { id: 'soda-yogurt', labelVi: 'Soda / Sữa chua', labelEn: 'Soda & Yogurt', icon: Sparkles },
      { id: 'other', labelVi: 'Thức uống khác', labelEn: 'Other Drinks', icon: Flame },
      { id: 'food', labelVi: 'Đồ ăn no & Ăn vặt', labelEn: 'Food & Snacks', icon: Utensils },
    ];
    return defs.map((def) => ({
      ...def,
      count: visibleMenu.filter((item) => item.categoryId === def.id).length,
    }));
  }, [visibleMenu]);

  // Gallery Plates for Featured Space & Bento Hero Sub-Cards
  const featuredPlates = useMemo(() => {
    return (data.spatialPlates || []).slice(0, 6);
  }, [data.spatialPlates]);

  const bentoSubImg1 = featuredPlates[1]?.imageUrl || '/uploads/gallery/fig-08.jpg';
  const bentoSubImg2 = featuredPlates[2]?.imageUrl || '/uploads/gallery/fig-24.jpg';

  // Dynamic icon helper for philosophy cards
  const renderPhilosophyIcon = (iconName: string) => {
    switch (iconName?.toLowerCase()) {
      case 'waves':
        return <Waves className="w-5 h-5 text-accent-botanical" />;
      case 'sprout':
        return <Sprout className="w-5 h-5 text-accent-botanical" />;
      case 'droplets':
        return <Droplets className="w-5 h-5 text-accent-botanical" />;
      case 'coffee':
        return <Coffee className="w-5 h-5 text-accent-botanical" />;
      default:
        return <Heart className="w-5 h-5 text-accent-botanical" />;
    }
  };

  const heroEyebrow = isEn && c?.heroEyebrowEn ? c.heroEyebrowEn : (c?.heroEyebrow || 'BOTANICAL ECO-COFFEE & STREAMSIDE SANCTUARY');
  const heroTitle = isEn && c?.heroTitleEn ? c.heroTitleEn : (c?.heroTitle || 'CẨM CÙ');
  const heroSubtitle = isEn && c?.heroSubtitleEn ? c.heroSubtitleEn : (c?.heroSubtitle || 'HOUSE');
  const heroTagline = isEn && c?.heroTaglineEn ? c.heroTaglineEn : (c?.heroTagline || s.tagline);
  const heroAddress = isEn && s.addressEn ? s.addressEn : s.address;
  const heroDescription = isEn && c?.heroDescriptionEn ? c.heroDescriptionEn : (c?.heroDescription || 'Tận hưởng không gian suối mát rượi quanh năm...');

  const philosophyEyebrow = isEn && c?.philosophyEyebrowEn ? c.philosophyEyebrowEn : (c?.philosophyEyebrow || 'VỀ KHÔNG GIAN BÊN SUỐI');
  const philosophyTitle = isEn && c?.philosophyTitleEn ? c.philosophyTitleEn : (c?.philosophyTitle || 'Bình Yên Bên Bờ Suối Tự Nhiên');
  const philosophyLead = isEn && c?.philosophyLeadEn ? c.philosophyLeadEn : (c?.philosophyLead || 'Nơi bạn tạm gác lại những ồn ào phố thị...');
  const philosophyStory = isEn && c?.philosophyStoryEn ? c.philosophyStoryEn : (c?.philosophyStory || 'Được bao bọc bởi những rặng hoa Cẩm Cù...');

  const philosophyCards = (isEn && c?.philosophyCardsEn && c.philosophyCardsEn.length > 0)
    ? c.philosophyCardsEn
    : (c?.philosophyCards || []);

  const layouts = (c?.sectionLayouts as Record<string, string> | undefined) || {};
  const heroLayout = layouts['home-hero'] || c?.heroLayout || 'split-right';
  const philosophyLayout = layouts['home-philosophy'] || '3-cols';
  const menuLayout = layouts['home-featuredMenu'] || '3-cols';
  const spaceLayout = layouts['home-featuredSpace'] || 'masonry';

  const resolveLocalizedHref = (rawHref: string | undefined | null, fallbackPath: string): { href: string; external: boolean } => {
    const clean = (rawHref || fallbackPath).trim() || fallbackPath;
    if (/^(https?:\/\/|mailto:|tel:)/i.test(clean)) {
      return { href: clean, external: !clean.startsWith('tel:') && !clean.startsWith('mailto:') };
    }
    if (!clean.startsWith('/')) return { href: clean, external: false };
    if (isEn && clean !== '/en' && !clean.startsWith('/en/')) {
      if (clean === '/') return { href: '/en', external: false };
      if (clean === '/thuc-don') return { href: '/en/menu', external: false };
      if (clean === '/lien-he') return { href: '/en/contact', external: false };
      if (clean === '/khong-gian') return { href: '/en/space', external: false };
      if (clean === '/gioi-thieu') return { href: '/en/about', external: false };
      if (clean === '/khach-hang') return { href: '/en/reviews', external: false };
      if (clean === '/su-kien' || clean === '/tin-tuc') return { href: '/en/news', external: false };
      return { href: `/en${clean}`, external: false };
    }
    return { href: clean, external: false };
  };

  // Universal Section Order & Visibility Resolution
  const defaultHomeOrder = ['hero', 'philosophy', 'featuredMenu', 'featuredSpace', 'featuredReviews', 'featuredEvents', 'ctaBanner'];
  const homeOrder = (c?.homeSectionOrder && Array.isArray(c.homeSectionOrder) && c.homeSectionOrder.length > 0)
    ? c.homeSectionOrder
    : defaultHomeOrder;

  const isSectionVisible = (id: string) => {
    if (c?.sectionVisibility && c.sectionVisibility['home-' + id] === false) return false;
    if (id === 'hero' && c?.showHeroSection === false) return false;
    if (id === 'philosophy' && c?.showPhilosophySection === false) return false;
    if (id === 'featuredMenu' && c?.showFeaturedMenu === false) return false;
    if (id === 'featuredSpace' && c?.showFeaturedSpace === false) return false;
    if (id === 'featuredReviews' && c?.showFeaturedReviews === false) return false;
    if (id === 'featuredEvents' && (!shouldShowEvents || c?.showFeaturedEvents === false)) return false;
    if (id === 'ctaBanner' && c?.showHomeCtaBanner === false) return false;
    return true;
  };

  /* ========================================================= */
  /* SECTION RENDERERS                                         */
  /* ========================================================= */

  // 1. Hero Section (Respects home-hero layoutVariant: split-right | split-left | full-cover)
  const renderHero = () => {
    const primaryCta = resolveLocalizedHref(c?.heroPrimaryCtaLink, '/thuc-don');
    const secondaryCta = resolveLocalizedHref(c?.heroSecondaryCtaLink, '/lien-he');
    const showVisualRight = c?.showHero3DBean !== false && c?.showHeroCoverImage !== false;
    const isFullCover = heroLayout === 'full-cover' && showVisualRight;
    const isSplitLeft = heroLayout === 'split-left' && showVisualRight;

    const valuePills = isEn
      ? [
          { icon: Leaf, label: '67 Botanical Items', href: '/en/menu' },
          { icon: Trees, label: '30 Natural Stream Spots', href: '/en/space' },
          { icon: Flame, label: 'Order & BBQ', href: '/en/menu' },
        ]
      : [
          { icon: Leaf, label: '67 Món Thảo Mộc', href: '/thuc-don' },
          { icon: Trees, label: '30 Góc Suối Tự Nhiên', href: '/khong-gian' },
          { icon: Flame, label: 'Đặt Món & BBQ', href: '/thuc-don' },
        ];

    return (
      <React.Fragment key="hero">
        <section
          className={`relative overflow-hidden py-8 sm:py-12 lg:py-16 border-b border-forest-200/60 dark:border-forest-700/40 ${
            isFullCover ? 'text-white' : 'bg-paper'
          }`}
        >
          {isFullCover && (
            <div className="absolute inset-0 z-0">
              <img
                src={c?.heroCoverImage || '/uploads/gallery/fig-01.jpg'}
                alt={isEn ? 'Cẩm Cù House streamside sanctuary' : 'Không gian bên suối Cẩm Cù House'}
                className="w-full h-full object-cover"
                loading="eager"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#0E1510]/85 via-[#0E1510]/75 to-[#0E1510]/90" />
            </div>
          )}

          <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 relative z-10">
            {/* Top Status & Recommendation Bar */}
            <div
              className={`flex flex-wrap items-center justify-between gap-3 pb-4 border-b mb-8 lg:mb-10 ${
                isFullCover ? 'border-white/20' : 'border-forest-200/70 dark:border-forest-700/50'
              }`}
            >
              <OpenStatusBadge />
              <div
                className={`flex flex-wrap items-center gap-2.5 text-sm font-sans ${
                  isFullCover ? 'text-[#EBF0EC]' : 'text-ink-muted'
                }`}
              >
                {approvedCount > 0 && (
                  <>
                    <span className="bg-amber-100 dark:bg-amber-950/70 text-amber-950 dark:text-amber-200 px-3 py-1 rounded-full font-semibold inline-flex items-center gap-1.5 shadow-subtle">
                      <Sparkles className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300" />
                      {isEn
                        ? `${recommendedPercent}% Recommended (${recommendedCount}/${approvedCount} Reviews)`
                        : `${recommendedPercent}% Đề xuất (${recommendedCount}/${approvedCount} Đánh giá)`}
                    </span>
                    <span className="hidden sm:inline opacity-40">•</span>
                  </>
                )}
                <span className="hidden sm:inline">
                  {(() => {
                    const rawProof = isEn
                      ? (s.socialProofEn || 'Affordable ($) • Dong Gia Nghia, Lam Dong')
                      : (s.socialProof || 'Giá bình dân ($) • Đông Gia Nghĩa, Lâm Đồng');
                    if (approvedCount === 0 && (rawProof.includes('100%') || rawProof.includes('8/8'))) {
                      return isEn
                        ? 'Affordable ($) • Dong Gia Nghia, Lam Dong'
                        : 'Giá bình dân ($) • Đông Gia Nghĩa, Lâm Đồng';
                    }
                    return rawProof;
                  })()}
                </span>
              </div>
            </div>

            {/* Editorial Bento Showcase Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* Editorial Typography & Value Column */}
              <div
                className={`${
                  showVisualRight && !isFullCover ? 'lg:col-span-6' : 'lg:col-span-12 max-w-3xl'
                } ${isSplitLeft ? 'lg:order-2' : 'lg:order-1'} space-y-5`}
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-mono text-xs uppercase tracking-wider font-semibold ${
                      isFullCover
                        ? 'bg-black/55 border border-white/25 text-amber-200'
                        : 'bg-moss-soft border terroir-rule text-accent-earth'
                    }`}
                  >
                    11.99° N · 107.69° E · 600M
                  </span>
                  <span
                    className={`text-xs font-mono tracking-widest uppercase font-semibold ${
                      isFullCover ? 'text-emerald-300' : 'text-accent-botanical'
                    }`}
                  >
                    {heroEyebrow}
                  </span>
                </div>

                <h1
                  className={`font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.02] ${
                    isFullCover ? 'text-white' : 'text-ink-primary'
                  }`}
                >
                  {heroTitle}{' '}
                  <span
                    className={`block italic font-normal font-serif mt-1 text-2xl sm:text-3xl lg:text-4xl leading-snug ${
                      isFullCover ? 'text-emerald-300' : 'text-accent-botanical'
                    }`}
                  >
                    {heroSubtitle}
                  </span>
                </h1>

                <div
                  className={`space-y-2 border-l-2 pl-4 ${
                    isFullCover ? 'border-emerald-300/70' : 'border-accent-earth/70'
                  }`}
                >
                  <p
                    className={`font-serif text-lg sm:text-xl italic leading-relaxed ${
                      isFullCover ? 'text-amber-200' : 'text-accent-earth'
                    }`}
                  >
                    &ldquo;{heroTagline}&rdquo;
                  </p>
                  <div
                    className={`flex items-start gap-2 text-sm font-sans pt-0.5 ${
                      isFullCover ? 'text-[#EBF0EC]' : 'text-ink-muted'
                    }`}
                  >
                    <MapPin
                      className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
                        isFullCover ? 'text-emerald-300' : 'text-accent-botanical'
                      }`}
                    />
                    <span>{heroAddress}</span>
                  </div>
                </div>

                <p
                  className={`text-sm sm:text-base max-w-xl leading-relaxed font-sans ${
                    isFullCover ? 'text-white/90' : 'text-ink-primary/85'
                  }`}
                >
                  {heroDescription}
                </p>

                {/* Clear Value Pills */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {valuePills.map((pill) => {
                    const IconComp = pill.icon;
                    return (
                      <Link
                        key={pill.label}
                        href={pill.href}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-sans font-medium transition-colors ${
                          isFullCover
                            ? 'bg-black/50 hover:bg-black/70 text-white border border-white/25'
                            : 'bg-white dark:bg-forest-900 hover:border-accent-botanical text-ink-primary border terroir-rule shadow-subtle'
                        }`}
                      >
                        <IconComp
                          className={`w-3.5 h-3.5 ${
                            isFullCover ? 'text-emerald-300' : 'text-accent-botanical'
                          }`}
                        />
                        <span>{pill.label}</span>
                      </Link>
                    );
                  })}
                </div>

                {/* Direct Action Navigation CTAs */}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {primaryCta.external ? (
                    <a href={primaryCta.href} target="_blank" rel="noopener noreferrer">
                      <MagneticButton className="px-6 py-3.5 bg-accent-botanical text-white font-semibold text-sm font-sans rounded-xl hover:bg-forest-800 transition-all shadow-md flex items-center gap-2 group active:scale-[0.98]">
                        <span>
                          {isEn
                            ? (c?.heroPrimaryCtaTextEn || 'Explore Menu (~67 Items)')
                            : (c?.heroPrimaryCtaText || 'Khám phá Thực đơn (~67 món)')}
                        </span>
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                      </MagneticButton>
                    </a>
                  ) : (
                    <Link href={primaryCta.href}>
                      <MagneticButton className="px-6 py-3.5 bg-accent-botanical text-white font-semibold text-sm font-sans rounded-xl hover:bg-forest-800 transition-all shadow-md flex items-center gap-2 group active:scale-[0.98]">
                        <span>
                          {isEn
                            ? (c?.heroPrimaryCtaTextEn || 'Explore Menu (~67 Items)')
                            : (c?.heroPrimaryCtaText || 'Khám phá Thực đơn (~67 món)')}
                        </span>
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                      </MagneticButton>
                    </Link>
                  )}

                  {secondaryCta.external ? (
                    <a href={secondaryCta.href} target="_blank" rel="noopener noreferrer">
                      <MagneticButton
                        sheen={false}
                        className={`px-5 py-3.5 font-semibold text-sm font-sans rounded-xl transition-all shadow-subtle flex items-center gap-2 active:scale-[0.98] ${
                          isFullCover
                            ? 'bg-black/55 text-white border border-white/30 hover:bg-black/75'
                            : 'bg-white dark:bg-forest-900 border border-forest-200 dark:border-forest-700 text-ink-primary hover:border-accent-botanical'
                        }`}
                      >
                        <Compass className={`w-4 h-4 ${isFullCover ? 'text-emerald-300' : 'text-accent-earth'}`} />
                        <span>
                          {isEn
                            ? (c?.heroSecondaryCtaTextEn || 'Visit & Contact Beside Stream')
                            : (c?.heroSecondaryCtaText || 'Ghé quán & Chỉ đường')}
                        </span>
                      </MagneticButton>
                    </a>
                  ) : (
                    <Link href={secondaryCta.href}>
                      <MagneticButton
                        sheen={false}
                        className={`px-5 py-3.5 font-semibold text-sm font-sans rounded-xl transition-all shadow-subtle flex items-center gap-2 active:scale-[0.98] ${
                          isFullCover
                            ? 'bg-black/55 text-white border border-white/30 hover:bg-black/75'
                            : 'bg-white dark:bg-forest-900 border border-forest-200 dark:border-forest-700 text-ink-primary hover:border-accent-botanical'
                        }`}
                      >
                        <Compass className={`w-4 h-4 ${isFullCover ? 'text-emerald-300' : 'text-accent-earth'}`} />
                        <span>
                          {isEn
                            ? (c?.heroSecondaryCtaTextEn || 'Visit & Contact Beside Stream')
                            : (c?.heroSecondaryCtaText || 'Ghé quán & Chỉ đường')}
                        </span>
                      </MagneticButton>
                    </Link>
                  )}
                </div>
              </div>

              {/* 3-Card Asymmetric Visual Bento Grid (split-right | split-left) */}
              {showVisualRight && !isFullCover && (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.1, ease: EDITORIAL_EASE }}
                  className={`lg:col-span-6 ${isSplitLeft ? 'lg:order-1' : 'lg:order-2'} w-full`}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                    {/* Main Hero Space Card (7 cols, full height on sm+) */}
                    <Link
                      href={isEn ? '/en/space' : '/khong-gian'}
                      className="group relative sm:col-span-7 sm:row-span-2 min-h-[300px] sm:min-h-[450px] rounded-2xl overflow-hidden border terroir-rule shadow-elevated bg-moss-soft block"
                    >
                      <img
                        src={c?.heroCoverImage || '/uploads/gallery/fig-01.jpg'}
                        alt={isEn ? 'Cẩm Cù House streamside sanctuary' : 'Không gian bên suối Cẩm Cù House'}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                        loading="eager"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0C120E]/90 via-[#0C120E]/25 to-black/20" />

                      <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-md bg-black/70 backdrop-blur-md border border-white/20 text-xs font-mono uppercase tracking-wider font-bold text-emerald-300">
                          FIG. 01
                        </span>
                        <span className="px-2.5 py-1 rounded-md bg-black/70 backdrop-blur-md border border-white/20 text-xs font-mono uppercase tracking-wider text-white">
                          GIA NGHĨA · 600M
                        </span>
                      </div>

                      <div className="absolute inset-x-4 bottom-4 space-y-1.5 text-white">
                        <p className="font-serif text-lg sm:text-xl font-bold leading-snug text-white">
                          {isEn
                            ? (c?.heroCaptionEn || 'Streamside Sanctuary, Dong Gia Nghia')
                            : (c?.heroCaption || 'Không gian bên suối đá, Đông Gia Nghĩa')}
                        </p>
                        <span className="inline-flex items-center gap-1.5 text-sm font-sans font-semibold text-emerald-300 group-hover:translate-x-0.5 transition-transform">
                          <span>{isEn ? 'Explore 30 plates' : 'Xem 30 góc không gian'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </Link>

                    {/* Bento Sub-Card 1: Space Gallery */}
                    <Link
                      href={isEn ? '/en/space' : '/khong-gian'}
                      className="group relative sm:col-span-5 min-h-[190px] sm:min-h-[218px] rounded-2xl overflow-hidden border terroir-rule shadow-subtle hover:shadow-elevated bg-moss-soft block transition-shadow"
                    >
                      <img
                        src={bentoSubImg1}
                        alt={isEn ? 'Streamside seating beside natural brook' : 'Bàn ngắm suối tự nhiên Cẩm Cù House'}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                        loading="eager"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0C120E]/90 via-[#0C120E]/40 to-black/15" />

                      <div className="absolute inset-x-3.5 bottom-3.5 text-white space-y-1">
                        <span className="block text-xs font-mono uppercase tracking-wider font-bold text-emerald-300">
                          {isEn ? '4 ECO ZONES' : '4 PHÂN KHU SUỐI'}
                        </span>
                        <p className="font-serif text-base font-bold leading-snug text-white">
                          {isEn ? '18 Stream-View Tables' : '18 Bàn View Suối Mát'}
                        </p>
                        <span className="inline-flex items-center gap-1 text-sm font-sans text-white/95 group-hover:text-emerald-300 transition-colors">
                          <span>{isEn ? 'View gallery' : 'Khám phá không gian'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </Link>

                    {/* Bento Sub-Card 2: Botanical Menu / Contact */}
                    <Link
                      href={isEn ? '/en/menu' : '/thuc-don'}
                      className="group relative sm:col-span-5 min-h-[190px] sm:min-h-[218px] rounded-2xl overflow-hidden border terroir-rule shadow-subtle hover:shadow-elevated bg-moss-soft block transition-shadow"
                    >
                      <img
                        src={bentoSubImg2}
                        alt={isEn ? 'Streamside garden & botanical coffee house' : 'Sân vườn thảo mộc và cà phê mộc Cẩm Cù House'}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                        loading="eager"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0C120E]/92 via-[#0C120E]/45 to-black/15" />

                      <div className="absolute inset-x-3.5 bottom-3.5 text-white space-y-1">
                        <span className="block text-xs font-mono uppercase tracking-wider font-bold text-amber-200">
                          {isEn ? 'WOOD-ROASTED & HERBAL' : 'RANG MỘC & THẢO MỘC'}
                        </span>
                        <p className="font-serif text-base font-bold leading-snug text-white">
                          {isEn ? '67 Craft Menu Items' : 'Thực Đơn 67 Món Xanh'}
                        </p>
                        <span className="inline-flex items-center gap-1 text-sm font-sans text-white/95 group-hover:text-amber-200 transition-colors">
                          <span>{isEn ? 'Browse menu' : 'Xem thực đơn ngay'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </Link>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Bottom Quick Feature Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 pt-8 mt-10 border-t border-forest-200/70 dark:border-forest-700/60 text-sm font-sans">
              <div
                className={`p-4 rounded-2xl border ${
                  isFullCover
                    ? 'bg-black/50 border-white/20 text-white'
                    : 'bg-white dark:bg-forest-900 border-forest-200/80 dark:border-forest-700 text-ink-muted shadow-subtle'
                }`}
              >
                <span className={`block font-bold text-base font-serif ${isFullCover ? 'text-white' : 'text-ink-primary'}`}>
                  {isEn ? '18 Stream Tables' : '18 Bàn View Suối'}
                </span>
                <span className={isFullCover ? 'text-white/85' : ''}>
                  {isEn ? '4 Botanical zones' : '4 Phân khu sinh thái'}
                </span>
              </div>
              <div
                className={`p-4 rounded-2xl border ${
                  isFullCover
                    ? 'bg-black/50 border-white/20 text-white'
                    : 'bg-white dark:bg-forest-900 border-forest-200/80 dark:border-forest-700 text-ink-muted shadow-subtle'
                }`}
              >
                <span className={`block font-bold text-base font-serif ${isFullCover ? 'text-white' : 'text-ink-primary'}`}>
                  {isEn ? '67 Craft Items' : '67 Món Đồ Uống & Ăn'}
                </span>
                <span className={isFullCover ? 'text-white/85' : ''}>
                  {isEn ? 'Basalt Coffee & Teas' : 'Cà phê bazan & Thảo mộc'}
                </span>
              </div>
              <div
                className={`p-4 rounded-2xl border ${
                  isFullCover
                    ? 'bg-black/50 border-white/20 text-white'
                    : 'bg-white dark:bg-forest-900 border-forest-200/80 dark:border-forest-700 text-ink-muted shadow-subtle'
                }`}
              >
                <span className={`block font-bold text-base font-serif ${isFullCover ? 'text-white' : 'text-ink-primary'}`}>
                  {isEn ? 'T2–T5 · 07:00–18:00' : 'T2–T5 · 07:00–18:00'}
                </span>
                <span className={isFullCover ? 'text-emerald-300' : 'text-accent-botanical font-medium'}>
                  {isEn ? 'Fri–Sun · 07:00–22:00' : 'T6–CN · 07:00–22:00'}
                </span>
              </div>
              <div
                className={`p-4 rounded-2xl border ${
                  isFullCover
                    ? 'bg-black/50 border-white/20 text-white'
                    : 'bg-white dark:bg-forest-900 border-forest-200/80 dark:border-forest-700 text-ink-muted shadow-subtle'
                }`}
              >
                <span className={`block font-bold text-base font-serif ${isFullCover ? 'text-white' : 'text-ink-primary'}`}>
                  {isEn ? 'Natural Stream' : 'Suối Tự Nhiên'}
                </span>
                <span className={isFullCover ? 'text-white/85' : ''}>
                  {isEn ? '11.99° N, 107.69° E' : '11.99° N, 107.69° E'}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Marquee Ticker */}
        <StreamMarquee120
          items={
            isEn
              ? [
                  'Ecological Streamside Café',
                  '18 Stream View Tables',
                  'Wood-Roasted Basalt Coffee',
                  'Fresh Botanical Herbal Teas',
                  'Dong Gia Nghia • Lam Dong',
                  'Streamside Serenity & Relaxation',
                ]
              : [
                  'Cà Phê Sinh Thái Bên Bờ Suối',
                  '18 Bàn View Suối Mát Rượi',
                  'Cà Phê Muối Đăk Nông Đậm Đà',
                  'Thảo Mộc Xanh Sạch Tự Nhiên',
                  'Đông Gia Nghĩa • Lâm Đồng',
                  'Không Gian Xanh Mát Bên Suối',
                ]
          }
        />
      </React.Fragment>
    );
  };

  // 2. Philosophy Section
  const renderPhilosophy = () => (
    <section
      key="philosophy"
      className="py-16 sm:py-24 bg-moss-soft/45 dark:bg-forest-950/40 border-b border-forest-200/60 dark:border-forest-700/40"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="max-w-3xl mx-auto text-center space-y-3 mb-12">
          <div className="text-xs font-sans uppercase tracking-widest text-accent-botanical font-semibold flex items-center justify-center gap-2">
            <span className="w-6 h-px bg-accent-botanical" />
            <span>{philosophyEyebrow}</span>
            <span className="w-6 h-px bg-accent-botanical" />
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-ink-primary">
            {philosophyTitle}
          </h2>
          <p className="text-base sm:text-lg text-accent-earth font-serif italic">
            {philosophyLead}
          </p>
          <p className="text-sm sm:text-base text-ink-muted leading-relaxed max-w-2xl mx-auto font-sans">
            {philosophyStory}
          </p>
        </div>

        {/* Philosophy Manifesto Columns (Respects home-philosophy layoutVariant: 3-cols | 2-cols) */}
        <div
          className={`grid grid-cols-1 ${
            philosophyLayout === '2-cols' ? 'md:grid-cols-2' : 'md:grid-cols-3'
          } gap-5 mb-10`}
        >
          {philosophyCards.map((card, idx) => {
            const cardTitle = isEn && card.titleEn ? card.titleEn : card.title;
            const cardDesc = isEn && card.descEn ? card.descEn : card.desc;
            const num = String(idx + 1).padStart(2, '0');

            return (
              <div
                key={idx}
                className="p-6 sm:p-7 rounded-2xl bg-white dark:bg-forest-900 border terroir-rule shadow-subtle hover:shadow-elevated hover:border-accent-botanical/50 transition-all flex flex-col justify-between space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold tracking-widest text-accent-earth uppercase">
                    {num} · TERROIR
                  </span>
                  <div className="w-10 h-10 rounded-xl bg-moss-soft border terroir-rule flex items-center justify-center">
                    {renderPhilosophyIcon(card.iconName)}
                  </div>
                </div>
                <div className="space-y-2">
                  <h3 className="font-serif text-xl font-bold text-ink-primary">
                    {cardTitle}
                  </h3>
                  <p className="text-sm text-ink-muted leading-relaxed font-sans">
                    {cardDesc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="text-center">
          <Link
            href={isEn ? '/en/about' : '/gioi-thieu'}
            className="inline-flex items-center gap-2 text-sm font-sans font-semibold text-accent-botanical hover:underline py-2.5 px-5 rounded-xl bg-white dark:bg-forest-900 border terroir-rule shadow-subtle hover:border-accent-botanical/60 transition-colors"
          >
            <span>
              {isEn
                ? 'Explore brand story & 30 spatial plates'
                : 'Khám phá câu chuyện thương hiệu & 30 góc không gian'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );

  // 3. Featured Menu Section (with Quick 7-Category Discovery Strip — STRICTLY 0 DISH IMAGES)
  const renderFeaturedMenu = () => (
    <section
      key="featuredMenu"
      className="py-16 sm:py-24 bg-paper border-b border-forest-200/60 dark:border-forest-700/40"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Quick 7-Category Discovery Strip (Flatsome-inspired, strictly text + Lucide icons, 0 dish images) */}
        <div className="mb-12 pb-10 border-b terroir-rule">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-accent-earth font-bold">
                {isEn ? 'BROWSE BY CATEGORY • 7 COLLECTIONS' : 'KHÁM PHÁ NHANH • 7 NHÓM THỰC ĐƠN'}
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ink-primary mt-1">
                {isEn ? 'Choose Your Flavor Mood' : 'Chọn Nhanh Theo Hương Vị'}
              </h2>
            </div>
            <Link
              href={isEn ? '/en/menu' : '/thuc-don'}
              className="text-sm font-sans font-semibold text-accent-botanical hover:underline inline-flex items-center gap-1 self-start sm:self-auto"
            >
              <span>{isEn ? `All ${visibleMenu.length} items` : `Tất cả ${visibleMenu.length} món`}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {categoryTiles.map((cat) => {
              const IconComp = cat.icon;
              const catHref = isEn
                ? `/en/menu?cat=${encodeURIComponent(cat.id)}`
                : `/thuc-don?cat=${encodeURIComponent(cat.id)}`;
              return (
                <Link
                  key={cat.id}
                  href={catHref}
                  className="group p-3.5 rounded-2xl bg-white dark:bg-forest-900 border terroir-rule hover:border-accent-botanical shadow-subtle hover:shadow-elevated transition-all duration-200 flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-xl bg-moss-soft border terroir-rule flex items-center justify-center group-hover:bg-accent-botanical group-hover:border-accent-botanical transition-colors">
                      <IconComp className="w-4 h-4 text-accent-botanical group-hover:text-white transition-colors" />
                    </div>
                    <span className="text-xs font-mono font-bold text-ink-muted bg-moss-soft px-2 py-0.5 rounded-md">
                      {cat.count}
                    </span>
                  </div>
                  <div>
                    <span className="block font-serif text-sm font-bold text-ink-primary group-hover:text-accent-botanical transition-colors leading-snug">
                      {isEn ? cat.labelEn : cat.labelVi}
                    </span>
                    <span className="text-xs font-mono uppercase tracking-wider text-ink-muted">
                      {isEn ? `${cat.count} items` : `${cat.count} món`}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Signature Highlights Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div className="space-y-2">
            <div className="text-xs font-sans uppercase tracking-widest text-accent-botanical font-semibold flex items-center gap-2">
              <span className="w-6 h-px bg-accent-botanical" />
              <span>
                {isEn
                  ? (c?.menuEyebrowEn || 'SIGNATURE PICKS • WOOD-ROASTED & HERBAL')
                  : (c?.menuEyebrow || 'SIGNATURE PICKS • RANG MỘC & THẢO MỘC')}
              </span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink-primary">
              {isEn ? (c?.menuTitleEn || 'Authentic Dak Nong Flavors') : (c?.menuTitle || 'Hương Vị Đặc Trưng Đăk Nông')}
            </h2>
            <p className="text-sm sm:text-base text-ink-muted font-sans max-w-2xl">
              {isEn
                ? (c?.menuSubtitleEn || 'Top favorite handcrafted drinks recommended by guests at Cẩm Cù House.')
                : (c?.menuSubtitle || 'Những món đồ uống được thực khách yêu thích và đề xuất nhiều nhất tại Cẩm Cù House.')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
            {commerceEnabled && cartCount > 0 && (
              <button
                type="button"
                onClick={openCart}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent-earth text-white text-sm font-sans font-semibold hover:opacity-95 transition-opacity shadow-subtle"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{isEn ? `Cart (${cartCount})` : `Giỏ hàng (${cartCount})`}</span>
              </button>
            )}
            <Link
              href={isEn ? '/en/menu' : '/thuc-don'}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent-botanical text-white text-sm font-sans font-semibold hover:bg-forest-800 transition-colors shadow-subtle"
            >
              <span>{isEn ? 'View all 67 items' : 'Xem toàn bộ 67 món'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Editorial Text-Only BestSeller Grid (Respects home-featuredMenu layoutVariant: 3-cols | compact) */}
        <div
          className={`grid grid-cols-1 ${
            menuLayout === 'compact'
              ? 'max-w-4xl mx-auto gap-3.5'
              : 'md:grid-cols-2 lg:grid-cols-3 gap-5'
          }`}
        >
          {highlightedItems.map((item) => (
            <BestSellerCard
              key={item.id}
              item={item}
              isEn={isEn}
              commerceEnabled={commerceEnabled}
              justAdded={addedItemId === item.id}
              onQuickAdd={handleQuickAdd}
              compact={menuLayout === 'compact'}
            />
          ))}
        </div>
      </div>
    </section>
  );

  // 4. Featured Space Section
  const renderFeaturedSpace = () => (
    <section
      key="featuredSpace"
      className="py-16 sm:py-24 bg-moss-soft/45 dark:bg-forest-950/40 border-b border-forest-200/60 dark:border-forest-700/40"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="space-y-2">
            <div className="text-xs font-sans uppercase tracking-widest text-accent-botanical font-semibold flex items-center gap-2">
              <Camera className="w-3.5 h-3.5 text-accent-botanical" />
              <span>
                {isEn
                  ? (c?.spaceEyebrowEn || '30 SPATIAL PLATES • STREAMSIDE SANCTUARY')
                  : (c?.spaceEyebrow || '30 BẢN KHẮC KHÔNG GIAN • BỜ SUỐI & VƯỜN LAN')}
              </span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink-primary">
              {isEn ? (c?.spaceTitleEn || 'Photographic Sanctuary Plates') : (c?.spaceTitle || 'Không Gian Suối Mát & Hoa Cẩm Cù')}
            </h2>
            <p className="text-sm sm:text-base text-ink-muted font-sans max-w-2xl">
              {isEn
                ? (c?.spaceSubtitleEn || 'Visual documentation of our 4 streamside zones.')
                : (c?.spaceSubtitle || 'Trải nghiệm không gian suối mát rượi, bàn ghế gỗ mộc và giàn hoa lan Cẩm Cù tinh khôi.')}
            </p>
          </div>

          <Link
            href={isEn ? '/en/space' : '/khong-gian'}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-forest-900 border terroir-rule text-accent-botanical text-sm font-sans font-semibold hover:border-accent-botanical transition-colors shadow-subtle self-start md:self-auto"
          >
            <span>{isEn ? 'View all 30 plates' : 'Xem toàn bộ 30 bản khắc'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* 30-Plate Editorial Strip (Respects home-featuredSpace layoutVariant: masonry | carousel) */}
        <div
          className={
            spaceLayout === 'carousel'
              ? 'flex gap-5 overflow-x-auto snap-x snap-mandatory pb-4'
              : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
          }
        >
          {featuredPlates.map((plate, idx) => {
            const figNum = plate.id.replace(/[^0-9]/g, '').padStart(2, '0');
            const imgSrc = plate.imageUrl || `/uploads/gallery/fig-${figNum || '01'}.jpg`;
            const title = isEn && plate.titleEn ? plate.titleEn : plate.titleVi;
            const location = isEn && plate.locationEn ? plate.locationEn : plate.locationVi;
            const isCarousel = spaceLayout === 'carousel';

            return (
              <ScrollLayoutCard3D
                key={plate.id}
                delay={(idx % 3) * 0.06}
                className={
                  isCarousel
                    ? 'min-w-[280px] sm:min-w-[340px] max-w-[360px] shrink-0 snap-start'
                    : idx === 0
                    ? 'lg:col-span-2'
                    : ''
                }
              >
                <Link href={isEn ? '/en/space' : '/khong-gian'} className="group block h-full">
                  <div className="h-full bg-white dark:bg-forest-900 rounded-2xl border terroir-rule overflow-hidden shadow-subtle hover:shadow-elevated hover:border-accent-botanical/50 transition-all duration-200 flex flex-col justify-between">
                    <div
                      className={`relative ${
                        !isCarousel && idx === 0 ? 'aspect-[16/9]' : 'aspect-[3/2]'
                      } overflow-hidden bg-moss-soft`}
                    >
                      <img
                        src={imgSrc}
                        alt={title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/65 via-black/20 to-transparent pointer-events-none" />
                      <div className="absolute top-3 left-3 bg-black/75 backdrop-blur-md px-2.5 py-1 rounded-md text-xs uppercase font-mono font-bold text-white border border-white/20">
                        {plate.id}
                      </div>
                    </div>
                    <div className="p-4 sm:p-5 space-y-1.5">
                      <div className="text-sm font-sans text-accent-earth flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-accent-botanical shrink-0" />
                        <span className="truncate">{location}</span>
                      </div>
                      <h3 className="font-serif text-lg font-bold text-ink-primary group-hover:text-accent-botanical transition-colors leading-snug">
                        {title}
                      </h3>
                    </div>
                  </div>
                </Link>
              </ScrollLayoutCard3D>
            );
          })}
        </div>
      </div>
    </section>
  );

  // 5. Featured Reviews Section
  const renderFeaturedReviews = () => (
    <section
      key="featuredReviews"
      className="py-16 sm:py-24 bg-paper border-b border-forest-200/60 dark:border-forest-700/40"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="space-y-2">
            <div className="text-xs font-sans uppercase tracking-widest text-accent-botanical font-semibold flex items-center gap-2">
              <Heart className="w-3.5 h-3.5" />
              <span>
                {approvedCount > 0
                  ? isEn
                    ? `VERIFIED GUEST REVIEWS • ${recommendedPercent}% RECOMMENDED`
                    : `CẢM NHẬN THỰC KHÁCH • ${recommendedPercent}% ĐỀ XUẤT`
                  : isEn
                  ? (c?.reviewsEyebrowEn || 'VERIFIED GUEST REVIEWS')
                  : (c?.reviewsEyebrow || 'CẢM NHẬN THỰC KHÁCH')}
              </span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink-primary">
              {isEn
                ? (c?.reviewsTitleEn || 'Voices From Beside The Stream')
                : (c?.reviewsTitle || 'Những Lời Chia Sẻ Ấm Áp Bên Suối')}
            </h2>
            <p className="text-sm sm:text-base text-ink-muted font-sans max-w-2xl">
              {(() => {
                const rawSub = isEn
                  ? (c?.reviewsSubtitleEn || 'Verified guest reviews from travelers and locals visiting Cẩm Cù House.')
                  : (c?.reviewsSubtitle || 'Đánh giá chân thực từ thực khách địa phương và du khách gần xa khi ghé thăm quán.');
                if (
                  approvedCount === 0 &&
                  (rawSub.includes('100%') || rawSub.includes('Đề xuất') || rawSub.includes('Recommended'))
                ) {
                  return isEn
                    ? 'Authentic reviews submitted directly by visitors to Cẩm Cù House.'
                    : 'Những lời chia sẻ chân thực từ chính thực khách sau khi ghé thăm quán.';
                }
                return rawSub;
              })()}
            </p>
          </div>

          <Link
            href={isEn ? '/en/reviews' : '/khach-hang'}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-forest-900 border terroir-rule text-accent-botanical text-sm font-sans font-semibold hover:border-accent-botanical transition-colors shadow-subtle self-start md:self-auto"
          >
            <span>{isEn ? 'View all reviews & stories' : 'Xem toàn bộ cảm nhận & dấu ấn'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <ReviewShowcase3 comments={comments} settings={s} />
      </div>
    </section>
  );

  // 6. Featured Events & Happenings Section
  const renderFeaturedEvents = () => (
    <section
      key="featuredEvents"
      className="py-16 sm:py-24 bg-moss-soft/45 dark:bg-forest-950/40 border-b border-forest-200/60 dark:border-forest-700/40"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
          <div className="text-xs font-sans uppercase tracking-widest text-accent-botanical font-semibold flex items-center justify-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-accent-botanical" />
            <span>
              {isEn ? (c?.newsEyebrowEn || 'STREAMSIDE HAPPENINGS & LIFE') : (c?.newsEyebrow || 'SỰ KIỆN & NHỊP SỐNG BÊN SUỐI')}
            </span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink-primary">
            {isEn ? (c?.newsTitleEn || 'Happenings & Seasonal Programs') : (c?.newsTitle || 'Hoạt Động & Sự Kiện Theo Mùa')}
          </h2>
          <p className="text-sm sm:text-base text-ink-muted font-sans">
            {isEn
              ? (c?.newsSubtitleEn || 'Stay updated with peaceful happenings and warm gatherings by the stream.')
              : (c?.newsSubtitle || 'Cập nhật lịch hoạt động và những chương trình ấm cúng tại quán.')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {activeEvents.map((ev, idx) => {
            const evTitle = isEn && ev.titleEn ? ev.titleEn : ev.title;
            const evSubtitle = isEn && ev.subtitleEn ? ev.subtitleEn : ev.subtitle;
            const evBadge = isEn && ev.badgeEn ? ev.badgeEn : (ev.badge || 'Event');
            const evSchedule = isEn && ev.dateOrScheduleEn ? ev.dateOrScheduleEn : ev.dateOrSchedule;
            const evDesc = isEn && ev.descriptionEn ? ev.descriptionEn : ev.description;
            const articleHref = isEn
              ? `/en/news/${(ev as any).slug || ev.id}`
              : `/tin-tuc/${(ev as any).slug || ev.id}`;

            return (
              <ScrollLayoutCard3D key={ev.id} delay={(idx % 3) * 0.08} className="h-full">
                <article className="h-full rounded-2xl bg-white dark:bg-forest-900 border terroir-rule shadow-subtle hover:shadow-elevated hover:border-accent-botanical/50 transition-all flex flex-col justify-between overflow-hidden group">
                  {ev.imageUrl && (
                    <Link href={articleHref} className="block h-48 w-full bg-moss-soft relative overflow-hidden">
                      <img
                        src={ev.imageUrl}
                        alt={evTitle}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
                      <span className="absolute top-3 left-3 text-xs font-mono uppercase font-bold text-white bg-black/75 backdrop-blur-md px-2.5 py-1 rounded-md border border-white/20">
                        {evBadge}
                      </span>
                    </Link>
                  )}

                  <div className="p-6 space-y-3 flex-1">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      {!ev.imageUrl && (
                        <span className="text-xs font-mono uppercase font-bold text-accent-botanical bg-moss-soft px-2.5 py-1 rounded-md border terroir-rule">
                          {evBadge}
                        </span>
                      )}
                      <span className="text-sm font-sans text-ink-muted flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-accent-botanical shrink-0" />
                        <span>{evSchedule}</span>
                      </span>
                    </div>

                    <h3 className="font-serif text-xl font-bold text-ink-primary leading-snug">
                      <Link href={articleHref} className="hover:text-accent-botanical transition-colors">
                        {evTitle}
                      </Link>
                    </h3>

                    {evSubtitle && (
                      <p className="text-sm font-sans text-accent-earth font-semibold">
                        {evSubtitle}
                      </p>
                    )}

                    <p className="text-sm text-ink-muted leading-relaxed font-sans line-clamp-3">
                      {evDesc}
                    </p>
                  </div>

                  <div className="px-6 pb-6 pt-0">
                    <div className="pt-4 border-t border-forest-100 dark:border-forest-800 flex items-center justify-between gap-2 text-sm">
                      <Link
                        href={articleHref}
                        className="text-accent-botanical font-semibold hover:underline inline-flex items-center gap-1 font-sans"
                      >
                        <span>{isEn ? 'Read more' : 'Xem chi tiết'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                      <a
                        href="tel:0382851688"
                        className="text-ink-muted hover:text-accent-botanical font-medium inline-flex items-center gap-1 font-sans transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5 text-accent-botanical" />
                        <span>038 285 1688</span>
                      </a>
                    </div>
                  </div>
                </article>
              </ScrollLayoutCard3D>
            );
          })}
        </div>

        {/* Action Link to /su-kien or /en/news */}
        <div className="mt-10 text-center">
          <Link
            href={isEn ? '/en/news' : '/su-kien'}
            className="inline-flex items-center gap-2 px-6 py-3.5 bg-white dark:bg-forest-900 border terroir-rule text-ink-primary hover:border-accent-botanical hover:text-accent-botanical rounded-xl text-sm font-sans font-semibold transition-all shadow-subtle active:scale-95"
          >
            <Sparkles className="w-4 h-4 text-accent-botanical" />
            <span>{isEn ? 'View all events & happenings by the stream' : 'Xem tất cả sự kiện & hoạt động bên suối'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );

  // 7. CTA Banner Section
  const renderCtaBanner = () => {
    const rawCtaHref = c?.homeCtaBannerBtnLink?.trim();
    const bannerTarget = rawCtaHref
      ? resolveLocalizedHref(rawCtaHref, s.links.googleMaps)
      : { href: s.links.googleMaps, external: true };

    return (
      <section
        key="ctaBanner"
        className="py-16 sm:py-20 bg-[#16231B] dark:bg-[#17221B] text-white relative overflow-hidden border-t border-white/10"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-8 relative z-10">
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <span className="text-xs font-mono uppercase tracking-widest text-emerald-300 font-semibold inline-block">
              {isEn ? 'STREAM SANCTUARY VISIT • 11.99° N, 107.69° E' : 'CHÀO ĐÓN BẠN GHÉ THĂM • 11.99° N, 107.69° E'}
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight">
              {isEn
                ? (c?.homeCtaBannerTitleEn || 'Visit Cẩm Cù House This Weekend')
                : (c?.homeCtaBannerTitle || 'Ghé Thăm Cẩm Cù House Cuối Tuần Này')}
            </h2>
            <p className="text-sm sm:text-base text-[#DCE6DF] leading-relaxed max-w-xl mx-auto font-sans">
              {isEn
                ? (c?.homeCtaBannerDescEn || 'Savor wood-roasted basalt coffee, listen to bubbling streams, and immerse in pristine cool nature.')
                : (c?.homeCtaBannerDesc || 'Thưởng thức cà phê mộc bazan, lắng nghe tiếng suối reo và tận hưởng không khí trong lành nguyên bản.')}
            </p>
            <p className="text-sm font-mono text-emerald-200/95">
              {isEn
                ? 'Mon–Thu: 07:00–18:00 · Fri–Sun: 07:00–22:00'
                : 'Thứ 2–5: 07:00–18:00 · Thứ 6–CN: 07:00–22:00'}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3.5 pt-4">
              <a href="tel:0382851688">
                <MagneticButton className="px-6 py-3.5 bg-emerald-700 hover:bg-emerald-800 text-white font-sans font-semibold text-sm rounded-xl shadow-lg flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  <span>Hotline: 038 285 1688</span>
                </MagneticButton>
              </a>

              {bannerTarget.external ? (
                <a href={bannerTarget.href} target="_blank" rel="noopener noreferrer">
                  <MagneticButton
                    sheen={false}
                    className="px-6 py-3.5 bg-white/10 hover:bg-white/20 text-white border border-white/25 font-sans font-semibold text-sm rounded-xl flex items-center gap-2"
                  >
                    <Compass className="w-4 h-4 text-emerald-300" />
                    <span>
                      {isEn
                        ? (c?.homeCtaBannerBtnTextEn || 'Get Directions (Google Maps)')
                        : (c?.homeCtaBannerBtnText || 'Xem Chỉ Đường (Google Maps)')}
                    </span>
                  </MagneticButton>
                </a>
              ) : (
                <Link href={bannerTarget.href}>
                  <MagneticButton
                    sheen={false}
                    className="px-6 py-3.5 bg-white/10 hover:bg-white/20 text-white border border-white/25 font-sans font-semibold text-sm rounded-xl flex items-center gap-2"
                  >
                    <Compass className="w-4 h-4 text-emerald-300" />
                    <span>
                      {isEn
                        ? (c?.homeCtaBannerBtnTextEn || 'Get Directions (Google Maps)')
                        : (c?.homeCtaBannerBtnText || 'Xem Chỉ Đường (Google Maps)')}
                    </span>
                  </MagneticButton>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  };

  return (
    <main className="min-h-screen pt-[72px] bg-paper text-ink-primary">
      {homeOrder.map((sectionId) => {
        if (!isSectionVisible(sectionId)) return null;
        switch (sectionId) {
          case 'hero':
            return renderHero();
          case 'philosophy':
            return renderPhilosophy();
          case 'featuredMenu':
            return renderFeaturedMenu();
          case 'featuredSpace':
            return renderFeaturedSpace();
          case 'featuredReviews':
            return renderFeaturedReviews();
          case 'featuredEvents':
            return renderFeaturedEvents();
          case 'ctaBanner':
            return renderCtaBanner();
          default:
            return null;
        }
      })}

      <FooterSection />
    </main>
  );
}
