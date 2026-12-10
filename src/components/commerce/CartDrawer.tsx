'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X, ShoppingBag, Plus, Minus, Trash2, Truck, ArrowRight, Sparkles } from 'lucide-react';
import { useApp, type CartItem } from '@/context/AppContext';

interface CartSelectedOptionLike {
  groupId?: string;
  labelVi: string;
  labelEn?: string;
  priceDelta?: number;
}

interface CartDrawerProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export default function CartDrawer({ isOpen, onClose }: CartDrawerProps) {
  const {
    data,
    language,
    cart,
    cartCount,
    cartSubtotal,
    updateCartQty,
    removeFromCart,
    clearCart,
    isCartOpen,
    closeCart,
  } = useApp();

  const prefersReducedMotion = useReducedMotion();
  const isEn = language === 'en';
  const commerceEnabled = Boolean(
    data.commerceSettings?.commerceEnabled ?? data.settings?.commerceEnabled ?? false
  );
  const open = isOpen !== undefined ? isOpen : isCartOpen;
  const handleClose = onClose || closeCart;
  const checkoutHref = isEn ? '/en/checkout' : '/thanh-toan';

  // Escape key closes drawer
  useEffect(() => {
    if (!open || !commerceEnabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, commerceEnabled, handleClose]);

  // Body scroll lock while drawer is open
  useEffect(() => {
    if (!open || !commerceEnabled) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open, commerceEnabled]);

  if (!commerceEnabled) {
    return null;
  }

  const rawThreshold = data.commerceSettings?.defaultFreeShipThreshold;
  const deliveryEnabled = data.commerceSettings?.enableDelivery !== false;
  const resolvedThreshold =
    rawThreshold === undefined || rawThreshold === null ? 300000 : Number(rawThreshold);
  const showFreeShipBar =
    deliveryEnabled && Number.isFinite(resolvedThreshold) && resolvedThreshold > 0;
  const remainingForFreeShip = showFreeShipBar
    ? Math.max(0, resolvedThreshold - cartSubtotal)
    : 0;
  const freeShipProgress = showFreeShipBar
    ? Math.min(100, Math.round((cartSubtotal / resolvedThreshold) * 100))
    : 0;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="cart-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? 'Your Order Cart' : 'Giỏ hàng của bạn'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 0.2 }}
          className="fixed inset-0 z-[80] flex justify-end bg-black/65 backdrop-blur-[2px]"
          onClick={handleClose}
        >
          <motion.div
            key="cart-drawer-panel"
            initial={prefersReducedMotion ? { opacity: 0 } : { x: '100%' }}
            animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { x: '100%' }}
            transition={{
              duration: prefersReducedMotion ? 0.01 : 0.28,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="w-full max-w-md h-full bg-paper dark:bg-[#131613] text-ink-primary border-l terroir-rule shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 py-4 border-b terroir-rule flex items-center justify-between gap-3 bg-white/80 dark:bg-[#1C211D]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-accent-botanical text-white flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-serif text-xl font-bold leading-tight text-ink-primary">
                    {isEn ? 'Order Cart' : 'Giỏ Hàng'}
                  </h2>
                  <p className="text-sm text-ink-muted">
                    {isEn ? `${cartCount} items selected` : `${cartCount} món đã chọn`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label={isEn ? 'Close cart drawer' : 'Đóng giỏ hàng'}
                className="w-10 h-10 rounded-full bg-moss-soft border terroir-rule flex items-center justify-center text-ink-primary hover:text-accent-botanical transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Freeship Progress Bar (shown only when Delivery is enabled & threshold > 0) */}
            {showFreeShipBar && (
              <div className="px-5 py-3.5 bg-moss-soft/90 dark:bg-[#1C211D]/90 border-b terroir-rule space-y-2">
                <div className="flex items-center justify-between gap-2 text-sm font-medium">
                  <span className="inline-flex items-center gap-1.5 text-ink-primary">
                    <Truck className="w-4 h-4 text-accent-botanical shrink-0" />
                    {remainingForFreeShip === 0 ? (
                      <span className="text-accent-botanical font-semibold">
                        {isEn ? 'Free delivery unlocked!' : 'Đã đủ điều kiện Miễn phí giao hàng!'}
                      </span>
                    ) : (
                      <span>
                        {isEn
                          ? `Add ${remainingForFreeShip.toLocaleString('vi-VN')}₫ for Free Delivery`
                          : `Thêm ${remainingForFreeShip.toLocaleString('vi-VN')}₫ để Freeship`}
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-xs uppercase font-bold text-accent-earth shrink-0">
                    {freeShipProgress}%
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={freeShipProgress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={isEn ? 'Free delivery progress' : 'Tiến trình miễn phí giao hàng'}
                  className="w-full h-2 rounded-full bg-forest-200 dark:bg-forest-800 overflow-hidden"
                >
                  <div
                    className="h-full bg-accent-botanical transition-transform duration-300 origin-left"
                    style={{ transform: `scaleX(${freeShipProgress / 100})` }}
                  />
                </div>
              </div>
            )}

            {/* Cart Items (100% Text-Only — Zero image tags) */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-moss-soft border terroir-rule flex items-center justify-center text-ink-muted">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="font-serif text-lg font-bold text-ink-primary">
                      {isEn ? 'Your cart is empty' : 'Giỏ hàng đang trống'}
                    </p>
                    <p className="text-sm text-ink-muted max-w-xs">
                      {isEn
                        ? 'Explore 67 wood-roasted coffees, herbal teas, and highland dishes.'
                        : 'Khám phá thực đơn 67 món cà phê rang mộc, trà thảo mộc và món ăn bên suối.'}
                    </p>
                  </div>
                  <Link
                    href={isEn ? '/en/menu' : '/thuc-don'}
                    onClick={handleClose}
                    className="px-5 py-2.5 rounded-xl bg-accent-botanical text-white text-sm font-semibold hover:opacity-95 transition-opacity"
                  >
                    {isEn ? 'Browse Menu' : 'Xem Thực Đơn'}
                  </Link>
                </div>
              ) : (
                <ul className="divide-y terroir-rule">
                  {cart.map((item) => {
                    const selectedOptions = (
                      item as CartItem & { selectedOptions?: CartSelectedOptionLike[] }
                    ).selectedOptions;
                    const hasStructuredOptions =
                      Array.isArray(selectedOptions) && selectedOptions.length > 0;

                    return (
                      <li key={item.key} className="py-4 flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <Link
                            href={
                              isEn
                                ? `/en/menu/${encodeURIComponent(item.menuItemId)}`
                                : `/thuc-don/${encodeURIComponent(item.menuItemId)}`
                            }
                            onClick={handleClose}
                            className="font-serif font-bold text-base text-ink-primary hover:text-accent-botanical transition-colors block"
                          >
                            {isEn && item.nameEn ? item.nameEn : item.nameVi}
                          </Link>

                          {item.variantName && (
                            <p className="text-sm text-ink-muted font-medium">
                              {item.variantName}
                            </p>
                          )}

                          {hasStructuredOptions && (
                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                              {selectedOptions!.map((opt, idx) => {
                                const label =
                                  isEn && opt.labelEn ? opt.labelEn : opt.labelVi;
                                const delta = Number(opt.priceDelta || 0);
                                return (
                                  <span
                                    key={`${opt.groupId || 'opt'}-${idx}-${label}`}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-moss-soft dark:bg-[#1C211D] border terroir-rule text-sm text-ink-primary"
                                  >
                                    <span>{label}</span>
                                    {delta > 0 && (
                                      <span className="font-mono text-xs uppercase font-semibold text-accent-earth">
                                        +{delta.toLocaleString('vi-VN')}₫
                                      </span>
                                    )}
                                  </span>
                                );
                              })}
                            </div>
                          )}

                          <p className="text-sm font-mono font-semibold text-accent-botanical">
                            {item.unitPrice.toLocaleString('vi-VN')}₫
                          </p>
                        </div>

                        <div className="flex flex-col items-end gap-2 shrink-0">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.key, item.quantity - 1)}
                              aria-label={isEn ? 'Decrease quantity' : 'Giảm số lượng'}
                              className="w-8 h-8 rounded-lg bg-white dark:bg-[#1C211D] border terroir-rule text-ink-primary flex items-center justify-center hover:border-accent-botanical transition-colors"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-7 text-center font-mono text-sm font-bold text-ink-primary">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.key, item.quantity + 1)}
                              aria-label={isEn ? 'Increase quantity' : 'Tăng số lượng'}
                              className="w-8 h-8 rounded-lg bg-white dark:bg-[#1C211D] border terroir-rule text-ink-primary flex items-center justify-center hover:border-accent-botanical transition-colors"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.key)}
                              aria-label={isEn ? 'Remove item' : 'Xóa món'}
                              className="w-8 h-8 rounded-lg text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/50 flex items-center justify-center ml-0.5 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <span className="text-sm font-mono font-bold text-ink-primary">
                            {(item.unitPrice * item.quantity).toLocaleString('vi-VN')}₫
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Footer Summary */}
            {cart.length > 0 && (
              <div className="p-5 border-t terroir-rule bg-white/90 dark:bg-[#1C211D] space-y-3.5">
                <div className="flex items-center justify-between text-base font-bold text-ink-primary">
                  <span>{isEn ? 'Subtotal' : 'Tạm tính'}</span>
                  <span className="font-mono text-xl text-accent-earth">
                    {cartSubtotal.toLocaleString('vi-VN')}₫
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={clearCart}
                    className="px-3.5 py-3 rounded-xl bg-moss-soft dark:bg-[#131613] border terroir-rule text-sm font-semibold text-ink-primary hover:text-red-700 dark:hover:text-red-300 transition-colors"
                  >
                    {isEn ? 'Clear' : 'Xóa hết'}
                  </button>
                  <Link
                    href={checkoutHref}
                    onClick={handleClose}
                    className="flex-1 py-3 px-4 rounded-xl bg-accent-botanical text-white text-sm font-bold inline-flex items-center justify-center gap-2 hover:opacity-95 transition-opacity shadow-md"
                  >
                    <span>{isEn ? 'Proceed to Checkout' : 'Tiến hành thanh toán'}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </Link>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
