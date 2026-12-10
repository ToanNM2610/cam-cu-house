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
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { MenuItem, ProductVariantItem, ProductOptionGroupItem } from '@/types';
import FooterSection from '@/components/home/FooterSection';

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
  const { data, content, language, addToCart, openCart } = useApp();
  const isEn = language === 'en';

  const commerceEnabled = Boolean(
    data.commerceSettings?.commerceEnabled ?? data.settings?.commerceEnabled ?? false
  );
  const enableCustomerPortal = Boolean(
    data.commerceSettings?.enableCustomerPortal ?? data.settings?.enableCustomerPortal ?? false
  );
  const showPrices = content?.menuShowPrices !== false;
  const usdRate = data.settings?.usdExchangeRate || 25000;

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
        // Fallback: fetch /api/menu list if slug wasn't an exact ID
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
        const found = json.data.some((entry: any) => entry.menuItemId === item.id);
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
        <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-3">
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
            href={isEn ? '/en/menu' : '/thuc-don'}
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

  const activeProductVariant = productVariants.find((v) => v.id === selectedProductVariantId);
  const activeLegacyVariant =
    productVariants.length === 0 && legacyVariants.length > 0
      ? legacyVariants[Math.max(0, Math.min(legacyVariants.length - 1, selectedLegacyVariantIdx))]
      : undefined;

  const basePrice =
    item.salePriceVnd && item.salePriceVnd < item.price ? item.salePriceVnd : item.price;

  let resolvedUnitPrice = basePrice;
  if (activeProductVariant) {
    resolvedUnitPrice =
      activeProductVariant.salePriceVnd &&
      activeProductVariant.salePriceVnd < activeProductVariant.priceVnd
        ? activeProductVariant.salePriceVnd
        : activeProductVariant.priceVnd;
  } else if (activeLegacyVariant) {
    resolvedUnitPrice = activeLegacyVariant.price;
  }

  let optionDeltaSum = 0;
  const chosenOptionLabels: string[] = [];
  for (const grp of optionGroups) {
    const selectedLabels = selectedOptionsMap[grp.id] || [];
    for (const lbl of selectedLabels) {
      const opt = (grp.options || []).find(
        (o) => o.labelVi === lbl || o.labelEn === lbl
      );
      if (opt) {
        optionDeltaSum += Math.max(0, Math.round(Number(opt.priceDelta) || 0));
        chosenOptionLabels.push(isEn && opt.labelEn ? opt.labelEn : opt.labelVi);
      }
    }
  }

  const finalUnitPrice = resolvedUnitPrice + optionDeltaSum;
  const usdEstimate = (finalUnitPrice / usdRate).toFixed(2);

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
    const variantLabelParts: string[] = [];
    if (activeProductVariant) {
      variantLabelParts.push(
        isEn && activeProductVariant.nameEn ? activeProductVariant.nameEn : activeProductVariant.nameVi
      );
    } else if (activeLegacyVariant) {
      variantLabelParts.push(activeLegacyVariant.name);
    }
    if (chosenOptionLabels.length > 0) {
      variantLabelParts.push(chosenOptionLabels.join(', '));
    }

    addToCart(
      {
        menuItemId: item.id,
        variantId: activeProductVariant?.id,
        nameVi: item.vietnameseTitle || item.name,
        nameEn: item.nameEn,
        variantName: variantLabelParts.join(' · ') || undefined,
        unitPrice: finalUnitPrice,
      },
      quantity
    );
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1800);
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
        setWishlistNotice(json?.error || (isEn ? 'Unable to update wishlist.' : 'Không thể cập nhật yêu thích.'));
      }
    } catch {
      setWishlistNotice(isEn ? 'Connection error.' : 'Lỗi kết nối.');
    } finally {
      setWishlistBusy(false);
    }
  };

  return (
    <main className="min-h-screen pt-[72px] bg-paper text-ink-primary">
      {/* 100% Pure Text Menu Detail (Zero image tags) */}
      <article className="max-w-4xl mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-10">
        {/* Back Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={isEn ? '/en/menu' : '/thuc-don'}
            className="inline-flex items-center gap-2 text-sm font-semibold text-accent-botanical hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isEn ? 'Back to Botanical Menu' : 'Quay về Thực Đơn 67 Món'}</span>
          </Link>
          <span className="text-xs font-mono uppercase tracking-widest text-ink-muted">
            {isEn ? 'TEXT-ONLY EDITORIAL MENU' : 'THỰC ĐƠN THUẦN CHỮ • CẨM CÙ HOUSE'}
          </span>
        </div>

        {/* Main Item Card */}
        <div className="p-6 sm:p-10 rounded-2xl bg-white dark:bg-forest-900 border terroir-rule shadow-subtle space-y-6">
          <div className="space-y-3 border-b terroir-rule pb-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono uppercase tracking-wider px-2.5 py-1 rounded bg-moss-soft border terroir-rule text-accent-botanical font-bold">
                {isEn ? catInfo.en : catInfo.vi}
              </span>
              {highlight && (
                <span className="text-xs font-mono uppercase tracking-wider px-2.5 py-1 rounded bg-moss-soft border terroir-rule text-accent-earth font-semibold inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  <span>{highlight}</span>
                </span>
              )}
              {!isAvailable && (
                <span className="text-xs font-mono uppercase px-2.5 py-1 rounded bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 font-bold">
                  {isEn ? 'Temporarily Unavailable' : 'Tạm hết món'}
                </span>
              )}
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl font-bold text-ink-primary leading-tight">
              {title}
            </h1>

            {note && (
              <p className="text-base font-serif italic text-accent-earth">
                {note}
              </p>
            )}
          </div>

          {/* Price Block */}
          {showPrices && (
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-3xl font-bold text-accent-botanical">
                  {finalUnitPrice.toLocaleString('vi-VN')}₫
                </span>
                {item.salePriceVnd && item.salePriceVnd < item.price && !activeProductVariant && !activeLegacyVariant && (
                  <span className="font-mono text-base text-ink-muted line-through">
                    {item.price.toLocaleString('vi-VN')}₫
                  </span>
                )}
              </div>
              <span className="text-sm font-mono text-ink-muted">
                ~ ${usdEstimate} USD
              </span>
            </div>
          )}

          {/* Description */}
          <p className="text-base text-ink-muted leading-relaxed font-sans">
            {desc}
          </p>

          {/* Terroir / Origin / Tasting Notes / Ingredients */}
          {(item.originRegion || item.tastingNotes || item.servingSize || (item.ingredients && item.ingredients.length > 0)) && (
            <div className="p-5 rounded-xl bg-moss-soft/70 border terroir-rule space-y-3">
              <div className="text-xs font-mono uppercase tracking-wider text-accent-earth font-bold">
                {isEn ? 'TERROIR & TASTING PROFILE' : 'HỒ SƠ NGUỒN GỐC & HƯƠNG VỊ'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                {item.originRegion && (
                  <div>
                    <span className="font-semibold text-ink-primary block">
                      {isEn ? 'Origin Region' : 'Vùng trồng / Nguồn gốc'}
                    </span>
                    <span className="text-ink-muted inline-flex items-center gap-1 mt-0.5">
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
                    <span className="text-ink-muted">{item.tastingNotes}</span>
                  </div>
                )}
                {item.servingSize && (
                  <div>
                    <span className="font-semibold text-ink-primary block">
                      {isEn ? 'Serving Size' : 'Định lượng phục vụ'}
                    </span>
                    <span className="text-ink-muted">{item.servingSize}</span>
                  </div>
                )}
                {item.ingredients && item.ingredients.length > 0 && (
                  <div className="sm:col-span-2">
                    <span className="font-semibold text-ink-primary block mb-1.5">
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

          {/* ProductVariant Selector (DB normalized variants) */}
          {productVariants.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t terroir-rule">
              <div className="text-xs font-mono uppercase tracking-wider text-ink-muted font-bold">
                {isEn ? 'Select Size / Variant' : 'Chọn phân loại món'}
              </div>
              <div className="flex flex-wrap gap-2">
                {productVariants.map((pv) => {
                  const vPrice =
                    pv.salePriceVnd && pv.salePriceVnd < pv.priceVnd ? pv.salePriceVnd : pv.priceVnd;
                  const active = selectedProductVariantId === pv.id;
                  return (
                    <button
                      key={pv.id}
                      type="button"
                      onClick={() => setSelectedProductVariantId(pv.id)}
                      className={`px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
                        active
                          ? 'bg-accent-botanical text-white border-accent-botanical font-semibold'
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
            <div className="space-y-2.5 pt-2 border-t terroir-rule">
              <div className="text-xs font-mono uppercase tracking-wider text-ink-muted font-bold">
                {isEn ? 'Choose Preparation' : 'Tùy chọn pha chế'}
              </div>
              <div className="flex flex-wrap gap-2">
                {legacyVariants.map((v, idx) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedLegacyVariantIdx(idx)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
                      selectedLegacyVariantIdx === idx
                        ? 'bg-accent-botanical text-white border-accent-botanical font-semibold'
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

          {/* ProductOptionGroup Selector (if configured) */}
          {optionGroups.length > 0 && (
            <div className="space-y-4 pt-2 border-t terroir-rule">
              {optionGroups.map((grp) => (
                <div key={grp.id} className="space-y-2">
                  <div className="text-xs font-mono uppercase tracking-wider text-ink-muted font-bold">
                    {isEn && grp.nameEn ? grp.nameEn : grp.nameVi}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(grp.options || []).map((opt, oIdx) => {
                      const optId = `opt-${grp.id}-${oIdx}`;
                      const isChecked = (selectedOptionsMap[grp.id] || []).includes(opt.labelVi);
                      const delta = Number(opt.priceDelta) || 0;
                      return (
                        <label
                          key={optId}
                          htmlFor={optId}
                          className={`px-3.5 py-2 rounded-xl border text-sm cursor-pointer inline-flex items-center gap-2 transition-colors ${
                            isChecked
                              ? 'bg-accent-botanical text-white border-accent-botanical font-semibold'
                              : 'bg-paper terroir-rule text-ink-primary'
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
                            <span className="font-mono">+{delta.toLocaleString('vi-VN')}₫</span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Primary Actions: Dual-Mode (Commerce vs Showcase) + Wishlist */}
          <div className="pt-4 border-t terroir-rule flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {commerceEnabled && isAvailable ? (
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center rounded-xl border terroir-rule bg-paper">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label={isEn ? 'Decrease quantity' : 'Giảm số lượng'}
                    className="w-10 h-11 flex items-center justify-center hover:text-accent-botanical"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center font-mono text-base font-bold">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                    aria-label={isEn ? 'Increase quantity' : 'Tăng số lượng'}
                    className="w-10 h-11 flex items-center justify-center hover:text-accent-botanical"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="px-6 py-3 rounded-xl bg-accent-botanical text-white text-sm font-bold inline-flex items-center gap-2 hover:opacity-95 transition-opacity shadow-sm"
                >
                  {justAdded ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                  <span>
                    {justAdded
                      ? isEn
                        ? 'Added to Cart ✓'
                        : 'Đã thêm vào giỏ ✓'
                      : isEn
                      ? '+ Add to Cart'
                      : '+ Thêm vào giỏ'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={openCart}
                  className="px-4 py-3 rounded-xl bg-moss-soft border terroir-rule text-sm font-semibold hover:border-accent-botanical"
                >
                  {isEn ? 'View Cart' : 'Mở giỏ hàng'}
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="tel:0382851688"
                  className="px-6 py-3 rounded-xl bg-accent-botanical text-white text-sm font-bold inline-flex items-center gap-2 hover:opacity-95 transition-opacity shadow-sm"
                >
                  <PhoneCall className="w-4 h-4" />
                  <span>{isEn ? 'Hotline: +84 382 851 688' : 'Hotline: 0382 851 688'}</span>
                </a>
                <a
                  href="tel:0774659000"
                  className="px-5 py-3 rounded-xl bg-moss-soft border terroir-rule text-sm font-semibold hover:border-accent-botanical"
                >
                  {isEn ? '+84 774 659 000' : '0774 659 000'}
                </a>
              </div>
            )}

            {enableCustomerPortal && (
              <button
                type="button"
                onClick={handleToggleWishlist}
                disabled={wishlistBusy}
                className={`px-4 py-3 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                  wishlisted
                    ? 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-700 dark:text-red-300'
                    : 'bg-moss-soft terroir-rule text-ink-primary hover:border-accent-botanical'
                }`}
              >
                <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
                <span>
                  {wishlisted
                    ? isEn
                      ? 'Saved in Favorites'
                      : 'Đã yêu thích'
                    : isEn
                    ? 'Add to Favorites'
                    : 'Thêm vào Yêu thích'}
                </span>
              </button>
            )}
          </div>

          {wishlistNotice && (
            <div className="p-3 rounded-xl bg-moss-soft border terroir-rule text-sm text-ink-primary flex flex-wrap items-center justify-between gap-2">
              <span>{wishlistNotice}</span>
              <Link href="/tai-khoan" className="font-semibold text-accent-botanical hover:underline">
                {isEn ? 'Go to Account →' : 'Đi tới Tài khoản →'}
              </Link>
            </div>
          )}
        </div>

        {/* Same-Category Text-Only Recommendations (Zero image tags) */}
        {relatedItems.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b terroir-rule pb-3">
              <h2 className="font-serif text-2xl font-bold text-ink-primary">
                {isEn ? `More in ${catInfo.en}` : `Gợi Ý Cùng Nhóm ${catInfo.vi}`}
              </h2>
              <Link
                href={isEn ? '/en/menu' : '/thuc-don'}
                className="text-sm font-semibold text-accent-botanical hover:underline"
              >
                {isEn ? 'All 67 items →' : 'Tất cả 67 món →'}
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {relatedItems.map((rel) => {
                const relTitle =
                  isEn && rel.nameEn ? rel.nameEn : rel.vietnameseTitle || rel.name;
                const relDesc =
                  isEn && rel.descriptionEn ? rel.descriptionEn : rel.description;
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
                            {rel.priceDisplay || `${Number(rel.price || 0).toLocaleString('vi-VN')}₫`}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-ink-muted line-clamp-2">{relDesc}</p>
                    </div>
                    <span className="text-sm font-medium text-accent-earth inline-flex items-center gap-1">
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

      <FooterSection />
    </main>
  );
}
