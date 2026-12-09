'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  PhoneCall,
  ArrowLeft,
  UtensilsCrossed,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  Ticket,
  Search,
  CheckCircle2,
  Truck,
  Store,
  Flame,
  QrCode,
  Banknote,
  Loader2,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { generateVietQrUrl } from '@/lib/vietqr';
import FooterSection from '@/components/home/FooterSection';

interface ShippingZoneItem {
  id: string;
  nameVi: string;
  nameEn?: string | null;
  fee: number;
  freeShipThreshold?: number | null;
}

export default function CheckoutOrShowcasePage() {
  const { data, language, cart, cartSubtotal, updateCartQty, removeFromCart, clearCart } = useApp();
  const isEn = language === 'en';
  const cs = data.commerceSettings;
  const commerceEnabled = Boolean(cs?.commerceEnabled ?? data.settings?.commerceEnabled ?? false);

  const [activeTab, setActiveTab] = useState<'checkout' | 'lookup'>('checkout');
  const [zones, setZones] = useState<ShippingZoneItem[]>([]);
  const [fulfillmentType, setFulfillmentType] = useState<'DELIVERY' | 'PICKUP' | 'DINE_IN_BBQ'>('PICKUP');
  const [shippingZoneId, setShippingZoneId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'VIETQR' | 'COD'>('VIETQR');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [customerNote, setCustomerNote] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [voucherCode, setVoucherCode] = useState('');
  const [voucherLoading, setVoucherLoading] = useState(false);
  const [voucherError, setVoucherError] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<{
    code: string;
    nameVi: string;
    discountAmount: number;
    isFreeShip: boolean;
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [orderResult, setOrderResult] = useState<{ order: any; vietQrUrl: string | null } | null>(null);

  const [lookupCode, setLookupCode] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [lookupOrder, setLookupOrder] = useState<any | null>(null);

  useEffect(() => {
    if (!commerceEnabled) return;
    if (cs?.enableDelivery !== false) {
      setFulfillmentType('DELIVERY');
    } else if (cs?.enablePickup !== false) {
      setFulfillmentType('PICKUP');
    } else if (cs?.enableDineInBbq !== false) {
      setFulfillmentType('DINE_IN_BBQ');
    }

    if (cs?.enableVietQr === false && cs?.enableCod !== false) {
      setPaymentMethod('COD');
    } else {
      setPaymentMethod('VIETQR');
    }
  }, [commerceEnabled, cs?.enableDelivery, cs?.enablePickup, cs?.enableDineInBbq, cs?.enableVietQr, cs?.enableCod]);

  useEffect(() => {
    if (!commerceEnabled) return;
    let active = true;
    fetch('/api/commerce/shipping-zones', { cache: 'no-store' })
      .then((res) => res.json().catch(() => null))
      .then((json) => {
        if (!active || !json?.success || !Array.isArray(json.data)) return;
        setZones(json.data);
        if (json.data.length > 0) {
          setShippingZoneId((prev) => prev || json.data[0].id);
        }
      })
      .catch(() => {
        // Safe ignore if DB offline
      });
    return () => {
      active = false;
    };
  }, [commerceEnabled]);

  const selectedZone = zones.find((z) => z.id === shippingZoneId);
  const freeShipAt = selectedZone?.freeShipThreshold ?? cs?.defaultFreeShipThreshold ?? 300000;
  let shippingFee = 0;
  if (fulfillmentType === 'DELIVERY' && selectedZone && !appliedVoucher?.isFreeShip) {
    shippingFee = cartSubtotal >= freeShipAt ? 0 : selectedZone.fee;
  }

  const discountAmount = appliedVoucher?.discountAmount || 0;
  const vatPct = cs?.vatPercent || 0;
  const taxable = Math.max(0, cartSubtotal - discountAmount);
  const taxAmount = Math.round((taxable * vatPct) / 100);
  const totalAmount = taxable + shippingFee + taxAmount;

  const handleApplyVoucher = async () => {
    if (!voucherCode.trim()) return;
    setVoucherLoading(true);
    setVoucherError('');
    try {
      const res = await fetch('/api/commerce/vouchers/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: voucherCode.trim(), subtotal: cartSubtotal }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success && json.data) {
        setAppliedVoucher({
          code: json.data.code,
          nameVi: json.data.nameVi || json.data.code,
          discountAmount: json.data.discountAmount || 0,
          isFreeShip: Boolean(json.data.isFreeShip),
        });
      } else {
        setAppliedVoucher(null);
        setVoucherError(json?.error || (isEn ? 'Invalid voucher code' : 'Mã giảm giá không hợp lệ'));
      }
    } catch {
      setVoucherError(isEn ? 'Cannot validate voucher right now' : 'Không thể kiểm tra mã giảm giá lúc này');
    } finally {
      setVoucherLoading(false);
    }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setSubmitting(true);
    setSubmitError('');

    try {
      const res = await fetch('/api/commerce/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fulfillmentType,
          shippingZoneId: fulfillmentType === 'DELIVERY' ? shippingZoneId || undefined : undefined,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim() || undefined,
          shippingAddress: fulfillmentType === 'DELIVERY' ? shippingAddress.trim() : undefined,
          customerNote: customerNote.trim() || undefined,
          paymentMethod,
          voucherCode: appliedVoucher?.code,
          honeypot,
          items: cart.map((c) => ({
            menuItemId: c.menuItemId,
            quantity: c.quantity,
            selectedOptions: c.variantName || undefined,
          })),
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success && json.data?.order) {
        clearCart();
        setAppliedVoucher(null);
        setOrderResult({
          order: json.data.order,
          vietQrUrl:
            json.data.vietQrUrl ||
            (paymentMethod === 'VIETQR'
              ? generateVietQrUrl({
                  bankId: cs?.bankId || 'MB',
                  accountNo: cs?.bankAccountNo || '0382851688',
                  accountName: cs?.bankAccountName || 'CAM CU HOUSE',
                  amount: json.data.order.totalAmount || totalAmount,
                  memo: json.data.order.orderCode,
                  template: cs?.vietQrTemplate || 'compact2',
                })
              : null),
        });
      } else {
        setSubmitError(json?.error || (isEn ? 'Unable to place order' : 'Không thể tạo đơn hàng'));
      }
    } catch {
      setSubmitError(isEn ? 'Connection error while creating order' : 'Lỗi kết nối khi gửi đơn hàng');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookupOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = lookupCode.trim().toUpperCase();
    if (!clean) return;
    setLookupLoading(true);
    setLookupError('');
    setLookupOrder(null);
    try {
      const res = await fetch(`/api/commerce/orders/${encodeURIComponent(clean)}`, { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success && json.data) {
        setLookupOrder(json.data);
      } else {
        setLookupError(json?.error || (isEn ? 'Order not found' : 'Không tìm thấy đơn hàng'));
      }
    } catch {
      setLookupError(isEn ? 'Connection error while looking up order' : 'Lỗi kết nối khi tra cứu đơn hàng');
    } finally {
      setLookupLoading(false);
    }
  };

  if (!commerceEnabled) {
    return (
      <main className="min-h-screen pt-[72px] bg-paper text-ink-primary">
        <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-6">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-moss-soft border border-forest-200 flex items-center justify-center">
            <ShieldCheck className="w-7 h-7 text-accent-botanical" />
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold">
            {isEn ? 'Streamside Showcase Mode' : 'Cẩm Cù House — Chế Độ Giới Thiệu'}
          </h1>
          <p className="text-[15px] text-ink-muted leading-relaxed">
            {isEn
              ? 'Online ordering is currently paused. Please view our 67-item botanical menu or call our hotline directly for fresh preparation and streamside BBQ bookings.'
              : 'Hiện website đang vận hành ở chế độ Giới thiệu (Giai đoạn 1). Quý khách vui lòng xem Thực đơn 67 món hoặc gọi trực tiếp Hotline để được quán phục vụ chu đáo nhất.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href={isEn ? '/en/menu' : '/thuc-don'}
              className="px-5 py-3 rounded-xl bg-accent-botanical text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              <UtensilsCrossed className="w-4 h-4" />
              <span>{isEn ? 'Explore 67 Menu Items' : 'Xem Thực Đơn 67 Món'}</span>
            </Link>
            <a
              href="tel:0382851688"
              className="px-5 py-3 rounded-xl bg-moss-soft border border-forest-200 text-ink-primary text-sm font-semibold inline-flex items-center gap-2"
            >
              <PhoneCall className="w-4 h-4 text-accent-earth" />
              <span>Hotline: 0382 851 688</span>
            </a>
          </div>
          <div className="pt-4">
            <Link
              href={isEn ? '/en' : '/'}
              className="inline-flex items-center gap-1.5 text-sm font-mono text-accent-botanical hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{isEn ? 'Back to Home' : 'Quay về Trang chủ'}</span>
            </Link>
          </div>
        </div>
        <FooterSection />
      </main>
    );
  }

  return (
    <main className="min-h-screen pt-[72px] bg-paper text-ink-primary">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b terroir-rule pb-6">
          <div>
            <div className="text-xs font-mono uppercase tracking-widest text-accent-earth font-bold mb-1">
              {isEn ? 'CẨM CÙ HOUSE • ORDER & VIETQR' : 'CẨM CÙ HOUSE • ĐẶT MÓN & VIETQR'}
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold">
              {isEn ? 'Order & Checkout' : 'Giỏ Hàng & Thanh Toán'}
            </h1>
          </div>

          <div className="inline-flex rounded-xl bg-moss-soft p-1 border terroir-rule">
            <button
              type="button"
              onClick={() => setActiveTab('checkout')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                activeTab === 'checkout' ? 'bg-accent-botanical text-white' : 'text-ink-muted hover:text-ink-primary'
              }`}
            >
              {isEn ? 'Checkout' : 'Giỏ hàng & Thanh toán'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('lookup')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                activeTab === 'lookup' ? 'bg-accent-botanical text-white' : 'text-ink-muted hover:text-ink-primary'
              }`}
            >
              {isEn ? 'Track Order' : 'Tra cứu đơn hàng'}
            </button>
          </div>
        </div>

        {activeTab === 'lookup' ? (
          <div className="max-w-2xl mx-auto space-y-6">
            <form onSubmit={handleLookupOrder} className="bg-white dark:bg-forest-900 p-6 rounded-2xl border terroir-rule space-y-4">
              <h2 className="font-serif text-xl font-bold">
                {isEn ? 'Track Your Order Status' : 'Tra Cứu Trạng Thái Đơn Hàng'}
              </h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={lookupCode}
                  onChange={(e) => setLookupCode(e.target.value)}
                  placeholder={isEn ? 'Enter order code (e.g. CCH-...)' : 'Nhập mã đơn (vd: CCH-...)'}
                  className="flex-1 px-4 py-2.5 rounded-xl border terroir-rule bg-paper text-sm font-mono uppercase"
                  required
                />
                <button
                  type="submit"
                  disabled={lookupLoading}
                  className="px-5 py-2.5 rounded-xl bg-accent-botanical text-white text-sm font-semibold inline-flex items-center gap-2"
                >
                  {lookupLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  <span>{isEn ? 'Search' : 'Tra cứu'}</span>
                </button>
              </div>
              {lookupError && <p className="text-sm text-red-600 font-medium">{lookupError}</p>}
            </form>

            {lookupOrder && (
              <div className="bg-white dark:bg-forest-900 p-6 rounded-2xl border terroir-rule space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b terroir-rule pb-3">
                  <div>
                    <div className="text-xs font-mono uppercase text-ink-muted">
                      {isEn ? 'Order Code' : 'Mã đơn hàng'}
                    </div>
                    <div className="font-mono text-lg font-bold text-accent-botanical">{lookupOrder.orderCode}</div>
                  </div>
                  <div className="flex gap-2">
                    <span className="px-3 py-1 rounded-full bg-moss-soft border terroir-rule text-xs font-mono uppercase font-bold">
                      {lookupOrder.orderStatus}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-moss-soft border terroir-rule text-xs font-mono uppercase font-bold">
                      {lookupOrder.paymentStatus}
                    </span>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  {(lookupOrder.items || []).map((it: any) => (
                    <div key={it.id} className="flex justify-between">
                      <span>
                        {it.quantity} × {isEn && it.itemNameEn ? it.itemNameEn : it.itemNameVi}
                        {it.selectedOptions ? ` (${it.selectedOptions})` : ''}
                      </span>
                      <span className="font-mono font-semibold">{Number(it.lineTotal).toLocaleString('vi-VN')}₫</span>
                    </div>
                  ))}
                </div>
                <div className="pt-3 border-t terroir-rule flex justify-between font-bold text-base">
                  <span>{isEn ? 'Total' : 'Tổng cộng'}</span>
                  <span className="font-mono text-accent-botanical">{Number(lookupOrder.totalAmount).toLocaleString('vi-VN')}₫</span>
                </div>
              </div>
            )}
          </div>
        ) : orderResult ? (
          <div className="max-w-2xl mx-auto bg-white dark:bg-forest-900 p-6 sm:p-8 rounded-2xl border terroir-rule space-y-6 text-center">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-accent-botanical flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <div className="text-xs font-mono uppercase tracking-wider text-accent-earth font-bold">
                {isEn ? 'ORDER RECEIVED' : 'ĐẶT ĐƠN THÀNH CÔNG'}
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold">
                {orderResult.order.orderCode}
              </h2>
              <p className="text-sm text-ink-muted">
                {isEn
                  ? 'Thank you for ordering from Cẩm Cù House. Please review your payment details below.'
                  : 'Cảm ơn quý khách đã đặt món tại Cẩm Cù House. Thông tin đơn hàng & thanh toán ở bên dưới.'}
              </p>
            </div>

            {orderResult.vietQrUrl && (
              <div className="p-5 rounded-2xl bg-moss-soft border terroir-rule space-y-3 inline-block mx-auto">
                <div className="text-xs font-mono uppercase font-bold text-accent-botanical">
                  {isEn ? 'SCAN VIETQR TO PAY' : 'QUÉT MÃ VIETQR ĐỂ THANH TOÁN'}
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={orderResult.vietQrUrl}
                  alt={`VietQR ${orderResult.order.orderCode}`}
                  className="w-56 h-auto mx-auto rounded-xl border bg-white p-2"
                />
                <div className="text-sm font-mono space-y-1">
                  <div>
                    {cs?.bankId || 'MB'} • <strong>{cs?.bankAccountNo || '0382851688'}</strong>
                  </div>
                  <div>{cs?.bankAccountName || 'CAM CU HOUSE'}</div>
                  <div className="text-accent-earth font-bold">
                    {Number(orderResult.order.totalAmount).toLocaleString('vi-VN')}₫ • {orderResult.order.orderCode}
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setLookupCode(orderResult.order.orderCode);
                  setLookupOrder(orderResult.order);
                  setOrderResult(null);
                  setActiveTab('lookup');
                }}
                className="px-5 py-2.5 rounded-xl bg-accent-botanical text-white text-sm font-semibold"
              >
                {isEn ? 'View Order Details' : 'Theo dõi đơn hàng'}
              </button>
              <Link
                href={isEn ? '/en/menu' : '/thuc-don'}
                onClick={() => setOrderResult(null)}
                className="px-5 py-2.5 rounded-xl bg-moss-soft border terroir-rule text-sm font-semibold"
              >
                {isEn ? 'Back to Menu' : 'Quay lại Thực đơn'}
              </Link>
            </div>
          </div>
        ) : cart.length === 0 ? (
          <div className="max-w-xl mx-auto bg-white dark:bg-forest-900 p-8 sm:p-10 rounded-2xl border terroir-rule text-center space-y-4">
            <ShoppingBag className="w-10 h-10 mx-auto text-ink-muted" />
            <h2 className="font-serif text-2xl font-bold">
              {isEn ? 'Your Cart is Empty' : 'Giỏ Hàng Đang Trống'}
            </h2>
            <p className="text-sm text-ink-muted">
              {isEn
                ? 'Choose your favorite wood-roasted coffee, herbal teas, or food from our 67-item menu.'
                : 'Hãy chọn các món cà phê rang mộc, trà thảo mộc hoặc món ăn yêu thích từ thực đơn 67 món.'}
            </p>
            <Link
              href={isEn ? '/en/menu' : '/thuc-don'}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-accent-botanical text-white text-sm font-semibold"
            >
              <UtensilsCrossed className="w-4 h-4" />
              <span>{isEn ? 'Browse Menu' : 'Xem Thực Đơn 67 Món'}</span>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleCreateOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Items & Guest Info */}
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-white dark:bg-forest-900 p-6 rounded-2xl border terroir-rule space-y-4">
                <h2 className="font-serif text-xl font-bold">
                  {isEn ? '1. Selected Items' : '1. Danh Sách Món Đã Chọn'}
                </h2>
                <div className="divide-y terroir-rule">
                  {cart.map((item) => (
                    <div key={item.key} className="py-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="font-serif font-bold text-base truncate">
                          {isEn && item.nameEn ? item.nameEn : item.nameVi}
                        </div>
                        {item.variantName && (
                          <div className="text-sm text-ink-muted">{item.variantName}</div>
                        )}
                        <div className="text-sm font-mono text-accent-botanical font-semibold">
                          {item.unitPrice.toLocaleString('vi-VN')}₫
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, item.quantity - 1)}
                          aria-label={isEn ? 'Decrease quantity' : 'Giảm số lượng'}
                          className="w-8 h-8 rounded-lg border terroir-rule flex items-center justify-center hover:bg-moss-soft"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center font-mono text-sm font-bold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, item.quantity + 1)}
                          aria-label={isEn ? 'Increase quantity' : 'Tăng số lượng'}
                          className="w-8 h-8 rounded-lg border terroir-rule flex items-center justify-center hover:bg-moss-soft"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.key)}
                          aria-label={isEn ? 'Remove item' : 'Xóa món'}
                          className="w-8 h-8 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center justify-center ml-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-forest-900 p-6 rounded-2xl border terroir-rule space-y-5">
                <h2 className="font-serif text-xl font-bold">
                  {isEn ? '2. Fulfillment & Guest Details' : '2. Hình Thức Nhận Món & Thông Tin Khách'}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {cs?.enableDelivery !== false && (
                    <button
                      type="button"
                      onClick={() => setFulfillmentType('DELIVERY')}
                      className={`p-3 rounded-xl border text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                        fulfillmentType === 'DELIVERY'
                          ? 'bg-accent-botanical text-white border-accent-botanical'
                          : 'bg-paper terroir-rule text-ink-primary'
                      }`}
                    >
                      <Truck className="w-4 h-4" />
                      <span>{isEn ? 'Delivery' : 'Giao tận nơi'}</span>
                    </button>
                  )}
                  {cs?.enablePickup !== false && (
                    <button
                      type="button"
                      onClick={() => setFulfillmentType('PICKUP')}
                      className={`p-3 rounded-xl border text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                        fulfillmentType === 'PICKUP'
                          ? 'bg-accent-botanical text-white border-accent-botanical'
                          : 'bg-paper terroir-rule text-ink-primary'
                      }`}
                    >
                      <Store className="w-4 h-4" />
                      <span>{isEn ? 'Pickup at Bar' : 'Nhận tại quán'}</span>
                    </button>
                  )}
                  {cs?.enableDineInBbq !== false && (
                    <button
                      type="button"
                      onClick={() => setFulfillmentType('DINE_IN_BBQ')}
                      className={`p-3 rounded-xl border text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                        fulfillmentType === 'DINE_IN_BBQ'
                          ? 'bg-accent-botanical text-white border-accent-botanical'
                          : 'bg-paper terroir-rule text-ink-primary'
                      }`}
                    >
                      <Flame className="w-4 h-4" />
                      <span>{isEn ? 'Streamside Table' : 'Dùng tại suối'}</span>
                    </button>
                  )}
                </div>

                {fulfillmentType === 'DELIVERY' && zones.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      {isEn ? 'Delivery Zone' : 'Khu vực giao hàng'}
                    </label>
                    <select
                      value={shippingZoneId}
                      onChange={(e) => setShippingZoneId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                    >
                      {zones.map((z) => (
                        <option key={z.id} value={z.id}>
                          {isEn && z.nameEn ? z.nameEn : z.nameVi} — {z.fee.toLocaleString('vi-VN')}₫
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      {isEn ? 'Full Name *' : 'Họ và tên *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      {isEn ? 'Phone Number *' : 'Số điện thoại *'}
                    </label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      {isEn ? 'Email (optional)' : 'Email (không bắt buộc)'}
                    </label>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                    />
                  </div>
                  {fulfillmentType === 'DELIVERY' && (
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        {isEn ? 'Delivery Address *' : 'Địa chỉ nhận món *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={shippingAddress}
                        onChange={(e) => setShippingAddress(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    {isEn ? 'Preparation Note' : 'Ghi chú pha chế / giao nhận'}
                  </label>
                  <textarea
                    rows={2}
                    value={customerNote}
                    onChange={(e) => setCustomerNote(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                  />
                </div>

                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  className="hidden"
                  aria-hidden="true"
                />
              </div>
            </div>

            {/* Right Column: Voucher, Payment & Summary */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white dark:bg-forest-900 p-6 rounded-2xl border terroir-rule space-y-5">
                <h2 className="font-serif text-xl font-bold">
                  {isEn ? '3. Voucher & Payment' : '3. Mã Giảm Giá & Thanh Toán'}
                </h2>

                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={voucherCode}
                      onChange={(e) => setVoucherCode(e.target.value)}
                      placeholder={isEn ? 'Voucher code...' : 'Nhập mã ưu đãi...'}
                      className="flex-1 px-3.5 py-2 rounded-xl border terroir-rule bg-paper text-sm font-mono uppercase"
                    />
                    <button
                      type="button"
                      onClick={handleApplyVoucher}
                      disabled={voucherLoading}
                      className="px-4 py-2 rounded-xl bg-moss-soft border terroir-rule text-sm font-semibold inline-flex items-center gap-1.5"
                    >
                      <Ticket className="w-4 h-4 text-accent-botanical" />
                      <span>{isEn ? 'Apply' : 'Áp dụng'}</span>
                    </button>
                  </div>
                  {voucherError && <p className="text-sm text-red-600">{voucherError}</p>}
                  {appliedVoucher && (
                    <p className="text-sm text-accent-botanical font-medium">
                      ✓ {appliedVoucher.code}: -{appliedVoucher.discountAmount.toLocaleString('vi-VN')}₫
                    </p>
                  )}
                </div>

                <div className="space-y-2.5">
                  {cs?.enableVietQr !== false && (
                    <label className="flex items-center justify-between p-3.5 rounded-xl border terroir-rule bg-paper cursor-pointer">
                      <span className="flex items-center gap-2.5 text-sm font-semibold">
                        <QrCode className="w-4 h-4 text-accent-botanical" />
                        <span>{isEn ? 'VietQR Bank Transfer' : 'Chuyển khoản VietQR'}</span>
                      </span>
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === 'VIETQR'}
                        onChange={() => setPaymentMethod('VIETQR')}
                        className="accent-accent-botanical"
                      />
                    </label>
                  )}
                  {cs?.enableCod !== false && (
                    <label className="flex items-center justify-between p-3.5 rounded-xl border terroir-rule bg-paper cursor-pointer">
                      <span className="flex items-center gap-2.5 text-sm font-semibold">
                        <Banknote className="w-4 h-4 text-accent-earth" />
                        <span>{isEn ? 'Cash on Delivery / Counter' : 'Tiền mặt khi nhận món'}</span>
                      </span>
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === 'COD'}
                        onChange={() => setPaymentMethod('COD')}
                        className="accent-accent-botanical"
                      />
                    </label>
                  )}
                </div>

                <div className="pt-4 border-t terroir-rule space-y-2 text-sm">
                  <div className="flex justify-between text-ink-muted">
                    <span>{isEn ? 'Subtotal' : 'Tạm tính'}</span>
                    <span className="font-mono">{cartSubtotal.toLocaleString('vi-VN')}₫</span>
                  </div>
                  {fulfillmentType === 'DELIVERY' && (
                    <div className="flex justify-between text-ink-muted">
                      <span>{isEn ? 'Shipping Fee' : 'Phí giao hàng'}</span>
                      <span className="font-mono">{shippingFee.toLocaleString('vi-VN')}₫</span>
                    </div>
                  )}
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-accent-botanical">
                      <span>{isEn ? 'Discount' : 'Giảm giá'}</span>
                      <span className="font-mono">-{discountAmount.toLocaleString('vi-VN')}₫</span>
                    </div>
                  )}
                  {taxAmount > 0 && (
                    <div className="flex justify-between text-ink-muted">
                      <span>VAT ({vatPct}%)</span>
                      <span className="font-mono">{taxAmount.toLocaleString('vi-VN')}₫</span>
                    </div>
                  )}
                  <div className="pt-2 border-t terroir-rule flex justify-between text-base font-bold">
                    <span>{isEn ? 'Total' : 'Tổng thanh toán'}</span>
                    <span className="font-mono text-accent-earth text-lg">
                      {totalAmount.toLocaleString('vi-VN')}₫
                    </span>
                  </div>
                </div>

                {submitError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                    {submitError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-xl bg-accent-botanical text-white text-sm font-bold hover:opacity-95 transition-opacity inline-flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isEn ? 'Confirm & Place Order' : 'Xác Nhận Đặt Món'}</span>
                </button>

                <div className="flex items-center justify-center gap-2 text-sm text-ink-muted">
                  <ShieldCheck className="w-4 h-4 text-accent-botanical shrink-0" />
                  <span>
                    {isEn
                      ? 'Form protected against spam · Zero third-party ads'
                      : 'Biểu mẫu được bảo vệ chống spam · Không quảng cáo bên thứ ba'}
                  </span>
                </div>
              </div>
            </div>
          </form>
        )}
      </div>
      <FooterSection />
    </main>
  );
}
