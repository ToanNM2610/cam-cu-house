'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { Search, Sparkles, Coffee, Leaf, Citrus, Sun, Flame, Utensils, Phone, Clock, Info, ShoppingBag, X, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '@/context/AppContext';
import { CategoryId, MenuItem } from '@/types';
import { SPRING_PILL_TRANSITION, EDITORIAL_EASE } from '@/components/motion/EditorialMotion';
import { InteractiveTiltCard } from '@/components/motion/VividMotion';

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
  const isAvailable = item.inStock !== false && (item as any).isAvailable !== false;
  const name = isEn && item.nameEn ? item.nameEn : (item.vietnameseTitle || (item as any).nameVi || item.name);
  const highlight = isEn && item.highlightEn ? item.highlightEn : item.highlight;
  const rawNote = isEn && item.editorialNoteEn ? item.editorialNoteEn : item.editorialNote;
  const note = isEn && rawNote === 'Rang củi thơm nồng đượm vị Đăk Nông'
    ? 'Wood-roasted Dak Nong aroma'
    : rawNote;
  const desc = isEn && item.descriptionEn ? item.descriptionEn : (item.description || (item as any).descVi);
  const variants = isEn && item.variantsEn && item.variantsEn.length > 0 ? item.variantsEn : item.variants;
  const usdPrice = (item.price / (usdRate || 25000)).toFixed(2);
  const saleUsdPrice = item.salePriceVnd ? (item.salePriceVnd / (usdRate || 25000)).toFixed(2) : null;

  return (
    <InteractiveTiltCard maxTilt={2.0} spotlight={true} className="h-full">
      <div
        className={`p-5 sm:p-6 rounded-[6px] bg-white dark:bg-forest-900 border transition-all duration-200 flex flex-col justify-between h-full ${
          isAvailable
            ? 'terroir-rule hover:border-accent-botanical/60 shadow-subtle'
            : 'border-red-200/70 dark:border-red-900/50 bg-red-50/20 dark:bg-red-950/20 opacity-80'
        }`}
      >
        <div>
          {/* Title & Dotted Leader & Monospace Price Header */}
          <div className="flex items-baseline justify-between gap-2 mb-2">
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-serif text-lg sm:text-xl font-bold text-ink-primary tracking-tight">
                  <button
                    type="button"
                    onClick={() => onSelectDish?.(item)}
                    className="text-left hover:text-accent-botanical transition-colors focus:outline-none focus-visible:underline"
                  >
                    {name}
                  </button>
                </h3>
                {highlight && (
                  <span className="text-xs font-mono uppercase tracking-wider text-accent-earth bg-moss-soft border terroir-rule px-2 py-0.5 rounded-[4px] font-semibold inline-flex items-center gap-1">
                    <Sparkles className="w-2.5 h-2.5" />
                    {highlight}
                  </span>
                )}
                {!isAvailable && (
                  <span className="text-xs font-mono uppercase text-red-700 dark:text-red-300 bg-red-100 dark:bg-red-950/60 px-2 py-0.5 rounded-[4px] font-bold">
                    {isEn ? 'Sold Out' : 'Tạm hết món'}
                  </span>
                )}
              </div>
              {note && (
                <p className="text-sm font-serif italic text-accent-earth mt-1">
                  {note}
                </p>
              )}
            </div>

            <span className="hidden sm:block w-8 border-b border-dotted border-ink-primary/20 self-center" />

            {/* Price */}
            <div className="flex flex-col items-end shrink-0 whitespace-nowrap">
              {showPrices && (
                <>
                  {item.salePriceVnd && item.salePriceVnd < item.price ? (
                    <div className="flex flex-col items-end">
                      <span className="font-mono text-base font-bold text-accent-earth">
                        {currencyMode === 'usd' ? `$${saleUsdPrice}` : `${item.salePriceVnd.toLocaleString('vi-VN')}₫`}
                      </span>
                      <span className="font-mono text-sm text-ink-muted line-through">
                        {currencyMode === 'usd' ? `$${usdPrice}` : `${item.price.toLocaleString('vi-VN')}₫`}
                      </span>
                    </div>
                  ) : (
                    <span className="font-mono text-base font-bold text-accent-botanical">
                      {currencyMode === 'usd' ? `$${usdPrice} USD` : (item.priceDisplay || `${item.price.toLocaleString('vi-VN')}₫`)}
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
            <div className="mb-3 flex flex-wrap items-center gap-2 text-sm font-sans text-ink-muted">
              {item.originRegion && (
                <span className="px-2 py-0.5 rounded-[4px] bg-moss-soft border terroir-rule text-accent-earth font-medium">
                  {item.originRegion}
                </span>
              )}
              {item.tastingNotes && (
                <span className="px-2 py-0.5 rounded-[4px] bg-moss-soft border terroir-rule">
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

          {/* Available Variant Labels */}
          {variants && variants.length > 0 && (
            <div className="pt-2.5 border-t terroir-rule flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-sans text-ink-muted mr-1">
                {isEn ? 'Options:' : 'Tùy chọn:'}
              </span>
              {variants.map((v) => {
                const vName = isEn && v.name === 'Cà phê Đen'
                  ? 'Black Coffee'
                  : isEn && v.name === 'Cà phê Sữa'
                  ? 'Milk Coffee'
                  : v.name;
                return (
                  <span
                    key={v.id}
                    className="px-2.5 py-0.5 rounded-[4px] bg-moss-soft text-ink-primary text-sm font-sans border terroir-rule"
                  >
                    {vName} {showPrices && (currencyMode === 'usd' ? `• $${(v.price / (usdRate || 25000)).toFixed(2)}` : `• ${v.price.toLocaleString('vi-VN')}₫`)}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-4 pt-3 border-t terroir-rule flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectDish?.(item)}
              className="text-sm font-sans font-medium text-accent-botanical hover:underline"
            >
              {isEn ? 'Quick view' : 'Xem nhanh'}
            </button>
            <span className="text-ink-muted/40" aria-hidden="true">·</span>
            <Link
              href={
                isEn
                  ? `/en/menu/${encodeURIComponent(item.id)}`
                  : `/thuc-don/${encodeURIComponent(item.id)}`
              }
              className="text-sm font-sans font-medium text-accent-earth hover:underline"
            >
              {isEn ? 'Full details →' : 'Chi tiết món →'}
            </Link>
          </div>

          {commerceEnabled && isAvailable && (
            <button
              type="button"
              onClick={() => onAddToCart?.(item)}
              className="px-3.5 py-2 rounded-lg bg-accent-botanical text-white text-xs uppercase font-mono font-bold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity"
            >
              {justAdded ? <Check className="w-3.5 h-3.5" /> : <ShoppingBag className="w-3.5 h-3.5" />}
              <span>
                {justAdded
                  ? isEn
                    ? 'Added'
                    : 'Đã thêm'
                  : isEn
                  ? '+ Add'
                  : '+ Thêm giỏ'}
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
  const commerceEnabled = Boolean(data.commerceSettings?.commerceEnabled ?? data.settings?.commerceEnabled ?? false);
  const [selectedDish, setSelectedDish] = useState<MenuItem | null>(null);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [addedId, setAddedId] = useState<string | null>(null);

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
    const vList = isEn && dish.variantsEn && dish.variantsEn.length > 0 ? dish.variantsEn : dish.variants;
    const chosenVariant =
      vList && vList.length > 0 ? vList[Math.max(0, Math.min(vList.length - 1, variantIndex ?? 0))] : undefined;
    const basePrice =
      dish.salePriceVnd && dish.salePriceVnd < dish.price ? dish.salePriceVnd : dish.price;
    const unitPrice = chosenVariant ? chosenVariant.price : basePrice;
    addToCart(
      {
        menuItemId: dish.id,
        nameVi: dish.vietnameseTitle || (dish as any).nameVi || dish.name,
        nameEn: dish.nameEn,
        variantName: chosenVariant?.name,
        unitPrice,
      },
      1
    );
    setAddedId(dish.id);
    window.setTimeout(() => {
      setAddedId((curr) => (curr === dish.id ? null : curr));
    }, 1500);
  };

  const menuEyebrow = isEn && c?.menuEyebrowEn ? c.menuEyebrowEn : (c?.menuEyebrow || 'EDITORIAL TEXT-ONLY MENU • 100% CẨM CÙ HOUSE');
  const menuTitle = isEn && c?.menuTitleEn ? c.menuTitleEn : (c?.menuTitle || (isEn ? 'Botanical Eco-Menu' : 'Thực Đơn Sinh Thái'));
  const menuSubtitle = isEn && c?.menuSubtitleEn ? c.menuSubtitleEn : c?.menuSubtitle;
  const menuIntro = isEn && c?.menuIntroEn ? c.menuIntroEn : (c?.menuIntro || (isEn ? 'Carefully crafted from rich Dak Nong agricultural harvests, traditionally wood-roasted and hand-brewed in small artisan batches.' : 'Được tinh tuyển từ nguồn nông sản Đăk Nông trù phú, rang củi mộc và pha chế thủ công tỉ mỉ từng mẻ nhỏ.'));
  const menuNotice = isEn && c?.menuNoticeEn ? c.menuNoticeEn : (c?.menuNotice || (isEn ? 'Call our baristas directly 15–20 minutes in advance so we can prepare your fresh drinks and hot food with supreme care.' : 'Quý khách có thể gọi điện thoại trực tiếp trước 15–20 phút để quán chuẩn bị chu đáo thức uống và đồ ăn mang về luôn tươi mới.'));

  const showPrices = c?.menuShowPrices !== false;
  const dietaryNote = isEn && c?.menuDietaryNoteEn ? c?.menuDietaryNoteEn : (c?.menuDietaryNote || '100% Cà phê rang mộc tự nhiên • Nông sản địa phương Gia Nghĩa • Thảo mộc hái tươi mỗi sáng');
  const currencyNote = isEn && c?.menuCurrencyNoteEn ? c?.menuCurrencyNoteEn : (c?.menuCurrencyNote || 'Đơn vị tính: VNĐ (Đã bao gồm VAT). Hỗ trợ thanh toán tiền mặt & chuyển khoản VietQR.');

  const menuLayout = c?.sectionLayouts?.['menu-filterAndSearch'] || 'tabs-horizontal';
  const isGroupedLayout = menuLayout === 'grouped';

  const [activeCategory, setActiveCategory] = useState<CategoryId | 'all'>('coffee');
  const [userPickedCategory, setUserPickedCategory] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMood, setSelectedMood] = useState<'all' | 'alert' | 'warm' | 'refresh' | 'food'>('all');
  const [currencyMode, setCurrencyMode] = useState<'vnd' | 'usd'>('vnd');

  const effectiveCategory: CategoryId | 'all' = isGroupedLayout && !userPickedCategory ? 'all' : activeCategory;

  const categories = [
    { id: 'coffee', label: isEn ? 'Coffee' : 'Cà phê', icon: Coffee },
    { id: 'tea', label: isEn ? 'Herbal Tea' : 'Trà & Thảo mộc', icon: Leaf },
    { id: 'smoothie', label: isEn ? 'Smoothie' : 'Sinh tố', icon: Citrus },
    { id: 'juice', label: isEn ? 'Fresh Juice' : 'Nước ép', icon: Sun },
    { id: 'soda-yogurt', label: isEn ? 'Soda & Yogurt' : 'Soda / Sữa chua', icon: Sparkles },
    { id: 'other', label: isEn ? 'Other Drinks' : 'Thức uống khác', icon: Flame },
    { id: 'food', label: isEn ? 'Food & Snacks' : 'Đồ ăn no & Ăn vặt', icon: Utensils },
  ];

  const moodFilters = [
    { id: 'all', label: isEn ? 'All Moods' : 'Tất cả nhu cầu' },
    { id: 'alert', label: isEn ? '☕ Alert & Focus' : '☕ Cà phê tỉnh táo' },
    { id: 'warm', label: isEn ? '🌿 Warm & Soothing' : '🌿 Thảo mộc ấm bụng' },
    { id: 'refresh', label: isEn ? '❄️ Cool & Refreshing' : '❄️ Giải nhiệt tươi mát' },
    { id: 'food', label: isEn ? '🍲 Meals & Snacks' : '🍲 Đồ ăn no & Ăn vặt' },
  ];

  const filteredItems = useMemo(() => {
    return data.menu.filter((item) => {
      if (item.isVisible === false) {
        return false;
      }
      if (effectiveCategory !== 'all' && item.categoryId !== effectiveCategory) {
        return false;
      }
      if (selectedMood !== 'all' && (!item.moodTags || !item.moodTags.includes(selectedMood))) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = item.vietnameseTitle.toLowerCase().includes(q);
        const matchName = item.name.toLowerCase().includes(q);
        const matchNameEn = item.nameEn?.toLowerCase().includes(q);
        const matchDesc = item.description.toLowerCase().includes(q);
        const matchDescEn = item.descriptionEn?.toLowerCase().includes(q);
        const matchIngredients = item.ingredients?.some((ing) => ing.toLowerCase().includes(q));
        if (!matchTitle && !matchName && !matchNameEn && !matchDesc && !matchDescEn && !matchIngredients) return false;
      }
      return true;
    });
  }, [data.menu, effectiveCategory, selectedMood, searchQuery]);

  // Universal Section Order & Visibility Resolution
  const defaultMenuOrder = ['header', 'filterAndSearch', 'dietaryNote', 'bbqBanner'];
  const menuOrder = (c?.menuSectionOrder && Array.isArray(c.menuSectionOrder) && c.menuSectionOrder.length > 0)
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
    <div key="header" className="text-center max-w-2xl mx-auto mb-10 space-y-3">
      <div className="text-xs font-sans uppercase tracking-widest text-accent-botanical dark:text-emerald-300 font-semibold flex items-center justify-center gap-2">
        <span className="w-6 h-px bg-accent-botanical" />
        <span>{menuEyebrow}</span>
        <span className="w-6 h-px bg-accent-botanical" />
      </div>
      <h1 className="font-serif text-4xl sm:text-5xl font-bold text-ink-primary">
        {menuTitle}
      </h1>
      {menuSubtitle && (
        <p className="font-serif text-base italic text-accent-earth">
          {menuSubtitle}
        </p>
      )}
      <p className="text-sm text-ink-muted leading-relaxed font-sans">
        {menuIntro}
      </p>
    </div>
  );

  // 2. Filter & Search & Menu Grid
  const renderFilterAndSearch = () => (
    <React.Fragment key="filterAndSearch">
      {/* Sticky Category Tabs Bar */}
      <div className="sticky top-20 z-30 bg-paper py-3 -mx-4 px-4 sm:-mx-8 sm:px-8 border-y border-forest-200 dark:border-forest-700 mb-6">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
          {isGroupedLayout && (
            <button
              onClick={() => {
                setUserPickedCategory(true);
                setActiveCategory('all');
                setSelectedMood('all');
              }}
              className={`relative flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                effectiveCategory === 'all'
                  ? 'text-white shadow-sm font-semibold'
                  : 'bg-white dark:bg-forest-900 text-ink-muted hover:text-ink-primary border border-forest-200 dark:border-forest-700 hover:border-forest-300'
              }`}
            >
              {effectiveCategory === 'all' && (
                <motion.span
                  layoutId="menu-cat-pill"
                  className="absolute inset-0 rounded-xl bg-accent-botanical shadow-sm -z-10"
                  transition={SPRING_PILL_TRANSITION}
                />
              )}
              <Sparkles className="w-3.5 h-3.5 relative z-10" />
              <span className="relative z-10 font-sans">{isEn ? 'All Categories' : 'Tất cả danh mục'}</span>
              <span className={`relative z-10 text-sm font-sans font-medium ${effectiveCategory === 'all' ? 'text-white/90' : 'text-ink-muted'}`}>
                ({data.menu.filter((m) => m.isVisible !== false).length})
              </span>
            </button>
          )}
          {categories.map((cat) => {
            const Icon = cat.icon;
            const count = data.menu.filter((m) => m.isVisible !== false && m.categoryId === cat.id).length;
            const isActive = effectiveCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => {
                  setUserPickedCategory(true);
                  setActiveCategory(cat.id as CategoryId);
                  setSelectedMood('all');
                }}
                className={`relative flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'text-white shadow-sm font-semibold'
                    : 'bg-white dark:bg-forest-900 text-ink-muted hover:text-ink-primary border border-forest-200 dark:border-forest-700 hover:border-forest-300'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="menu-cat-pill"
                    className="absolute inset-0 rounded-xl bg-accent-botanical shadow-sm -z-10"
                    transition={SPRING_PILL_TRANSITION}
                  />
                )}
                <Icon className="w-3.5 h-3.5 relative z-10" />
                <span className="relative z-10 font-sans">{cat.label}</span>
                <span className={`relative z-10 text-sm font-sans font-medium ${isActive ? 'text-white/90' : 'text-ink-muted'}`}>
                  ({count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search & Mood Quick Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-3" />
          <input
            id="menu-search"
            name="menuSearch"
            type="text"
            aria-label={isEn ? 'Search menu items' : 'Tìm kiếm món ăn, thức uống'}
            placeholder={isEn ? 'Search item name, ingredients (avocado, kale, salt...)...' : 'Tìm theo tên món, nguyên liệu (bơ sáp, cải kale, muối...)'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-forest-900 rounded-xl border border-forest-200 dark:border-forest-700 text-sm text-ink-primary focus:outline-none focus:border-accent-botanical shadow-subtle font-sans"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-2.5 text-sm text-ink-muted hover:text-ink-primary font-sans"
            >
              {isEn ? 'Clear' : 'Xóa'}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {moodFilters.map((mood) => {
            const isMoodActive = selectedMood === mood.id;
            return (
              <button
                key={mood.id}
                onClick={() => setSelectedMood(mood.id as any)}
                className={`relative px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors font-sans ${
                  isMoodActive
                    ? 'text-white dark:text-white font-semibold'
                    : 'bg-white dark:bg-forest-900 text-ink-muted hover:text-ink-primary border border-forest-200 dark:border-forest-700'
                }`}
              >
                {isMoodActive && (
                  <motion.span
                    layoutId="menu-mood-pill"
                    className="absolute inset-0 rounded-lg bg-ink-primary dark:bg-accent-botanical shadow-xs -z-10"
                    transition={SPRING_PILL_TRANSITION}
                  />
                )}
                <span className="relative z-10">{mood.label}</span>
              </button>
            );
          })}

          {showPrices && (
            <div className="flex items-center rounded-lg bg-moss-soft border terroir-rule p-0.5 ml-1 shrink-0 font-mono text-xs">
              <button
                type="button"
                onClick={() => setCurrencyMode('vnd')}
                className={`px-2.5 py-1 rounded-[4px] transition-colors ${currencyMode === 'vnd' ? 'bg-accent-botanical text-white font-bold' : 'text-ink-muted hover:text-ink-primary'}`}
              >
                VND
              </button>
              <button
                type="button"
                onClick={() => setCurrencyMode('usd')}
                className={`px-2.5 py-1 rounded-[4px] transition-colors ${currencyMode === 'usd' ? 'bg-accent-botanical text-white font-bold' : 'text-ink-muted hover:text-ink-primary'}`}
              >
                USD
              </button>
            </div>
          )}
        </div>
      </div>

      {effectiveCategory === 'all' ? (
        <div className="space-y-12">
          {categories.map((cat) => {
            const catItems = filteredItems.filter((item) => item.categoryId === cat.id);
            if (catItems.length === 0) return null;
            return (
              <div key={cat.id} className="space-y-6">
                <div className="flex items-baseline justify-between pb-3 border-b terroir-rule">
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ink-primary">
                    {cat.label}
                  </h2>
                  <span className="text-sm font-sans text-ink-muted">
                    {isEn ? `${catItems.length} items` : `${catItems.length} món`}
                  </span>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-5">
                  {catItems.map((item) => (
                    <MenuItemCard
                      key={item.id}
                      item={item}
                      isEn={isEn}
                      usdRate={data.settings.usdExchangeRate}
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
        <>
          {/* Category H2 Heading (strict H1 -> H2 -> H3 hierarchy) */}
          <div className="flex items-baseline justify-between mb-6 pb-3 border-b terroir-rule">
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ink-primary">
              {categories.find((cat) => cat.id === effectiveCategory)?.label || (isEn ? 'Menu Offerings' : 'Danh Sách Món')}
            </h2>
            <span className="text-sm font-sans text-ink-muted">
              {isEn ? `${filteredItems.length} items` : `${filteredItems.length} món`}
            </span>
          </div>

          {/* Menu Item Grid */}
          <motion.div layout className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-5">
            <AnimatePresence mode="popLayout">
              {filteredItems.map((item) => (
                <motion.div
                  layout
                  key={item.id}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
                >
                  <MenuItemCard
                    item={item}
                    isEn={isEn}
                    usdRate={data.settings.usdExchangeRate}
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
        </>
      )}

      {filteredItems.length === 0 && (
        <div className="text-center py-12 text-ink-muted">
          <p className="text-sm font-serif italic">
            {isEn
              ? `No items found matching keyword "${searchQuery}".`
              : `Không tìm thấy món phù hợp với từ khóa "${searchQuery}".`}
          </p>
        </div>
      )}
    </React.Fragment>
  );

  // 3. Dietary Note
  const renderDietaryNote = () => (
    <div key="dietaryNote" className="mt-10 p-5 rounded-2xl bg-forest-50/60 dark:bg-forest-950/30 border border-forest-200/60 dark:border-forest-700/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm font-sans text-ink-muted">
      <div className="flex items-center gap-2">
        <Info className="w-4 h-4 text-accent-botanical shrink-0" />
        <span>{dietaryNote}</span>
      </div>
      <span className="text-ink-muted font-medium sm:whitespace-nowrap">
        {currencyNote}
      </span>
    </div>
  );

  // 4. BBQ Banner & Takeaway Notice
  const renderBbqBanner = () => (
    <div key="bbqBanner" className="mt-14 p-6 sm:p-8 rounded-3xl bg-forest-50/80 dark:bg-forest-950/40 border border-forest-200/80 dark:border-forest-700/60 shadow-subtle">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5 max-w-xl">
          <div className="text-xs font-sans uppercase tracking-widest text-accent-botanical font-semibold flex items-center gap-2">
            <Clock className="w-3.5 h-3.5" />
            <span>{isEn ? 'CALL AHEAD FOR TAKEAWAY & BBQ' : 'GỌI MÓN MANG VỀ & ĐẶT TIỆC BBQ'}</span>
          </div>
          <h2 className="font-serif text-2xl font-bold text-ink-primary">
            {isEn ? (c?.menuBbqBannerTitleEn || 'Enjoy Streamside BBQ & Coffee') : (c?.menuBbqBannerTitle || 'Thưởng Thức Tiệc BBQ & Cà Phê Suối')}
          </h2>
          <p className="text-sm text-ink-muted leading-relaxed font-sans">
            {isEn ? (c?.menuBbqBannerDescEn || 'Pre-order your streamside BBQ set or takeaway items 1 day in advance.') : (c?.menuBbqBannerDesc || menuNotice)}
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
          <a
            href="tel:0382851688"
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-accent-botanical hover:bg-forest-800 text-white text-sm font-sans font-semibold transition-all shadow-sm active:scale-95 whitespace-nowrap"
          >
            <Phone className="w-4 h-4" />
            <span>{isEn ? (c?.menuBbqBannerBtnTextEn || 'Call Hotline 038 285 1688') : (c?.menuBbqBannerBtnText || 'Gọi Hotline 038 285 1688')}</span>
          </a>
          <a
            href="tel:0774659000"
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-white dark:bg-forest-900 hover:bg-forest-100 dark:hover:bg-forest-800 text-ink-primary text-sm font-sans font-semibold border border-forest-200 dark:border-forest-700 transition-all shadow-subtle active:scale-95 whitespace-nowrap"
          >
            <Phone className="w-4 h-4 text-accent-botanical" />
            <span>{isEn ? '+84 774 659 000' : '0774 659 000'}</span>
          </a>
        </div>
      </div>
    </div>
  );

  return (
    <section id="menu-section" className="py-8 sm:py-12 px-4 sm:px-8 max-w-7xl mx-auto z-10 relative">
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

      {/* Editorial Text-Only Dish Detail Modal (Zero image tags) */}
      {selectedDish && (() => {
        const dName =
          isEn && selectedDish.nameEn
            ? selectedDish.nameEn
            : selectedDish.vietnameseTitle || (selectedDish as any).nameVi || selectedDish.name;
        const dDesc =
          isEn && selectedDish.descriptionEn
            ? selectedDish.descriptionEn
            : selectedDish.description || (selectedDish as any).descVi;
        const dNote = isEn && selectedDish.editorialNoteEn ? selectedDish.editorialNoteEn : selectedDish.editorialNote;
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
          : selectedDish.salePriceVnd && selectedDish.salePriceVnd < selectedDish.price
          ? selectedDish.salePriceVnd
          : selectedDish.price;
        const dAvailable = selectedDish.inStock !== false && (selectedDish as any).isAvailable !== false;

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={dName}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
            onClick={() => setSelectedDish(null)}
          >
            <div
              className="w-full max-w-xl bg-paper dark:bg-forest-900 text-ink-primary rounded-2xl border terroir-rule shadow-2xl p-6 sm:p-8 space-y-5 relative"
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
                  {selectedDish.categoryId} • {isEn ? 'EDITORIAL TASTING NOTE' : 'HỒ SƠ HƯƠNG VỊ BẢN ĐỊA'}
                </div>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold">{dName}</h2>
                {dNote && <p className="text-sm font-serif italic text-accent-earth">{dNote}</p>}
              </div>

              <div className="flex flex-wrap items-baseline justify-between gap-2">
                {showPrices && (
                  <div className="font-mono text-2xl font-bold text-accent-botanical">
                    {currencyMode === 'usd'
                      ? `$${(displayPrice / (data.settings.usdExchangeRate || 25000)).toFixed(2)} USD`
                      : `${displayPrice.toLocaleString('vi-VN')}₫`}
                  </div>
                )}
                {!dAvailable && (
                  <span className="text-xs font-mono uppercase px-2.5 py-1 rounded bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 font-bold">
                    {isEn ? 'Sold Out' : 'Tạm hết món'}
                  </span>
                )}
              </div>

              <p className="text-sm text-ink-muted leading-relaxed font-sans">{dDesc}</p>

              {(selectedDish.originRegion || selectedDish.tastingNotes || selectedDish.servingSize) && (
                <div className="flex flex-wrap gap-2 text-sm">
                  {selectedDish.originRegion && (
                    <span className="px-3 py-1 rounded-lg bg-moss-soft border terroir-rule text-accent-earth font-medium">
                      {selectedDish.originRegion}
                    </span>
                  )}
                  {selectedDish.tastingNotes && (
                    <span className="px-3 py-1 rounded-lg bg-moss-soft border terroir-rule">
                      {selectedDish.tastingNotes}
                    </span>
                  )}
                  {selectedDish.servingSize && (
                    <span className="px-3 py-1 rounded-lg bg-moss-soft border terroir-rule">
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
                    className="px-5 py-2.5 rounded-xl bg-accent-botanical text-white text-sm font-semibold inline-flex items-center gap-2"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>{isEn ? 'Add to Order' : 'Thêm vào giỏ hàng'}</span>
                  </button>
                ) : (
                  <a
                    href="tel:0382851688"
                    className="px-5 py-2.5 rounded-xl bg-accent-botanical text-white text-sm font-semibold inline-flex items-center gap-2"
                  >
                    <Phone className="w-4 h-4" />
                    <span>{isEn ? 'Call Barista: +84 382 851 688' : 'Gọi Quầy Pha Chế: 0382 851 688'}</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Sticky Cart Summary Bar when E-Commerce Mode is ON */}
      {commerceEnabled && cartCount > 0 && (
        <div className="fixed bottom-20 lg:bottom-6 left-4 sm:left-6 z-40 flex items-center gap-2">
          <button
            type="button"
            onClick={openCart}
            className="px-4 py-3 rounded-2xl bg-forest-900 dark:bg-forest-800 text-white border border-white/15 shadow-2xl inline-flex items-center gap-2.5 text-sm font-semibold hover:opacity-95 transition-opacity"
          >
            <ShoppingBag className="w-4 h-4 text-emerald-300" />
            <span>
              {isEn ? `Cart (${cartCount})` : `Giỏ (${cartCount})`} · {cartSubtotal.toLocaleString('vi-VN')}₫
            </span>
          </button>
          <Link
            href="/thanh-toan"
            className="px-4 py-3 rounded-2xl bg-accent-botanical text-white shadow-2xl inline-flex items-center gap-2 text-sm font-semibold hover:opacity-95 transition-opacity"
          >
            <span>{isEn ? 'Checkout →' : 'Thanh toán →'}</span>
          </Link>
        </div>
      )}
    </section>
  );
}
