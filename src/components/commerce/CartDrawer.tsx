'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { X, ShoppingBag, Plus, Minus, Trash2, Truck, ArrowRight, Sparkles } from 'lucide-react';
import { useApp } from '@/context/AppContext';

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

  const isEn = language === 'en';
  const commerceEnabled = Boolean(
    data.commerceSettings?.commerceEnabled ?? data.settings?.commerceEnabled ?? false
  );
  const open = isOpen !== undefined ? isOpen : isCartOpen;
  const handleClose = onClose || closeCart;

  useEffect(() => {
    if (!open || !commerceEnabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, commerceEnabled, handleClose]);

  if (!commerceEnabled || !open) {
    return null;
  }

  const threshold = Math.max(1000, data.commerceSettings?.defaultFreeShipThreshold ?? 300000);
  const remainingForFreeShip = Math.max(0, threshold - cartSubtotal);
  const freeShipProgress = Math.min(100, Math.round((cartSubtotal / threshold) * 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Your Order Cart' : 'Giỏ hàng của bạn'}
      className="fixed inset-0 z-[80] flex justify-end bg-black/65"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-md h-full bg-paper dark:bg-forest-950 text-ink-primary border-l terroir-rule shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b terroir-rule flex items-center justify-between gap-3 bg-white/70 dark:bg-forest-900/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-accent-botanical text-white flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif text-xl font-bold leading-tight">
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

        {/* Freeship Progress Bar */}
        <div className="px-5 py-3.5 bg-moss-soft/80 border-b terroir-rule space-y-2">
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
            <span className="font-mono text-xs uppercase font-bold text-accent-earth">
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
              className="h-full bg-accent-botanical transition-all duration-300"
              style={{ width: `${freeShipProgress}%` }}
            />
          </div>
        </div>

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
              {cart.map((item) => (
                <li key={item.key} className="py-4 flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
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
                      <p className="text-sm text-ink-muted">{item.variantName}</p>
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
                        className="w-8 h-8 rounded-lg bg-white dark:bg-forest-900 border terroir-rule flex items-center justify-center hover:border-accent-botanical"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center font-mono text-sm font-bold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.key, item.quantity + 1)}
                        aria-label={isEn ? 'Increase quantity' : 'Tăng số lượng'}
                        className="w-8 h-8 rounded-lg bg-white dark:bg-forest-900 border terroir-rule flex items-center justify-center hover:border-accent-botanical"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.key)}
                        aria-label={isEn ? 'Remove item' : 'Xóa món'}
                        className="w-8 h-8 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center justify-center ml-0.5"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <span className="text-sm font-mono font-bold text-ink-primary">
                      {(item.unitPrice * item.quantity).toLocaleString('vi-VN')}₫
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer Summary */}
        {cart.length > 0 && (
          <div className="p-5 border-t terroir-rule bg-white/80 dark:bg-forest-900/80 space-y-3.5">
            <div className="flex items-center justify-between text-base font-bold">
              <span>{isEn ? 'Subtotal' : 'Tạm tính'}</span>
              <span className="font-mono text-xl text-accent-earth">
                {cartSubtotal.toLocaleString('vi-VN')}₫
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={clearCart}
                className="px-3.5 py-3 rounded-xl bg-moss-soft border terroir-rule text-sm font-semibold text-ink-muted hover:text-red-600 transition-colors"
              >
                {isEn ? 'Clear' : 'Xóa hết'}
              </button>
              <Link
                href="/thanh-toan"
                onClick={handleClose}
                className="flex-1 py-3 px-4 rounded-xl bg-accent-botanical text-white text-sm font-bold inline-flex items-center justify-center gap-2 hover:opacity-95 transition-opacity shadow-md"
              >
                <span>{isEn ? 'Proceed to Checkout →' : 'Tiến hành thanh toán →'}</span>
                <ArrowRight className="w-4 h-4 hidden" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
