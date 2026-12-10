'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import {
  Search,
  Sparkles,
  Coffee,
  Leaf,
  Citrus,
  Sun,
  Flame,
  Utensils,
  Phone,
  Clock,
  Info,
  ShoppingBag,
  X,
  Check,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  ArrowRight,
  Tag,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '@/context/AppContext';
import { CategoryId, MenuItem } from '@/types';
import { EDITORIAL_EASE } from '@/components/motion/EditorialMotion';
import { InteractiveTiltCard } from '@/components/motion/VividMotion';

type PriceRangeId = 'all' | 'under30' | '30to50' | 'over50';
type MoodId = 'all' | 'alert' | 'warm' | 'refresh' | 'food';

const VALID_CATEGORIES: ReadonlyArray<CategoryId> = [
  'coffee',
  'tea',
  'smoothie',
  'juice',
  'soda-yogurt',
  'other',
  'food',
];

function getEffectiveItemPrice(item: MenuItem): number {
  return item.salePriceVnd && item.salePriceVnd < item.price ? item.salePriceVnd : item.price;
}

function matchesPriceRange(price: number, range: PriceRangeId): boolean {
  if (range === 'under30') return price < 30000;
  if (range === '30to50') return price >= 30000 && price <= 50000;
  if (range === 'over50') return price > 50000;
  return true;
}

function MenuItemCard({
  item,
  isEn,
  usdRate = 25000,
  showPrices = true,
  currencyMode = 'vnd',
  commerceEnabled = false,
  onSelectDish,
  onAddToCart,
  justAdded = false,
}: {
  item: MenuItem;
  isEn: boolean;
  usdRate?: number;
  showPrices?: boolean;
  currencyMode?: 'vnd' | 'usd';
  commerceEnabled?: boolean;
  onSelectDish?: (item: MenuItem) => void;
  onAddToCart?: (item: MenuItem) => void;
  justAdded?: boolean;
}) {
  const isAvailable =
    item.inStock !== false && item.isAvailable !== false && item.allowOrdering !== false;
  const name =
    isEn && item.nameEn
      ? item.nameEn
      : item.vietnameseTitle || (item as unknown as { nameVi?: string }).nameVi || item.name;
  const highlight = isEn && item.highlightEn ? item.highlightEn : item.highlight;
  const rawNote = isEn && item.editorialNoteEn ? item.editorialNoteEn : item.editorialNote;
  const note =
    isEn && rawNote === 'Rang củi thơm nồng đượm vị Đăk Nông'
      ? 'Wood-roasted Dak Nong aroma'
      : rawNote;
  const desc =
    isEn && item.descriptionEn
      ? item.descriptionEn
      : item.description || (item as unknown as { descVi?: string }).descVi || '';
  const variants =
    isEn && item.variantsEn && item.variantsEn.length > 0 ? item.variantsEn : item.variants;

  const hasSale = Boolean(item.salePriceVnd && item.salePriceVnd > 0 && item.salePriceVnd < item.price);
  const salePercent = hasSale && item.price > 0
    ? Math.max(1, Math.round(((item.price - (item.salePriceVnd || 0)) / item.price) * 100))
    : 0;
  const usdPrice = (item.price / (usdRate || 25000)).toFixed(2);
  const saleUsdPrice = hasSale
    ? ((item.salePriceVnd || item.price) / (usdRate || 25000)).toFixed(2)
    : null;
  const detailHref = isEn
    ? `/en/menu/${encodeURIComponent(item.id)}`
    : `/thuc-don/${encodeURIComponent(item.id)}`;

  return (
    <InteractiveTiltCard maxTilt={1.8} spotlight={true} className="h-full">
      <div
        className={`p-5 sm:p-6 rounded-xl bg-white dark:bg-forest-900 border transition-all duration-200 flex flex-col justify-between h-full ${
          isAvailable
            ? 'terroir-rule hover:border-accent-botanical/70 shadow-subtle'
            : 'border-red-200/80 dark:border-red-900/60 bg-red-50/30 dark:bg-red-950/20 opacity-85'
        }`}
      >
        <div>
          {/* Top badges row */}
          {(highlight || hasSale || !isAvailable) && (
            <div className="flex items-center gap-1.5 flex-wrap mb-2.5">
              {hasSale && (
                <span className="text-xs font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-accent-earth text-white font-bold inline-flex items-center gap-1">
                  <Tag className="w-3 h-3" />
                  <span>-{salePercent}%</span>
                </span>
              )}
              {highlight && (
                <span className="text-xs font-mono uppercase tracking-wider text-accent-earth bg-moss-soft border terroir-rule px-2 py-0.5 rounded font-semibold inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span>{highlight}</span>
                </span>
              )}
              {!isAvailable && (
                <span className="text-xs font-mono uppercase text-red-700 dark:text-red-200 bg-red-100 dark:bg-red-950/70 border border-red-200 dark:border-red-800 px-2 py-0.5 rounded font-bold">
                  {isEn ? 'Sold Out' : 'Tạm hết món'}
                </span>
              )}
            </div>
          )}

          {/* Title & Dotted Leader & Monospace Price Header */}
          <div className="flex items-baseline justify-between gap-3 mb-2">
            <div className="flex-1 min-w-0">
              <h3 className="font-serif text-lg sm:text-xl font-bold text-ink-primary tracking-tight leading-snug">
                <Link
                  href={detailHref}
                  className="hover:text-accent-botanical transition-colors focus:outline-none focus-visible:underline"
                >
                  {name}
                </Link>
              </h3>
              {note && (
                <p className="text-sm font-serif italic text-accent-earth mt-1">
                  {note}
                </p>
              )}
            </div>

            <span className="hidden sm:block w-6 border-b border-dotted border-ink-primary/25 self-center shrink-0" />

            {/* Price */}
            <div className="flex flex-col items-end shrink-0 whitespace-nowrap">
              {showPrices && (
                <>
                  {hasSale && item.salePriceVnd ? (
                    <div className="flex flex-col items-end">
                      <span className="font-mono text-base sm:text-lg font-bold text-accent-earth">
                        {currencyMode === 'usd'
                          ? `$${saleUsdPrice}`
                          : `${item.salePriceVnd.toLocaleString('vi-VN')}₫`}
                      </span>
                      <span className="font-mono text-sm text-ink-muted line-through">
                        {currencyMode === 'usd'
                          ? `$${usdPrice}`
                          : `${item.price.toLocaleString('vi-VN')}₫`}
                      </span>
                    </div>
                  ) : (
                    <span className="font-mono text-base sm:text-lg font-bold text-accent-botanical">
                      {currencyMode === 'usd'
                        ? `$${usdPrice} USD`
                        : item.priceDisplay || `${item.price.toLocaleString('vi-VN')}₫`}
                    </span>
                  )}
                </>
              )}
              {showPrices && isEn && currencyMode === 'vnd' && (
                <span className="block text-xs uppercase font-mono text-ink-muted">
                  ~ ${usdPrice} USD
                </span>
              )}
            </div>
          </div>

          {/* Description */}
          <p className="text-[14px] text-ink-muted leading-relaxed mb-3 font-sans">
            {desc}
          </p>

          {/* Terroir / Origin & Tasting Notes Spec Line (Text-Only) */}
          {(item.originRegion || item.tastingNotes || item.servingSize) && (
            <div className="mb-3 flex flex-wrap items-center gap-1.5 text-sm font-sans text-ink-muted">
              {item.originRegion && (
                <span className="px-2.5 py-0.5 rounded bg-moss-soft border terroir-rule text-accent-earth font-medium">
                  {item.originRegion}
                </span>
              )}
              {item.tastingNotes && (
                <span className="px-2.5 py-0.5 rounded bg-moss-soft border terroir-rule text-ink-primary">
                  {item.tastingNotes}
                </span>
              )}
              {item.servingSize && (
                <span className="text-sm font-sans text-ink-muted">
                  · {item.servingSize}
                </span>
              )}
            </div>
          )}

          {/* Available Variant Chips Preview */}
          {variants && variants.length > 0 && (
            <div className="pt-2.5 border-t terroir-rule flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-sans text-ink-muted mr-0.5">
                {isEn ? 'Options:' : 'Tùy chọn:'}
              </span>
              {variants.map((v) => {
                const vName =
                  isEn && v.name === 'Cà phê Đen'
                    ? 'Black Coffee'
                    : isEn && v.name === 'Cà phê Sữa'
                    ? 'Milk Coffee'
                    : v.name;
                return (
                  <span
                    key={v.id}
                    className="px-2.5 py-0.5 rounded bg-moss-soft text-ink-primary text-sm font-sans border terroir-rule"
                  >
                    {vName}{' '}
                    {showPrices &&
                      (currencyMode === 'usd'
                        ? `• $${(v.price / (usdRate || 25000)).toFixed(2)}`
                        : `• ${v.price.toLocaleString('vi-VN')}₫`)}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Card Footer Actions */}
        <div className="mt-4 pt-3.5 border-t terroir-rule flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onSelectDish?.(item)}
              className="text-sm font-sans font-semibold text-accent-botanical hover:underline"
            >
              {isEn ? 'Quick view' : 'Xem nhanh'}
            </button>
            <span className="text-ink-muted/50" aria-hidden="true">
              ·
            </span>
            <Link
              href={detailHref}
              className="text-sm font-sans font-semibold text-accent-earth hover:underline"
            >
              {isEn ? 'Details →' : 'Chi tiết →'}
            </Link>
          </div>

          {commerceEnabled && isAvailable && (
            <button
              type="button"
              onClick={() => onAddToCart?.(item)}
              className="px-4 py-2 rounded-lg bg-accent-botanical text-white text-sm font-sans font-semibold inline-flex items-center gap-1.5 hover:opacity-90 active:scale-[0.98] transition-all shadow-xs"
            >
              {justAdded ? (
                <Check className="w-4 h-4" />
              ) : (
                <ShoppingBag className="w-4 h-4" />
              )}
              <span>
                {justAdded
                  ? isEn
                    ? 'Added ✓'
                    : 'Đã thêm ✓'
                  : isEn
                  ? '+ Add to Cart'
                  : '+ Thêm vào giỏ'}
              </span>
            </button>
          )}
        </div>
      </div>
    </InteractiveTiltCard>
  );
}

export default function MenuSection() {
  const { data, content, language, addToCart, cartCount, cartSubtotal, openCart } = useApp();
  const c = content || data.content;
  const isEn = language === 'en';
  const commerceEnabled = Boolean(
    data.commerceSettings?.commerceEnabled ?? data.settings?.commerceEnabled ?? false
  );
  const checkoutHref = isEn ? '/en/checkout' : '/thanh-toan';
  const usdRate = data.settings.usdExchangeRate || 25000;

  const [selectedDish, setSelectedDish] = useState<MenuItem | null>(null);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const menuLayout = c?.sectionLayouts?.['menu-filterAndSearch'] || 'tabs-horizontal';
  const isGroupedLayout = menuLayout === 'grouped';

  const [activeCategory, setActiveCategory] = useState<CategoryId | 'all'>('coffee');
  const [userPickedCategory, setUserPickedCategory] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMood, setSelectedMood] = useState<MoodId>('all');
  const [selectedPriceRange, setSelectedPriceRange] = useState<PriceRangeId>('all');
  const [currencyMode, setCurrencyMode] = useState<'vnd' | 'usd'>('vnd');

  // Safely read ?cat=<categoryId> from URL search params without useSearchParams Suspense issues
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const applyCatFromUrl = () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const cat = params.get('cat')?.trim().toLowerCase();
        if (!cat) return;
        if (cat === 'all') {
          setActiveCategory('all');
          setUserPickedCategory(true);
        } else if (VALID_CATEGORIES.includes(cat as CategoryId)) {
          setActiveCategory(cat as CategoryId);
          setUserPickedCategory(true);
        }
      } catch {
        // ignore URL parsing errors
      }
    };
    applyCatFromUrl();
    window.addEventListener('popstate', applyCatFromUrl);
    return () => window.removeEventListener('popstate', applyCatFromUrl);
  }, []);

  useEffect(() => {
    setSelectedVariantIdx(0);
  }, [selectedDish?.id]);

  useEffect(() => {
    if (!selectedDish) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedDish(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedDish]);

  const handleQuickAdd = (dish: MenuItem, variantIndex?: number) => {
    const activeDbVariants = (dish.variantsList || []).filter((v) => v.isActive !== false);
    const chosenDbVariant =
      activeDbVariants.length > 0
        ? activeDbVariants[Math.max(0, Math.min(activeDbVariants.length - 1, variantIndex ?? 0))]
        : undefined;

    const legacyVi = dish.variants || [];
    const legacyDisplay =
      isEn && dish.variantsEn && dish.variantsEn.length > 0 ? dish.variantsEn : legacyVi;
    const safeIdx = Math.max(0, Math.min(Math.max(0, legacyDisplay.length - 1), variantIndex ?? 0));
    const chosenLegacy = legacyDisplay.length > 0 ? legacyDisplay[safeIdx] : undefined;
    const canonicalLegacyName = legacyVi[safeIdx]?.name || chosenLegacy?.name;

    const basePrice = getEffectiveItemPrice(dish);
    let unitPrice = basePrice;
    let variantId: string | undefined;
    let variantName: string | undefined;

    if (chosenDbVariant) {
      unitPrice =
        chosenDbVariant.salePriceVnd && chosenDbVariant.salePriceVnd < chosenDbVariant.priceVnd
          ? chosenDbVariant.salePriceVnd
          : chosenDbVariant.priceVnd;
      variantId = chosenDbVariant.id;
      variantName =
        isEn && chosenDbVariant.nameEn ? chosenDbVariant.nameEn : chosenDbVariant.nameVi;
    } else if (chosenLegacy) {
      unitPrice = chosenLegacy.price;
      variantName = canonicalLegacyName;
    }

    addToCart(
      {
        menuItemId: dish.id,
        variantId,
        nameVi:
          dish.vietnameseTitle ||
          (dish as unknown as { nameVi?: string }).nameVi ||
          dish.name,
        nameEn: dish.nameEn,
        variantName,
        unitPrice,
      },
      1
    );
    setAddedId(dish.id);
    window.setTimeout(() => {
      setAddedId((curr) => (curr === dish.id ? null : curr));
    }, 1500);
  };

  const menuEyebrow =
    isEn && c?.menuEyebrowEn
      ? c.menuEyebrowEn
      : c?.menuEyebrow || 'EDITORIAL TEXT-ONLY MENU • 100% CẨM CÙ HOUSE';
  const menuTitle =
    isEn && c?.menuTitleEn
      ? c.menuTitleEn
      : c?.menuTitle || (isEn ? 'Botanical Eco-Menu' : 'Thực Đơn Sinh Thái');
  const menuSubtitle = isEn && c?.menuSubtitleEn ? c.menuSubtitleEn : c?.menuSubtitle;
  const menuIntro =
    isEn && c?.menuIntroEn
      ? c.menuIntroEn
      : c?.menuIntro ||
        (isEn
          ? 'Carefully crafted from rich Dak Nong agricultural harvests, traditionally wood-roasted and hand-brewed in small artisan batches.'
          : 'Được tinh tuyển từ nguồn nông sản Đăk Nông trù phú, rang củi mộc và pha chế thủ công tỉ mỉ từng mẻ nhỏ.');
  const menuNotice =
    isEn && c?.menuNoticeEn
      ? c.menuNoticeEn
      : c?.menuNotice ||
        (isEn
          ? 'Call our baristas directly 15–20 minutes in advance so we can prepare your fresh drinks and hot food with supreme care.'
          : 'Quý khách có thể gọi điện thoại trực tiếp trước 15–20 phút để quán chuẩn bị chu đáo thức uống và đồ ăn mang về luôn tươi mới.');

  const showPrices = c?.menuShowPrices !== false;
  const dietaryNote =
    isEn && c?.menuDietaryNoteEn
      ? c.menuDietaryNoteEn
      : c?.menuDietaryNote ||
        '100% Cà phê rang mộc tự nhiên • Nông sản địa phương Gia Nghĩa • Thảo mộc hái tươi mỗi sáng';
  const currencyNote =
    isEn && c?.menuCurrencyNoteEn
      ? c.menuCurrencyNoteEn
      : c?.menuCurrencyNote ||
        'Đơn vị tính: VNĐ (Đã bao gồm VAT). Hỗ trợ thanh toán tiền mặt & chuyển khoản VietQR.';

  const effectiveCategory: CategoryId | 'all' =
    isGroupedLayout && !userPickedCategory ? 'all' : activeCategory;

  const categories = useMemo(
    () => [
      { id: 'coffee' as CategoryId, label: isEn ? 'Coffee' : 'Cà phê', icon: Coffee },
      { id: 'tea' as CategoryId, label: isEn ? 'Herbal Tea' : 'Trà & Thảo mộc', icon: Leaf },
      { id: 'smoothie' as CategoryId, label: isEn ? 'Smoothie' : 'Sinh tố', icon: Citrus },
      { id: 'juice' as CategoryId, label: isEn ? 'Fresh Juice' : 'Nước ép', icon: Sun },
      {
        id: 'soda-yogurt' as CategoryId,
        label: isEn ? 'Soda & Yogurt' : 'Soda / Sữa chua',
        icon: Sparkles,
      },
      { id: 'other' as CategoryId, label: isEn ? 'Other Drinks' : 'Thức uống khác', icon: Flame },
      {
        id: 'food' as CategoryId,
        label: isEn ? 'Food & Snacks' : 'Đồ ăn no & Ăn vặt',
        icon: Utensils,
      },
    ],
    [isEn]
  );

  const priceRanges: Array<{ id: PriceRangeId; label: string }> = useMemo(
    () => [
      { id: 'all', label: isEn ? 'All Prices' : 'Tất cả mức giá' },
      { id: 'under30', label: isEn ? 'Under 30,000₫' : 'Dưới 30.000₫' },
      { id: '30to50', label: isEn ? '30,000₫ – 50,000₫' : '30.000₫ – 50.000₫' },
      { id: 'over50', label: isEn ? 'Over 50,000₫' : 'Trên 50.000₫' },
    ],
    [isEn]
  );

  const moodFilters: Array<{ id: MoodId; label: string }> = useMemo(
    () => [
      { id: 'all', label: isEn ? 'All Moods' : 'Tất cả nhu cầu' },
      { id: 'alert', label: isEn ? 'Alert & Focus' : 'Tỉnh táo' },
      { id: 'warm', label: isEn ? 'Warm & Soothing' : 'Thảo mộc ấm' },
      { id: 'refresh', label: isEn ? 'Cool & Refreshing' : 'Giải nhiệt' },
      { id: 'food', label: isEn ? 'Meals & Snacks' : 'Đồ ăn no' },
    ],
    [isEn]
  );

  const visibleMenu = useMemo(
    () => data.menu.filter((item) => item.isVisible !== false),
    [data.menu]
  );

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { all: visibleMenu.length };
    for (const cat of categories) {
      map[cat.id] = 0;
    }
    for (const item of visibleMenu) {
      map[item.categoryId] = (map[item.categoryId] || 0) + 1;
    }
    return map;
  }, [visibleMenu, categories]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return visibleMenu.filter((item) => {
      if (effectiveCategory !== 'all' && item.categoryId !== effectiveCategory) {
        return false;
      }
      if (selectedMood !== 'all' && (!item.moodTags || !item.moodTags.includes(selectedMood))) {
        return false;
      }
      if (selectedPriceRange !== 'all') {
        const effPrice = getEffectiveItemPrice(item);
        if (!matchesPriceRange(effPrice, selectedPriceRange)) {
          return false;
        }
      }
      if (q) {
        const matchTitle = item.vietnameseTitle?.toLowerCase().includes(q);
        const matchName = item.name?.toLowerCase().includes(q);
        const matchNameEn = item.nameEn?.toLowerCase().includes(q);
        const matchDesc = item.description?.toLowerCase().includes(q);
        const matchDescEn = item.descriptionEn?.toLowerCase().includes(q);
        const matchIngredients = item.ingredients?.some((ing) => ing.toLowerCase().includes(q));
        if (
          !matchTitle &&
          !matchName &&
          !matchNameEn &&
          !matchDesc &&
          !matchDescEn &&
          !matchIngredients
        ) {
          return false;
        }
      }
      return true;
    });
  }, [visibleMenu, effectiveCategory, selectedMood, selectedPriceRange, searchQuery]);

  const activeFilterCount =
    (selectedPriceRange !== 'all' ? 1 : 0) +
    (selectedMood !== 'all' ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  const resetAllFilters = () => {
    setSearchQuery('');
    setSelectedMood('all');
    setSelectedPriceRange('all');
  };

  const selectCategory = (catId: CategoryId | 'all') => {
    setUserPickedCategory(true);
    setActiveCategory(catId);
  };

  // Universal Section Order & Visibility Resolution
  const defaultMenuOrder = ['header', 'filterAndSearch', 'dietaryNote', 'bbqBanner'];
  const menuOrder =
    c?.menuSectionOrder && Array.isArray(c.menuSectionOrder) && c.menuSectionOrder.length > 0
      ? c.menuSectionOrder
      : defaultMenuOrder;

  const isSectionVisible = (id: string) => {
    if (c?.sectionVisibility && c.sectionVisibility['menu-' + id] === false) return false;
    if (id === 'bbqBanner' && c?.showMenuBbqBanner === false) return false;
    return true;
  };

  /* ========================================================= */
  /* SECTION RENDERERS                                         */
  /* ========================================================= */

  // 1. Header
  const renderHeader = () => (
    <div key="header" className="text-center max-w-3xl mx-auto mb-8 sm:mb-10 space-y-3">
      <div className="text-xs font-sans uppercase tracking-widest text-accent-botanical font-semibold flex items-center justify-center gap-2">
        <span className="w-6 h-px bg-accent-botanical" />
        <span>{menuEyebrow}</span>
        <span className="w-6 h-px bg-accent-botanical" />
      </div>
      <h1 className="font-serif text-4xl sm:text-5xl font-bold text-ink-primary">
        {menuTitle}
      </h1>
      {menuSubtitle && (
        <p className="font-serif text-base italic text-accent-earth">{menuSubtitle}</p>
      )}
      <p className="text-[15px] text-ink-muted leading-relaxed font-sans">{menuIntro}</p>
    </div>
  );

  // 2. Flatsome-Inspired 2-Zone Shop Filter & Menu Canvas
  const renderFilterAndSearch = () => (
    <React.Fragment key="filterAndSearch">
      {/* Mobile (<lg) Sticky Horizontal Category Pills + Collapsible Filter Drawer */}
      <div className="lg:hidden sticky top-[72px] z-30 bg-paper/95 backdrop-blur-sm py-3 -mx-4 px-4 sm:-mx-8 sm:px-8 border-y terroir-rule mb-5 space-y-2.5">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {isGroupedLayout && (
            <button
              type="button"
              onClick={() => selectCategory('all')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                effectiveCategory === 'all'
                  ? 'bg-accent-botanical text-white font-semibold shadow-xs'
                  : 'bg-white dark:bg-forest-900 text-ink-primary border terroir-rule'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? 'All' : 'Tất cả'}</span>
              <span
                className={`text-xs font-mono ${
                  effectiveCategory === 'all' ? 'text-white/90' : 'text-ink-muted'
                }`}
              >
                ({categoryCounts.all})
              </span>
            </button>
          )}
          {categories.map((cat) => {
            const Icon = cat.icon;
            const isActive = effectiveCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => selectCategory(cat.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-accent-botanical text-white font-semibold shadow-xs'
                    : 'bg-white dark:bg-forest-900 text-ink-primary border terroir-rule'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{cat.label}</span>
                <span
                  className={`text-xs font-mono ${
                    isActive ? 'text-white/90' : 'text-ink-muted'
                  }`}
                >
                  ({categoryCounts[cat.id] || 0})
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            aria-expanded={mobileFiltersOpen}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-forest-900 border terroir-rule text-sm font-medium text-ink-primary"
          >
            <SlidersHorizontal className="w-4 h-4 text-accent-botanical" />
            <span>{isEn ? 'Price & Mood Filters' : 'Lọc giá & nhu cầu'}</span>
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-accent-earth text-white text-xs font-mono font-bold">
                {activeFilterCount}
              </span>
            )}
            {mobileFiltersOpen ? (
              <ChevronUp className="w-4 h-4 text-ink-muted" />
            ) : (
              <ChevronDown className="w-4 h-4 text-ink-muted" />
            )}
          </button>

          {showPrices && (
            <div className="flex items-center rounded-lg bg-moss-soft border terroir-rule p-0.5 shrink-0 font-mono text-xs">
              <button
                type="button"
                onClick={() => setCurrencyMode('vnd')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  currencyMode === 'vnd'
                    ? 'bg-accent-botanical text-white font-bold'
                    : 'text-ink-muted hover:text-ink-primary'
                }`}
              >
                VND
              </button>
              <button
                type="button"
                onClick={() => setCurrencyMode('usd')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  currencyMode === 'usd'
                    ? 'bg-accent-botanical text-white font-bold'
                    : 'text-ink-muted hover:text-ink-primary'
                }`}
              >
                USD
              </button>
            </div>
          )}
        </div>

        {mobileFiltersOpen && (
          <div className="pt-2.5 border-t terroir-rule space-y-3">
            {showPrices && (
              <div className="space-y-1.5">
                <div className="text-xs font-mono uppercase tracking-wider text-ink-muted font-bold">
                  {isEn ? 'Price Range' : 'Khoảng giá'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {priceRanges.map((pr) => {
                    const active = selectedPriceRange === pr.id;
                    return (
                      <button
                        key={pr.id}
                        type="button"
                        onClick={() => setSelectedPriceRange(pr.id)}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                          active
                            ? 'bg-accent-botanical text-white border-accent-botanical font-semibold'
                            : 'bg-white dark:bg-forest-900 terroir-rule text-ink-primary'
                        }`}
                      >
                        {pr.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="text-xs font-mono uppercase tracking-wider text-ink-muted font-bold">
                {isEn ? 'Mood & Needs' : 'Theo nhu cầu'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {moodFilters.map((mood) => {
                  const active = selectedMood === mood.id;
                  return (
                    <button
                      key={mood.id}
                      type="button"
                      onClick={() => setSelectedMood(mood.id)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                        active
                          ? 'bg-accent-earth text-white border-accent-earth font-semibold'
                          : 'bg-white dark:bg-forest-900 terroir-rule text-ink-primary'
                      }`}
                    >
                      {mood.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main 2-Zone Flatsome-Inspired Shop Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT STICKY SIDEBAR (Desktop lg:col-span-3) */}
        <aside className="hidden lg:block lg:col-span-3 lg:sticky lg:top-[112px] space-y-5">
          {/* 1. Categories Filter List */}
          <div className="p-5 rounded-2xl bg-white dark:bg-forest-900 border terroir-rule shadow-subtle space-y-3">
            <div className="flex items-center justify-between border-b terroir-rule pb-2.5">
              <h2 className="font-serif text-base font-bold text-ink-primary">
                {isEn ? 'Categories' : 'Danh Mục Thực Đơn'}
              </h2>
              <span className="text-xs font-mono uppercase text-ink-muted">
                {visibleMenu.length} {isEn ? 'items' : 'món'}
              </span>
            </div>

            <nav aria-label={isEn ? 'Menu categories' : 'Danh mục thực đơn'} className="space-y-1">
              {isGroupedLayout && (
                <button
                  type="button"
                  onClick={() => selectCategory('all')}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors text-left ${
                    effectiveCategory === 'all'
                      ? 'bg-accent-botanical text-white font-semibold shadow-xs'
                      : 'text-ink-primary hover:bg-moss-soft'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {isEn ? 'All Categories' : 'Tất cả danh mục'}
                    </span>
                  </span>
                  <span
                    className={`text-xs font-mono px-2 py-0.5 rounded-full shrink-0 ${
                      effectiveCategory === 'all'
                        ? 'bg-white/20 text-white'
                        : 'bg-moss-soft text-ink-muted'
                    }`}
                  >
                    {categoryCounts.all}
                  </span>
                </button>
              )}

              {categories.map((cat) => {
                const Icon = cat.icon;
                const isActive = effectiveCategory === cat.id;
                const count = categoryCounts[cat.id] || 0;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => selectCategory(cat.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors text-left ${
                      isActive
                        ? 'bg-accent-botanical text-white font-semibold shadow-xs'
                        : 'text-ink-primary hover:bg-moss-soft'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{cat.label}</span>
                    </span>
                    <span
                      className={`text-xs font-mono px-2 py-0.5 rounded-full shrink-0 ${
                        isActive ? 'bg-white/20 text-white' : 'bg-moss-soft text-ink-muted'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* 2. Price Range Filter */}
          {showPrices && (
            <div className="p-5 rounded-2xl bg-white dark:bg-forest-900 border terroir-rule shadow-subtle space-y-3">
              <h2 className="font-serif text-base font-bold text-ink-primary border-b terroir-rule pb-2.5">
                {isEn ? 'Price Range' : 'Khoảng Giá'}
              </h2>
              <div className="space-y-1">
                {priceRanges.map((pr) => {
                  const active = selectedPriceRange === pr.id;
                  return (
                    <button
                      key={pr.id}
                      type="button"
                      onClick={() => setSelectedPriceRange(pr.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-colors text-left ${
                        active
                          ? 'bg-moss-soft border border-accent-botanical text-accent-botanical font-semibold'
                          : 'text-ink-primary hover:bg-moss-soft/70 border border-transparent'
                      }`}
                    >
                      <span>{pr.label}</span>
                      {active && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. Mood / Needs Filter */}
          <div className="p-5 rounded-2xl bg-white dark:bg-forest-900 border terroir-rule shadow-subtle space-y-3">
            <h2 className="font-serif text-base font-bold text-ink-primary border-b terroir-rule pb-2.5">
              {isEn ? 'Mood & Needs' : 'Gợi Ý Theo Nhu Cầu'}
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {moodFilters.map((mood) => {
                const active = selectedMood === mood.id;
                return (
                  <button
                    key={mood.id}
                    type="button"
                    onClick={() => setSelectedMood(mood.id)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                      active
                        ? 'bg-accent-earth text-white border-accent-earth font-semibold'
                        : 'bg-paper terroir-rule text-ink-primary hover:border-accent-botanical'
                    }`}
                  >
                    {mood.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Currency Switcher */}
          {showPrices && (
            <div className="p-4 rounded-2xl bg-white dark:bg-forest-900 border terroir-rule shadow-subtle flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-ink-primary">
                {isEn ? 'Currency' : 'Tiền tệ'}
              </span>
              <div className="flex items-center rounded-lg bg-moss-soft border terroir-rule p-0.5 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => setCurrencyMode('vnd')}
                  className={`px-3 py-1.5 rounded transition-colors ${
                    currencyMode === 'vnd'
                      ? 'bg-accent-botanical text-white font-bold'
                      : 'text-ink-muted hover:text-ink-primary'
                  }`}
                >
                  VND
                </button>
                <button
                  type="button"
                  onClick={() => setCurrencyMode('usd')}
                  className={`px-3 py-1.5 rounded transition-colors ${
                    currencyMode === 'usd'
                      ? 'bg-accent-botanical text-white font-bold'
                      : 'text-ink-muted hover:text-ink-primary'
                  }`}
                >
                  USD
                </button>
              </div>
            </div>
          )}

          {/* 5. Mini Cart Summary Box (Desktop Sidebar) */}
          {commerceEnabled && (
            <div className="p-5 rounded-2xl bg-[#1B2F24] text-[#FAF6EE] border border-[#2F4D3C] shadow-md space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-3">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-[#86EFAC]" />
                  <h2 className="font-serif text-base font-bold text-[#FAF6EE]">
                    {isEn ? 'Your Order' : 'Giỏ Hàng Nhanh'}
                  </h2>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[#FAF6EE] font-mono text-xs font-bold">
                  {cartCount} {isEn ? 'items' : 'món'}
                </span>
              </div>

              {cartCount > 0 ? (
                <>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm text-[#D5E3D9]">
                      {isEn ? 'Subtotal' : 'Tạm tính'}
                    </span>
                    <span className="font-mono text-lg font-bold text-[#86EFAC]">
                      {currencyMode === 'usd'
                        ? `$${(cartSubtotal / usdRate).toFixed(2)}`
                        : `${cartSubtotal.toLocaleString('vi-VN')}₫`}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={openCart}
                      className="w-full py-2.5 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-[#FAF6EE] text-sm font-semibold transition-colors"
                    >
                      {isEn ? 'Open Cart' : 'Mở giỏ hàng'}
                    </button>
                    <Link
                      href={checkoutHref}
                      className="w-full py-2.5 px-3 rounded-xl bg-[#D97C59] hover:bg-[#c56c4b] text-white text-sm font-bold text-center inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>{isEn ? 'Checkout Now' : 'Thanh toán ngay'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </>
              ) : (
                <p className="text-sm text-[#D5E3D9] leading-relaxed">
                  {isEn
                    ? 'Your cart is empty. Tap "+ Add to Cart" on any item to start ordering.'
                    : 'Giỏ hàng đang trống. Nhấn "+ Thêm vào giỏ" ở bất kỳ món nào để đặt nhanh.'}
                </p>
              )}
            </div>
          )}
        </aside>

        {/* RIGHT MAIN MENU CANVAS (lg:col-span-9) */}
        <div className="lg:col-span-9 space-y-6">
          {/* Top Search & Active Filters Bar */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-forest-900 border terroir-rule shadow-subtle space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="menu-search"
                  name="menuSearch"
                  type="text"
                  aria-label={isEn ? 'Search menu items' : 'Tìm kiếm món ăn, thức uống'}
                  placeholder={
                    isEn
                      ? 'Search item name, ingredients (avocado, kale, salt...)...'
                      : 'Tìm theo tên món, nguyên liệu (bơ sáp, cải kale, muối...)'
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-16 py-2.5 bg-paper rounded-xl border terroir-rule text-sm text-ink-primary focus:outline-none focus:border-accent-botanical font-sans"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-ink-muted hover:text-ink-primary font-sans font-medium"
                  >
                    {isEn ? 'Clear' : 'Xóa'}
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                <span className="px-3 py-1.5 rounded-lg bg-moss-soft border terroir-rule text-sm font-mono font-semibold text-ink-primary">
                  {isEn
                    ? `${filteredItems.length} items`
                    : `${filteredItems.length} món`}
                </span>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-paper border terroir-rule text-sm font-semibold text-accent-earth hover:border-accent-earth transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Reset' : 'Xóa lọc'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Active Filter Chips */}
            {activeFilterCount > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t terroir-rule">
                <span className="text-xs font-mono uppercase tracking-wider text-ink-muted font-bold">
                  {isEn ? 'Active filters:' : 'Đang lọc:'}
                </span>
                {selectedPriceRange !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedPriceRange('all')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-moss-soft border terroir-rule text-sm text-ink-primary hover:border-accent-earth"
                  >
                    <span>
                      {priceRanges.find((p) => p.id === selectedPriceRange)?.label}
                    </span>
                    <X className="w-3.5 h-3.5 text-ink-muted" />
                  </button>
                )}
                {selectedMood !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedMood('all')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-moss-soft border terroir-rule text-ink-primary hover:border-accent-earth"
                  >
                    <span>{moodFilters.find((m) => m.id === selectedMood)?.label}</span>
                    <X className="w-3.5 h-3.5 text-ink-muted" />
                  </button>
                )}
                {searchQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-moss-soft border terroir-rule text-ink-primary hover:border-accent-earth"
                  >
                    <span>&ldquo;{searchQuery.trim()}&rdquo;</span>
                    <X className="w-3.5 h-3.5 text-ink-muted" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Menu Listing: Grouped vs Single Category */}
          {effectiveCategory === 'all' ? (
            <div className="space-y-10">
              {categories.map((cat) => {
                const catItems = filteredItems.filter((item) => item.categoryId === cat.id);
                if (catItems.length === 0) return null;
                return (
                  <div key={cat.id} className="space-y-5">
                    <div className="flex items-baseline justify-between pb-3 border-b terroir-rule">
                      <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ink-primary">
                        {cat.label}
                      </h2>
                      <span className="text-sm font-sans text-ink-muted">
                        {isEn ? `${catItems.length} items` : `${catItems.length} món`}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {catItems.map((item) => (
                        <MenuItemCard
                          key={item.id}
                          item={item}
                          isEn={isEn}
                          usdRate={usdRate}
                          showPrices={showPrices}
                          currencyMode={currencyMode}
                          commerceEnabled={commerceEnabled}
                          onSelectDish={(dish) => setSelectedDish(dish)}
                          onAddToCart={(dish) => handleQuickAdd(dish)}
                          justAdded={addedId === item.id}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Category H2 Heading (strict H1 -> H2 -> H3 hierarchy) */}
              <div className="flex items-baseline justify-between pb-3 border-b terroir-rule">
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ink-primary">
                  {categories.find((cat) => cat.id === effectiveCategory)?.label ||
                    (isEn ? 'Menu Offerings' : 'Danh Sách Món')}
                </h2>
                <span className="text-sm font-sans text-ink-muted">
                  {isEn ? `${filteredItems.length} items` : `${filteredItems.length} món`}
                </span>
              </div>

              {/* Menu Item Grid */}
              <motion.div layout className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <AnimatePresence mode="popLayout">
                  {filteredItems.map((item) => (
                    <motion.div
                      layout
                      key={item.id}
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                    >
                      <MenuItemCard
                        item={item}
                        isEn={isEn}
                        usdRate={usdRate}
                        showPrices={showPrices}
                        currencyMode={currencyMode}
                        commerceEnabled={commerceEnabled}
                        onSelectDish={(dish) => setSelectedDish(dish)}
                        onAddToCart={(dish) => handleQuickAdd(dish)}
                        justAdded={addedId === item.id}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.div>
            </div>
          )}

          {filteredItems.length === 0 && (
            <div className="p-8 rounded-2xl bg-white dark:bg-forest-900 border terroir-rule text-center space-y-4">
              <p className="text-base font-serif italic text-ink-muted">
                {searchQuery.trim()
                  ? isEn
                    ? `No items found matching "${searchQuery.trim()}" with current filters.`
                    : `Không tìm thấy món phù hợp với "${searchQuery.trim()}" theo bộ lọc hiện tại.`
                  : isEn
                  ? 'No menu items match your selected price or mood filter in this category.'
                  : 'Không có món nào khớp với khoảng giá hoặc nhu cầu đang chọn trong nhóm này.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="px-4 py-2 rounded-xl bg-accent-botanical text-white text-sm font-semibold inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{isEn ? 'Reset Filters' : 'Đặt lại bộ lọc'}</span>
                  </button>
                )}
                {effectiveCategory !== 'all' && (
                  <button
                    type="button"
                    onClick={() => selectCategory('all')}
                    className="px-4 py-2 rounded-xl bg-moss-soft border terroir-rule text-ink-primary text-sm font-semibold hover:border-accent-botanical"
                  >
                    {isEn ? 'Search Across All 67 Items' : 'Xem trên tất cả 67 món'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </React.Fragment>
  );

  // 3. Dietary Note
  const renderDietaryNote = () => (
    <div
      key="dietaryNote"
      className="mt-10 p-5 rounded-2xl bg-moss-soft/80 border terroir-rule flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm font-sans text-ink-muted"
    >
      <div className="flex items-center gap-2 text-ink-primary">
        <Info className="w-4 h-4 text-accent-botanical shrink-0" />
        <span>{dietaryNote}</span>
      </div>
      <span className="text-ink-muted font-medium sm:whitespace-nowrap">{currencyNote}</span>
    </div>
  );

  // 4. BBQ Banner & Takeaway Notice
  const renderBbqBanner = () => (
    <div
      key="bbqBanner"
      className="mt-12 p-6 sm:p-8 rounded-3xl bg-white dark:bg-forest-900 border terroir-rule shadow-subtle"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5 max-w-xl">
          <div className="text-xs font-sans uppercase tracking-widest text-accent-botanical font-semibold flex items-center gap-2">
            <Clock className="w-3.5 h-3.5" />
            <span>
              {isEn ? 'CALL AHEAD FOR TAKEAWAY & BBQ' : 'GỌI MÓN MANG VỀ & ĐẶT TIỆC BBQ'}
            </span>
          </div>
          <h2 className="font-serif text-2xl font-bold text-ink-primary">
            {isEn
              ? c?.menuBbqBannerTitleEn || 'Enjoy Streamside BBQ & Coffee'
              : c?.menuBbqBannerTitle || 'Thưởng Thức Tiệc BBQ & Cà Phê Suối'}
          </h2>
          <p className="text-sm text-ink-muted leading-relaxed font-sans">
            {isEn
              ? c?.menuBbqBannerDescEn ||
                'Pre-order your streamside BBQ set or takeaway items 1 day in advance.'
              : c?.menuBbqBannerDesc || menuNotice}
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
          <a
            href="tel:0382851688"
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-accent-botanical hover:opacity-90 text-white text-sm font-sans font-semibold transition-all shadow-sm active:scale-95 whitespace-nowrap"
          >
            <Phone className="w-4 h-4" />
            <span>
              {isEn
                ? c?.menuBbqBannerBtnTextEn || 'Call Hotline 038 285 1688'
                : c?.menuBbqBannerBtnText || 'Gọi Hotline 038 285 1688'}
            </span>
          </a>
          <a
            href="tel:0774659000"
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-moss-soft hover:border-accent-botanical text-ink-primary text-sm font-sans font-semibold border terroir-rule transition-all shadow-subtle active:scale-95 whitespace-nowrap"
          >
            <Phone className="w-4 h-4 text-accent-botanical" />
            <span>{isEn ? '+84 774 659 000' : '0774 659 000'}</span>
          </a>
        </div>
      </div>
    </div>
  );

  return (
    <section
      id="menu-section"
      className="py-8 sm:py-12 px-4 sm:px-8 max-w-7xl mx-auto z-10 relative"
    >
      {menuOrder.map((sectionId) => {
        if (!isSectionVisible(sectionId)) return null;
        switch (sectionId) {
          case 'header':
            return renderHeader();
          case 'filterAndSearch':
            return renderFilterAndSearch();
          case 'dietaryNote':
            return renderDietaryNote();
          case 'bbqBanner':
            return renderBbqBanner();
          default:
            return null;
        }
      })}

      {/* Editorial Text-Only Dish Quick-View Modal (Zero image tags) */}
      {selectedDish &&
        (() => {
          const dName =
            isEn && selectedDish.nameEn
              ? selectedDish.nameEn
              : selectedDish.vietnameseTitle ||
                (selectedDish as unknown as { nameVi?: string }).nameVi ||
                selectedDish.name;
          const dDesc =
            isEn && selectedDish.descriptionEn
              ? selectedDish.descriptionEn
              : selectedDish.description ||
                (selectedDish as unknown as { descVi?: string }).descVi ||
                '';
          const dNote =
            isEn && selectedDish.editorialNoteEn
              ? selectedDish.editorialNoteEn
              : selectedDish.editorialNote;
          const dVariants =
            isEn && selectedDish.variantsEn && selectedDish.variantsEn.length > 0
              ? selectedDish.variantsEn
              : selectedDish.variants;
          const activeVariant =
            dVariants && dVariants.length > 0
              ? dVariants[Math.max(0, Math.min(dVariants.length - 1, selectedVariantIdx))]
              : undefined;
          const displayPrice = activeVariant
            ? activeVariant.price
            : getEffectiveItemPrice(selectedDish);
          const dAvailable =
            selectedDish.inStock !== false &&
            selectedDish.isAvailable !== false &&
            selectedDish.allowOrdering !== false;
          const catLabel =
            categories.find((cat) => cat.id === selectedDish.categoryId)?.label ||
            selectedDish.categoryId;

          return (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={dName}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
              onClick={() => setSelectedDish(null)}
            >
              <div
                className="w-full max-w-xl bg-paper dark:bg-forest-900 text-ink-primary rounded-2xl border terroir-rule shadow-2xl p-6 sm:p-8 space-y-5 relative max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => setSelectedDish(null)}
                  aria-label={isEn ? 'Close dish details' : 'Đóng chi tiết món'}
                  className="absolute top-4 right-4 w-9 h-9 rounded-full bg-moss-soft border terroir-rule flex items-center justify-center hover:text-accent-botanical"
                >
                  <X className="w-4 h-4" />
                </button>

                <div className="pr-10 space-y-1.5 border-b terroir-rule pb-4">
                  <div className="text-xs font-mono uppercase tracking-widest text-accent-earth font-bold">
                    {catLabel} • {isEn ? 'EDITORIAL TASTING NOTE' : 'HỒ SƠ HƯƠNG VỊ BẢN ĐỊA'}
                  </div>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold">{dName}</h2>
                  {dNote && <p className="text-sm font-serif italic text-accent-earth">{dNote}</p>}
                </div>

                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  {showPrices && (
                    <div className="font-mono text-2xl font-bold text-accent-botanical">
                      {currencyMode === 'usd'
                        ? `$${(displayPrice / usdRate).toFixed(2)} USD`
                        : `${displayPrice.toLocaleString('vi-VN')}₫`}
                    </div>
                  )}
                  {!dAvailable && (
                    <span className="text-xs font-mono uppercase px-2.5 py-1 rounded bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-200 font-bold">
                      {isEn ? 'Sold Out' : 'Tạm hết món'}
                    </span>
                  )}
                </div>

                <p className="text-sm text-ink-muted leading-relaxed font-sans">{dDesc}</p>

                {(selectedDish.originRegion ||
                  selectedDish.tastingNotes ||
                  selectedDish.servingSize) && (
                  <div className="flex flex-wrap gap-2 text-sm">
                    {selectedDish.originRegion && (
                      <span className="px-3 py-1 rounded-lg bg-moss-soft border terroir-rule text-accent-earth font-medium">
                        {selectedDish.originRegion}
                      </span>
                    )}
                    {selectedDish.tastingNotes && (
                      <span className="px-3 py-1 rounded-lg bg-moss-soft border terroir-rule text-ink-primary">
                        {selectedDish.tastingNotes}
                      </span>
                    )}
                    {selectedDish.servingSize && (
                      <span className="px-3 py-1 rounded-lg bg-moss-soft border terroir-rule text-ink-primary">
                        {selectedDish.servingSize}
                      </span>
                    )}
                  </div>
                )}

                {dVariants && dVariants.length > 0 && (
                  <div className="space-y-2 pt-2 border-t terroir-rule">
                    <div className="text-xs font-mono uppercase tracking-wider text-ink-muted font-bold">
                      {isEn ? 'Choose Option' : 'Chọn biến thể'}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {dVariants.map((v, idx) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setSelectedVariantIdx(idx)}
                          className={`px-3 py-1.5 rounded-lg text-sm font-sans border transition-colors ${
                            selectedVariantIdx === idx
                              ? 'bg-accent-botanical text-white border-accent-botanical font-semibold'
                              : 'bg-moss-soft terroir-rule text-ink-primary'
                          }`}
                        >
                          {v.name} {showPrices && `• ${v.price.toLocaleString('vi-VN')}₫`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-3 border-t terroir-rule flex flex-wrap items-center justify-between gap-3">
                  <Link
                    href={
                      isEn
                        ? `/en/menu/${encodeURIComponent(selectedDish.id)}`
                        : `/thuc-don/${encodeURIComponent(selectedDish.id)}`
                    }
                    onClick={() => setSelectedDish(null)}
                    className="text-sm font-semibold text-accent-earth hover:underline"
                  >
                    {isEn ? 'Open full dish page →' : 'Mở trang chi tiết món →'}
                  </Link>

                  {commerceEnabled && dAvailable ? (
                    <button
                      type="button"
                      onClick={() => {
                        handleQuickAdd(selectedDish, selectedVariantIdx);
                        setSelectedDish(null);
                      }}
                      className="px-5 py-2.5 rounded-xl bg-accent-botanical text-white text-sm font-semibold inline-flex items-center gap-2 hover:opacity-90"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>{isEn ? 'Add to Cart' : 'Thêm vào giỏ hàng'}</span>
                    </button>
                  ) : (
                    <a
                      href="tel:0382851688"
                      className="px-5 py-2.5 rounded-xl bg-accent-botanical text-white text-sm font-semibold inline-flex items-center gap-2"
                    >
                      <Phone className="w-4 h-4" />
                      <span>
                        {isEn ? 'Call Barista: +84 382 851 688' : 'Gọi Quầy Pha Chế: 0382 851 688'}
                      </span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

      {/* Mobile (<lg) Sticky Cart Summary Bar — positioned above MobileBottomBar & clear of QuickSupportWidget (right-4 bottom-24) */}
      {commerceEnabled && cartCount > 0 && (
        <div className="lg:hidden fixed bottom-[76px] left-3 right-[76px] z-40 flex items-center gap-2">
          <button
            type="button"
            onClick={openCart}
            className="flex-1 min-w-0 px-3.5 py-3 rounded-2xl bg-[#1B2F24] text-[#FAF6EE] border border-white/15 shadow-2xl inline-flex items-center justify-between gap-2 text-sm font-semibold hover:opacity-95 transition-opacity"
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              <ShoppingBag className="w-4 h-4 text-[#86EFAC] shrink-0" />
              <span className="truncate">
                {isEn ? `Cart (${cartCount})` : `Giỏ (${cartCount})`}
              </span>
            </span>
            <span className="font-mono text-[#86EFAC] shrink-0">
              {cartSubtotal.toLocaleString('vi-VN')}₫
            </span>
          </button>
          <Link
            href={checkoutHref}
            className="px-3.5 py-3 rounded-2xl bg-accent-botanical text-white shadow-2xl inline-flex items-center gap-1 text-sm font-bold shrink-0 hover:opacity-95 transition-opacity"
          >
            <span>{isEn ? 'Pay' : 'Đặt'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}
    </section>
  );
}
