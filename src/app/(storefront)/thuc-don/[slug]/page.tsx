'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Sparkles,
  MapPin,
  Coffee,
  PhoneCall,
  ShoppingBag,
  Heart,
  Check,
  Minus,
  Plus,
  Loader2,
  ArrowRight,
  ChevronRight,
  Tag,
  Leaf,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { MenuItem, ProductVariantItem, ProductOptionGroupItem } from '@/types';
import FooterSection from '@/components/home/FooterSection';

interface SelectedOptionPayload {
  groupId?: string;
  labelVi: string;
  labelEn?: string;
  priceDelta?: number;
}

function slugifyName(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const CATEGORY_LABELS: Record<string, { vi: string; en: string }> = {
  coffee: { vi: 'Cà phê', en: 'Coffee' },
  tea: { vi: 'Trà & Thảo mộc', en: 'Herbal Tea' },
  smoothie: { vi: 'Sinh tố', en: 'Smoothie' },
  juice: { vi: 'Nước ép', en: 'Fresh Juice' },
  'soda-yogurt': { vi: 'Soda / Sữa chua', en: 'Soda & Yogurt' },
  other: { vi: 'Thức uống khác', en: 'Other Drinks' },
  food: { vi: 'Đồ ăn no & Ăn vặt', en: 'Food & Snacks' },
};

export default function MenuItemDetailPage() {
  const params = useParams<{ slug: string }>();
  const rawSlug = decodeURIComponent(String(params?.slug || '')).trim();
  const { data, content, language, addToCart, openCart, cartCount } = useApp();
  const isEn = language === 'en';

  const commerceEnabled = Boolean(
    data.commerceSettings?.commerceEnabled ?? data.settings?.commerceEnabled ?? false
  );
  const enableCustomerPortal = Boolean(
    data.commerceSettings?.enableCustomerPortal ?? data.settings?.enableCustomerPortal ?? false
  );
  const showPrices = content?.menuShowPrices !== false;
  const usdRate = data.settings?.usdExchangeRate || 25000;

  const menuBaseHref = isEn ? '/en/menu' : '/thuc-don';
  const checkoutHref = isEn ? '/en/checkout' : '/thanh-toan';
  const accountHref = isEn ? '/en/account' : '/tai-khoan';

  const [fetchedItem, setFetchedItem] = useState<MenuItem | null>(null);
  const [fallbackList, setFallbackList] = useState<MenuItem[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(true);

  const [selectedProductVariantId, setSelectedProductVariantId] = useState<string>('');
  const [selectedLegacyVariantIdx, setSelectedLegacyVariantIdx] = useState<number>(0);
  const [selectedOptionsMap, setSelectedOptionsMap] = useState<Record<string, string[]>>({});
  const [quantity, setQuantity] = useState<number>(1);
  const [justAdded, setJustAdded] = useState<boolean>(false);

  const [wishlisted, setWishlisted] = useState<boolean>(false);
  const [wishlistBusy, setWishlistBusy] = useState<boolean>(false);
  const [wishlistNotice, setWishlistNotice] = useState<string>('');

  const matchBySlug = (list: MenuItem[], target: string): MenuItem | null => {
    const clean = target.toLowerCase();
    return (
      list.find((m) => m.id.toLowerCase() === clean) ||
      list.find((m) => m.sku && m.sku.toLowerCase() === clean) ||
      list.find((m) => slugifyName(m.vietnameseTitle || m.name) === clean) ||
      list.find((m) => m.nameEn && slugifyName(m.nameEn) === clean) ||
      null
    );
  };

  const contextItem = useMemo(
    () => matchBySlug(data.menu || [], rawSlug),
    [data.menu, rawSlug]
  );

  // Hydrate detail (including ProductVariant & ProductOptionGroup) from /api/menu/[id] or /api/menu
  useEffect(() => {
    if (!rawSlug) {
      setLoadingDetail(false);
      return;
    }
    let active = true;
    setLoadingDetail(true);

    const targetId = contextItem?.id || rawSlug;
    fetch(`/api/menu/${encodeURIComponent(targetId)}`, { cache: 'no-store' })
      .then((res) => res.json().catch(() => null))
      .then(async (json) => {
        if (!active) return;
        if (json?.success && json.data) {
          setFetchedItem(json.data);
          setLoadingDetail(false);
          return;
        }
        const listRes = await fetch('/api/menu', { cache: 'no-store' }).catch(() => null);
        const listJson = listRes ? await listRes.json().catch(() => null) : null;
        if (active && listJson?.success && Array.isArray(listJson.data)) {
          setFallbackList(listJson.data);
          const matched = matchBySlug(listJson.data, rawSlug);
          if (matched) setFetchedItem(matched);
        }
        if (active) setLoadingDetail(false);
      })
      .catch(() => {
        if (active) setLoadingDetail(false);
      });

    return () => {
      active = false;
    };
  }, [rawSlug, contextItem?.id]);

  const item: MenuItem | null = useMemo(() => {
    if (fetchedItem && contextItem) {
      return { ...contextItem, ...fetchedItem };
    }
    return fetchedItem || contextItem || null;
  }, [fetchedItem, contextItem]);

  const productVariants: ProductVariantItem[] = useMemo(() => {
    if (!item?.variantsList || !Array.isArray(item.variantsList)) return [];
    return item.variantsList.filter((v) => v.isActive !== false);
  }, [item]);

  const legacyVariants = useMemo(() => {
    if (!item) return [];
    return isEn && item.variantsEn && item.variantsEn.length > 0
      ? item.variantsEn
      : item.variants || [];
  }, [item, isEn]);

  const optionGroups: ProductOptionGroupItem[] = useMemo(() => {
    if (!item?.resolvedOptionGroups || !Array.isArray(item.resolvedOptionGroups)) return [];
    return item.resolvedOptionGroups;
  }, [item]);

  useEffect(() => {
    if (productVariants.length > 0) {
      setSelectedProductVariantId((prev) =>
        productVariants.some((v) => v.id === prev) ? prev : productVariants[0].id
      );
    } else {
      setSelectedProductVariantId('');
    }
    setSelectedLegacyVariantIdx(0);
    setSelectedOptionsMap({});
    setQuantity(1);
  }, [item?.id, productVariants]);

  // Check if item is already in customer's wishlist when portal is enabled
  useEffect(() => {
    if (!enableCustomerPortal || !item?.id) return;
    let active = true;
    fetch('/api/customer/wishlist', { cache: 'no-store', credentials: 'include' })
      .then((res) => res.json().catch(() => null))
      .then((json) => {
        if (!active || !json?.success || !Array.isArray(json.data)) return;
        const found = json.data.some((entry: { menuItemId?: string }) => entry.menuItemId === item.id);
        setWishlisted(found);
      })
      .catch(() => {
        // Not logged in or offline — safe ignore
      });
    return () => {
      active = false;
    };
  }, [enableCustomerPortal, item?.id]);

  const relatedItems = useMemo(() => {
    if (!item) return [];
    const pool = data.menu && data.menu.length > 0 ? data.menu : fallbackList;
    return pool
      .filter(
        (m) =>
          m.id !== item.id &&
          m.isVisible !== false &&
          m.categoryId === item.categoryId
      )
      .slice(0, 4);
  }, [item, data.menu, fallbackList]);

  if (!item && loadingDetail) {
    return (
      <main className="min-h-screen pt-[72px] bg-paper text-ink-primary">
        <div className="max-w-5xl mx-auto px-4 py-20 text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-accent-botanical mx-auto" />
          <p className="text-sm text-ink-muted">
            {isEn ? 'Loading dish details...' : 'Đang tải thông tin món...'}
          </p>
        </div>
        <FooterSection />
      </main>
    );
  }

  if (!item) {
    return (
      <main className="min-h-screen pt-[72px] bg-paper text-ink-primary">
        <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-5">
          <Coffee className="w-10 h-10 mx-auto text-ink-muted" />
          <h1 className="font-serif text-3xl font-bold">
            {isEn ? 'Menu Item Not Found' : 'Không Tìm Thấy Món'}
          </h1>
          <p className="text-sm text-ink-muted">
            {isEn
              ? 'This item may have been updated or moved. Please explore our full 67-item menu.'
              : 'Món bạn tìm hiện chưa có hoặc đã được cập nhật. Vui lòng xem toàn bộ thực đơn 67 món.'}
          </p>
          <Link
            href={menuBaseHref}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-accent-botanical text-white text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isEn ? 'Back to Menu' : 'Quay về Thực đơn'}</span>
          </Link>
        </div>
        <FooterSection />
      </main>
    );
  }

  const isAvailable =
    item.inStock !== false && item.isAvailable !== false && item.allowOrdering !== false;
  const title = isEn && item.nameEn ? item.nameEn : item.vietnameseTitle || item.name;
  const desc = isEn && item.descriptionEn ? item.descriptionEn : item.description;
  const note = isEn && item.editorialNoteEn ? item.editorialNoteEn : item.editorialNote;
  const highlight = isEn && item.highlightEn ? item.highlightEn : item.highlight;
  const catInfo = CATEGORY_LABELS[item.categoryId] || { vi: item.categoryId, en: item.categoryId };
  const categoryHref = `${menuBaseHref}?cat=${encodeURIComponent(item.categoryId)}`;

  const activeProductVariant = productVariants.find((v) => v.id === selectedProductVariantId);
  const safeLegacyIdx = Math.max(
    0,
    Math.min(Math.max(0, legacyVariants.length - 1), selectedLegacyVariantIdx)
  );
  const activeLegacyVariant =
    productVariants.length === 0 && legacyVariants.length > 0
      ? legacyVariants[safeLegacyIdx]
      : undefined;

  const hasBaseSale = Boolean(
    item.salePriceVnd && item.salePriceVnd > 0 && item.salePriceVnd < item.price
  );
  const basePrice = hasBaseSale && item.salePriceVnd ? item.salePriceVnd : item.price;

  let resolvedUnitPrice = basePrice;
  let originalPriceForDisplay: number | null =
    hasBaseSale && !activeProductVariant && !activeLegacyVariant ? item.price : null;

  if (activeProductVariant) {
    const pvHasSale = Boolean(
      activeProductVariant.salePriceVnd &&
        activeProductVariant.salePriceVnd > 0 &&
        activeProductVariant.salePriceVnd < activeProductVariant.priceVnd
    );
    resolvedUnitPrice =
      pvHasSale && activeProductVariant.salePriceVnd
        ? activeProductVariant.salePriceVnd
        : activeProductVariant.priceVnd;
    originalPriceForDisplay = pvHasSale ? activeProductVariant.priceVnd : null;
  } else if (activeLegacyVariant) {
    resolvedUnitPrice = activeLegacyVariant.price;
    originalPriceForDisplay = null;
  }

  // Structured selectedOptions (kept strictly separate from variantName so server prices option deltas accurately)
  let optionDeltaSum = 0;
  const selectedOptionEntries: SelectedOptionPayload[] = [];
  for (const grp of optionGroups) {
    const selectedLabels = selectedOptionsMap[grp.id] || [];
    for (const lbl of selectedLabels) {
      const opt = (grp.options || []).find((o) => o.labelVi === lbl || o.labelEn === lbl);
      if (opt) {
        const delta = Math.max(0, Math.round(Number(opt.priceDelta) || 0));
        optionDeltaSum += delta;
        selectedOptionEntries.push({
          groupId: grp.id,
          labelVi: opt.labelVi,
          ...(opt.labelEn ? { labelEn: opt.labelEn } : {}),
          priceDelta: delta,
        });
      }
    }
  }

  const finalUnitPrice = resolvedUnitPrice + optionDeltaSum;
  const lineTotal = finalUnitPrice * quantity;
  const usdEstimate = (finalUnitPrice / usdRate).toFixed(2);
  const salePercent =
    originalPriceForDisplay && originalPriceForDisplay > resolvedUnitPrice
      ? Math.max(
          1,
          Math.round(((originalPriceForDisplay - resolvedUnitPrice) / originalPriceForDisplay) * 100)
        )
      : 0;

  const toggleGroupOption = (group: ProductOptionGroupItem, labelVi: string) => {
    setSelectedOptionsMap((prev) => {
      const current = prev[group.id] || [];
      if (group.type === 'SINGLE') {
        return { ...prev, [group.id]: current.includes(labelVi) ? [] : [labelVi] };
      }
      return {
        ...prev,
        [group.id]: current.includes(labelVi)
          ? current.filter((x) => x !== labelVi)
          : [...current, labelVi],
      };
    });
  };

  const handleAddToCart = () => {
    let variantName: string | undefined;
    if (activeProductVariant) {
      variantName =
        isEn && activeProductVariant.nameEn
          ? activeProductVariant.nameEn
          : activeProductVariant.nameVi;
    } else if (activeLegacyVariant) {
      // Preserve canonical VI variant name for legacy DB matching if available
      variantName = item.variants?.[safeLegacyIdx]?.name || activeLegacyVariant.name;
    }

    addToCart(
      {
        menuItemId: item.id,
        variantId: activeProductVariant?.id,
        nameVi: item.vietnameseTitle || item.name,
        nameEn: item.nameEn,
        variantName,
        selectedOptions:
          selectedOptionEntries.length > 0 ? selectedOptionEntries : undefined,
        unitPrice: finalUnitPrice,
      },
      quantity
    );
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1800);
  };

  const handleToggleWishlist = async () => {
    setWishlistBusy(true);
    setWishlistNotice('');
    try {
      const res = await fetch(
        wishlisted
          ? `/api/customer/wishlist?menuItemId=${encodeURIComponent(item.id)}`
          : '/api/customer/wishlist',
        {
          method: wishlisted ? 'DELETE' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: wishlisted ? undefined : JSON.stringify({ menuItemId: item.id }),
        }
      );
      const json = await res.json().catch(() => null);
      if (res.status === 401) {
        setWishlistNotice(
          isEn
            ? 'Please sign in at Customer Account to save favorites.'
            : 'Vui lòng đăng nhập tại Tài khoản khách hàng để lưu món yêu thích.'
        );
        return;
      }
      if (res.ok && json?.success) {
        setWishlisted(!wishlisted);
        setWishlistNotice(
          !wishlisted
            ? isEn
              ? 'Saved to your favorites!'
              : 'Đã lưu vào Món yêu thích!'
            : isEn
            ? 'Removed from favorites.'
            : 'Đã bỏ khỏi Món yêu thích.'
        );
      } else {
        setWishlistNotice(
          json?.error || (isEn ? 'Unable to update wishlist.' : 'Không thể cập nhật yêu thích.')
        );
      }
    } catch {
      setWishlistNotice(isEn ? 'Connection error.' : 'Lỗi kết nối.');
    } finally {
      setWishlistBusy(false);
    }
  };

  return (
    <main className="min-h-screen pt-[72px] bg-paper text-ink-primary pb-20 lg:pb-0">
      {/* 100% Pure Text Menu Detail (Strictly ZERO image tags) */}
      <article className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-12">
        {/* Editorial Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b terroir-rule pb-4">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-sm font-sans"
          >
            <Link
              href={menuBaseHref}
              className="inline-flex items-center gap-1.5 font-semibold text-accent-botanical hover:underline"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{isEn ? 'Menu' : 'Thực Đơn'}</span>
            </Link>
            <ChevronRight className="w-4 h-4 text-ink-muted" />
            <Link href={categoryHref} className="text-ink-muted hover:text-accent-botanical">
              {isEn ? catInfo.en : catInfo.vi}
            </Link>
            <ChevronRight className="w-4 h-4 text-ink-muted" />
            <span className="font-medium text-ink-primary truncate max-w-[220px] sm:max-w-xs">
              {title}
            </span>
          </nav>

          <span className="text-xs font-mono uppercase tracking-widest text-ink-muted">
            {isEn ? 'TEXT-ONLY EDITORIAL MENU' : 'THỰC ĐƠN THUẦN CHỮ • CẨM CÙ HOUSE'}
          </span>
        </div>

        {/* 2-Column Editorial Product Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: Editorial Tasting Sheet (lg:col-span-7) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-forest-900 border terroir-rule shadow-subtle space-y-6">
              <div className="space-y-3 border-b terroir-rule pb-6">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={categoryHref}
                    className="text-xs font-mono uppercase tracking-wider px-2.5 py-1 rounded bg-moss-soft border terroir-rule text-accent-botanical font-bold hover:border-accent-botanical transition-colors"
                  >
                    {isEn ? catInfo.en : catInfo.vi}
                  </Link>
                  {salePercent > 0 && (
                    <span className="text-xs font-mono uppercase tracking-wider px-2.5 py-1 rounded bg-accent-earth text-white font-bold inline-flex items-center gap-1">
                      <Tag className="w-3 h-3" />
                      <span>-{salePercent}%</span>
                    </span>
                  )}
                  {highlight && (
                    <span className="text-xs font-mono uppercase tracking-wider px-2.5 py-1 rounded bg-moss-soft border terroir-rule text-accent-earth font-semibold inline-flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      <span>{highlight}</span>
                    </span>
                  )}
                  {!isAvailable && (
                    <span className="text-xs font-mono uppercase px-2.5 py-1 rounded bg-red-100 dark:bg-red-950/70 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-200 font-bold">
                      {isEn ? 'Temporarily Unavailable' : 'Tạm hết món'}
                    </span>
                  )}
                </div>

                <h1 className="font-serif text-3xl sm:text-5xl font-bold text-ink-primary leading-tight">
                  {title}
                </h1>

                {note && (
                  <p className="text-base font-serif italic text-accent-earth leading-relaxed">
                    {note}
                  </p>
                )}
              </div>

              {/* Description */}
              <div className="space-y-2">
                <h2 className="text-xs font-mono uppercase tracking-wider text-ink-muted font-bold">
                  {isEn ? 'ABOUT THIS OFFERING' : 'MÔ TẢ HƯƠNG VỊ'}
                </h2>
                <p className="text-[15px] text-ink-primary leading-relaxed font-sans">{desc}</p>
              </div>

              {/* Terroir / Origin / Tasting Notes / Ingredients */}
              {(item.originRegion ||
                item.tastingNotes ||
                item.servingSize ||
                (item.ingredients && item.ingredients.length > 0)) && (
                <div className="p-5 rounded-xl bg-moss-soft/80 border terroir-rule space-y-4">
                  <div className="text-xs font-mono uppercase tracking-wider text-accent-earth font-bold flex items-center gap-1.5">
                    <Leaf className="w-3.5 h-3.5" />
                    <span>
                      {isEn ? 'TERROIR & TASTING PROFILE' : 'HỒ SƠ NGUỒN GỐC & HƯƠNG VỊ'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    {item.originRegion && (
                      <div>
                        <span className="font-semibold text-ink-primary block">
                          {isEn ? 'Origin Region' : 'Vùng trồng / Nguồn gốc'}
                        </span>
                        <span className="text-ink-muted inline-flex items-center gap-1 mt-1">
                          <MapPin className="w-3.5 h-3.5 text-accent-botanical shrink-0" />
                          <span>{item.originRegion}</span>
                        </span>
                      </div>
                    )}
                    {item.tastingNotes && (
                      <div>
                        <span className="font-semibold text-ink-primary block">
                          {isEn ? 'Tasting Notes' : 'Nốt hương vị'}
                        </span>
                        <span className="text-ink-muted block mt-1">{item.tastingNotes}</span>
                      </div>
                    )}
                    {item.servingSize && (
                      <div>
                        <span className="font-semibold text-ink-primary block">
                          {isEn ? 'Serving Size' : 'Định lượng phục vụ'}
                        </span>
                        <span className="text-ink-muted block mt-1">{item.servingSize}</span>
                      </div>
                    )}
                    {item.ingredients && item.ingredients.length > 0 && (
                      <div className="sm:col-span-2">
                        <span className="font-semibold text-ink-primary block mb-2">
                          {isEn ? 'Key Botanicals & Ingredients' : 'Thành phần tuyển chọn'}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {item.ingredients.map((ing) => (
                            <span
                              key={ing}
                              className="px-2.5 py-1 rounded-lg bg-white dark:bg-forest-900 border terroir-rule text-sm text-ink-primary"
                            >
                              {ing}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Craft Commitment Note */}
              <div className="pt-2 border-t terroir-rule text-sm text-ink-muted flex flex-wrap items-center justify-between gap-2">
                <span>
                  {isEn
                    ? 'Hand-crafted fresh to order at Hẻm 437 Hùng Vương, Gia Nghĩa.'
                    : 'Pha chế thủ công tươi mới theo từng đơn tại Hẻm 437 Hùng Vương, Gia Nghĩa.'}
                </span>
                <span className="font-mono text-xs uppercase text-accent-botanical font-semibold">
                  {isEn ? '100% Pure Ingredients' : '100% Nguyên Liệu Mộc'}
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT: Sticky Order Configuration & Actions Panel (lg:col-span-5) */}
          <aside className="lg:col-span-5 lg:sticky lg:top-[112px] space-y-5">
            <div className="p-6 rounded-2xl bg-white dark:bg-forest-900 border terroir-rule shadow-subtle space-y-5">
              {/* Price Header */}
              {showPrices && (
                <div className="pb-4 border-b terroir-rule space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-3xl font-bold text-accent-botanical">
                        {finalUnitPrice.toLocaleString('vi-VN')}₫
                      </span>
                      {originalPriceForDisplay && (
                        <span className="font-mono text-base text-ink-muted line-through">
                          {originalPriceForDisplay.toLocaleString('vi-VN')}₫
                        </span>
                      )}
                    </div>
                    <span className="text-sm font-mono text-ink-muted">~ ${usdEstimate} USD</span>
                  </div>
                  {optionDeltaSum > 0 && (
                    <p className="text-sm text-accent-earth font-mono">
                      {isEn
                        ? `Includes +${optionDeltaSum.toLocaleString('vi-VN')}₫ add-ons`
                        : `Đã gồm +${optionDeltaSum.toLocaleString('vi-VN')}₫ tùy chọn thêm`}
                    </p>
                  )}
                </div>
              )}

              {/* ProductVariant Selector (DB normalized variants) */}
              {productVariants.length > 0 && (
                <div className="space-y-2.5">
                  <div className="text-xs font-mono uppercase tracking-wider text-ink-muted font-bold">
                    {isEn ? 'Select Size / Variant' : 'Chọn phân loại món'}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {productVariants.map((pv) => {
                      const vPrice =
                        pv.salePriceVnd && pv.salePriceVnd < pv.priceVnd
                          ? pv.salePriceVnd
                          : pv.priceVnd;
                      const active = selectedProductVariantId === pv.id;
                      return (
                        <button
                          key={pv.id}
                          type="button"
                          onClick={() => setSelectedProductVariantId(pv.id)}
                          className={`px-3.5 py-2 rounded-xl text-sm font-medium border transition-colors ${
                            active
                              ? 'bg-accent-botanical text-white border-accent-botanical font-semibold shadow-xs'
                              : 'bg-paper terroir-rule text-ink-primary hover:border-accent-botanical'
                          }`}
                        >
                          {isEn && pv.nameEn ? pv.nameEn : pv.nameVi}
                          {showPrices ? ` · ${vPrice.toLocaleString('vi-VN')}₫` : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Legacy Variants Selector (JSON variants when ProductVariant not used) */}
              {productVariants.length === 0 && legacyVariants.length > 0 && (
                <div className="space-y-2.5">
                  <div className="text-xs font-mono uppercase tracking-wider text-ink-muted font-bold">
                    {isEn ? 'Choose Preparation' : 'Tùy chọn pha chế'}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {legacyVariants.map((v, idx) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedLegacyVariantIdx(idx)}
                        className={`px-3.5 py-2 rounded-xl text-sm font-medium border transition-colors ${
                          selectedLegacyVariantIdx === idx
                            ? 'bg-accent-botanical text-white border-accent-botanical font-semibold shadow-xs'
                            : 'bg-paper terroir-rule text-ink-primary hover:border-accent-botanical'
                        }`}
                      >
                        {v.name}
                        {showPrices ? ` · ${v.price.toLocaleString('vi-VN')}₫` : ''}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* ProductOptionGroup Selector (structured option pills with +priceDelta) */}
              {optionGroups.length > 0 && (
                <div className="space-y-4 pt-3 border-t terroir-rule">
                  {optionGroups.map((grp) => (
                    <div key={grp.id} className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono uppercase tracking-wider text-ink-muted font-bold">
                          {isEn && grp.nameEn ? grp.nameEn : grp.nameVi}
                        </span>
                        <span className="text-xs font-sans text-ink-muted">
                          {grp.type === 'SINGLE'
                            ? isEn
                              ? 'Pick 1'
                              : 'Chọn 1'
                            : isEn
                            ? 'Multi-select'
                            : 'Chọn nhiều'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {(grp.options || []).map((opt, oIdx) => {
                          const optId = `opt-${grp.id}-${oIdx}`;
                          const isChecked = (selectedOptionsMap[grp.id] || []).includes(opt.labelVi);
                          const delta = Math.max(0, Math.round(Number(opt.priceDelta) || 0));
                          return (
                            <label
                              key={optId}
                              htmlFor={optId}
                              className={`px-3.5 py-2 rounded-xl border text-sm cursor-pointer inline-flex items-center gap-2 transition-colors ${
                                isChecked
                                  ? 'bg-accent-botanical text-white border-accent-botanical font-semibold shadow-xs'
                                  : 'bg-paper terroir-rule text-ink-primary hover:border-accent-botanical'
                              }`}
                            >
                              <input
                                id={optId}
                                name={`option-${grp.id}`}
                                type={grp.type === 'SINGLE' ? 'radio' : 'checkbox'}
                                checked={isChecked}
                                onChange={() => toggleGroupOption(grp, opt.labelVi)}
                                className="sr-only"
                              />
                              <span>{isEn && opt.labelEn ? opt.labelEn : opt.labelVi}</span>
                              {delta > 0 && showPrices && (
                                <span
                                  className={`font-mono text-xs ${
                                    isChecked ? 'text-white/90' : 'text-accent-earth font-semibold'
                                  }`}
                                >
                                  +{delta.toLocaleString('vi-VN')}₫
                                </span>
                              )}
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Quantity & Live Total + Primary CTAs */}
              {commerceEnabled && isAvailable ? (
                <div className="space-y-4 pt-3 border-t terroir-rule">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-ink-primary">
                      {isEn ? 'Quantity' : 'Số lượng'}
                    </span>
                    <div className="inline-flex items-center rounded-xl border terroir-rule bg-paper">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        aria-label={isEn ? 'Decrease quantity' : 'Giảm số lượng'}
                        className="w-10 h-10 flex items-center justify-center hover:text-accent-botanical"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-10 text-center font-mono text-base font-bold">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                        aria-label={isEn ? 'Increase quantity' : 'Tăng số lượng'}
                        className="w-10 h-10 flex items-center justify-center hover:text-accent-botanical"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {showPrices && (
                    <div className="p-3.5 rounded-xl bg-moss-soft/80 border terroir-rule flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-ink-muted">
                        {isEn ? 'Estimated Total' : 'Tạm tính món này'}
                      </span>
                      <span className="font-mono text-xl font-bold text-accent-earth">
                        {lineTotal.toLocaleString('vi-VN')}₫
                      </span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleAddToCart}
                    className="w-full py-3.5 px-5 rounded-xl bg-accent-botanical text-white text-sm font-bold inline-flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.99] transition-all shadow-sm"
                  >
                    {justAdded ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <ShoppingBag className="w-4 h-4" />
                    )}
                    <span>
                      {justAdded
                        ? isEn
                          ? 'Added to Cart ✓'
                          : 'Đã thêm vào giỏ ✓'
                        : isEn
                        ? `+ Add to Cart · ${lineTotal.toLocaleString('vi-VN')}₫`
                        : `+ Thêm vào giỏ · ${lineTotal.toLocaleString('vi-VN')}₫`}
                    </span>
                  </button>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={openCart}
                      className="py-2.5 px-3 rounded-xl bg-moss-soft border terroir-rule text-sm font-semibold text-ink-primary hover:border-accent-botanical transition-colors"
                    >
                      {isEn
                        ? `Cart (${cartCount})`
                        : `Giỏ hàng (${cartCount})`}
                    </button>
                    <Link
                      href={checkoutHref}
                      className="py-2.5 px-3 rounded-xl bg-paper border terroir-rule text-sm font-semibold text-accent-earth hover:border-accent-earth text-center inline-flex items-center justify-center gap-1 transition-colors"
                    >
                      <span>{isEn ? 'Checkout' : 'Thanh toán'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 pt-3 border-t terroir-rule">
                  <a
                    href="tel:0382851688"
                    className="w-full px-5 py-3.5 rounded-xl bg-accent-botanical text-white text-sm font-bold inline-flex items-center justify-center gap-2 hover:opacity-95 transition-opacity shadow-sm"
                  >
                    <PhoneCall className="w-4 h-4" />
                    <span>{isEn ? 'Hotline: +84 382 851 688' : 'Hotline: 0382 851 688'}</span>
                  </a>
                  <a
                    href="tel:0774659000"
                    className="w-full px-5 py-3 rounded-xl bg-moss-soft border terroir-rule text-sm font-semibold text-ink-primary text-center block hover:border-accent-botanical"
                  >
                    {isEn ? '+84 774 659 000' : '0774 659 000'}
                  </a>
                </div>
              )}

              {/* Wishlist Action */}
              {enableCustomerPortal && (
                <div className="pt-3 border-t terroir-rule space-y-2.5">
                  <button
                    type="button"
                    onClick={handleToggleWishlist}
                    disabled={wishlistBusy}
                    className={`w-full px-4 py-2.5 rounded-xl border text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                      wishlisted
                        ? 'bg-red-50 dark:bg-red-950/50 border-red-300 dark:border-red-800 text-red-700 dark:text-red-200'
                        : 'bg-moss-soft terroir-rule text-ink-primary hover:border-accent-botanical'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
                    <span>
                      {wishlisted
                        ? isEn
                          ? 'Saved in Favorites'
                          : 'Đã lưu trong Yêu thích'
                        : isEn
                        ? 'Save to Favorites'
                        : 'Thêm vào Món Yêu Thích'}
                    </span>
                  </button>

                  {wishlistNotice && (
                    <div className="p-3 rounded-xl bg-moss-soft border terroir-rule text-sm text-ink-primary flex flex-wrap items-center justify-between gap-2">
                      <span>{wishlistNotice}</span>
                      <Link
                        href={accountHref}
                        className="font-semibold text-accent-botanical hover:underline"
                      >
                        {isEn ? 'Go to Account →' : 'Đi tới Tài khoản →'}
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>

        {/* Same-Category Text-Only Recommendations (Zero image tags) */}
        {relatedItems.length > 0 && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b terroir-rule pb-3">
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ink-primary">
                {isEn ? `More in ${catInfo.en}` : `Gợi Ý Cùng Nhóm ${catInfo.vi}`}
              </h2>
              <Link
                href={categoryHref}
                className="text-sm font-semibold text-accent-botanical hover:underline inline-flex items-center gap-1"
              >
                <span>
                  {isEn ? `View all ${catInfo.en}` : `Xem toàn bộ ${catInfo.vi}`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {relatedItems.map((rel) => {
                const relTitle =
                  isEn && rel.nameEn ? rel.nameEn : rel.vietnameseTitle || rel.name;
                const relDesc =
                  isEn && rel.descriptionEn ? rel.descriptionEn : rel.description;
                const relPrice =
                  rel.salePriceVnd && rel.salePriceVnd < rel.price
                    ? rel.salePriceVnd
                    : rel.price;
                return (
                  <Link
                    key={rel.id}
                    href={
                      isEn
                        ? `/en/menu/${encodeURIComponent(rel.id)}`
                        : `/thuc-don/${encodeURIComponent(rel.id)}`
                    }
                    className="p-5 rounded-xl bg-white dark:bg-forest-900 border terroir-rule hover:border-accent-botanical shadow-subtle transition-all flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-serif text-lg font-bold text-ink-primary">
                          {relTitle}
                        </h3>
                        {showPrices && (
                          <span className="font-mono text-sm font-bold text-accent-botanical shrink-0">
                            {`${Number(relPrice || 0).toLocaleString('vi-VN')}₫`}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-ink-muted line-clamp-2">{relDesc}</p>
                    </div>
                    <span className="text-sm font-semibold text-accent-earth inline-flex items-center gap-1">
                      <span>{isEn ? 'View tasting details' : 'Xem chi tiết món'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </article>

      {/* Sticky Mobile Bottom Add-to-Cart Action Bar (positioned clear of MobileBottomBar & QuickSupportWidget) */}
      {commerceEnabled && isAvailable && (
        <div className="lg:hidden fixed bottom-[76px] left-3 right-[76px] z-40">
          <div className="p-2 rounded-2xl bg-[#1B2F24] text-[#FAF6EE] border border-white/15 shadow-2xl flex items-center justify-between gap-2.5">
            <div className="pl-2 min-w-0">
              <div className="text-xs font-mono uppercase text-[#D5E3D9]">
                {quantity} × {isEn ? 'Item' : 'Phần'}
              </div>
              {showPrices && (
                <div className="font-mono text-base font-bold text-[#86EFAC] truncate">
                  {lineTotal.toLocaleString('vi-VN')}₫
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={handleAddToCart}
              className="px-4 py-2.5 rounded-xl bg-[#D97C59] hover:bg-[#c56c4b] text-white text-sm font-bold inline-flex items-center gap-1.5 shrink-0"
            >
              {justAdded ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
              <span>
                {justAdded
                  ? isEn
                    ? 'Added ✓'
                    : 'Đã thêm ✓'
                  : isEn
                  ? '+ Add'
                  : '+ Thêm giỏ'}
              </span>
            </button>
          </div>
        </div>
      )}

      <FooterSection />
    </main>
  );
}
