'use client';

import React, { useState, useEffect, useRef } from 'react';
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
  MapPin,
  Lock,
  UserCheck,
  X,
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

interface SavedAddressItem {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  wardDistrict: string;
  provinceCity: string;
  note?: string | null;
  isDefault: boolean;
}

interface SuggestedVoucherItem {
  code: string;
  nameVi: string;
  nameEn?: string | null;
  discountType: string;
  discountValue: number;
  minOrderAmount: number;
}

interface StatusBadgeInfo {
  label: string;
  className: string;
}

function getOrderStatusBadge(rawStatus: string | undefined, isEn: boolean): StatusBadgeInfo {
  const key = String(rawStatus || 'PENDING').toUpperCase();
  const map: Record<string, { vi: string; en: string; className: string }> = {
    PENDING: {
      vi: 'Chờ xác nhận',
      en: 'Pending',
      className:
        'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-800',
    },
    CONFIRMED: {
      vi: 'Đã xác nhận',
      en: 'Confirmed',
      className:
        'bg-sky-100 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 border-sky-300 dark:border-sky-800',
    },
    PREPARING: {
      vi: 'Đang pha chế',
      en: 'Preparing',
      className:
        'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-200 border-indigo-300 dark:border-indigo-800',
    },
    READY: {
      vi: 'Sẵn sàng giao',
      en: 'Ready',
      className:
        'bg-teal-100 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200 border-teal-300 dark:border-teal-800',
    },
    SHIPPING: {
      vi: 'Đang giao hàng',
      en: 'Delivering',
      className:
        'bg-blue-100 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200 border-blue-300 dark:border-blue-800',
    },
    COMPLETED: {
      vi: 'Hoàn thành',
      en: 'Completed',
      className:
        'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-800',
    },
    CANCELLED: {
      vi: 'Đã hủy',
      en: 'Cancelled',
      className:
        'bg-red-100 dark:bg-red-950/60 text-red-900 dark:text-red-200 border-red-300 dark:border-red-800',
    },
  };
  const entry = map[key];
  if (entry) {
    return { label: isEn ? entry.en : entry.vi, className: entry.className };
  }
  return {
    label: key,
    className: 'bg-moss-soft text-ink-primary terroir-rule',
  };
}

function getPaymentStatusBadge(rawStatus: string | undefined, isEn: boolean): StatusBadgeInfo {
  const key = String(rawStatus || 'UNPAID').toUpperCase();
  const map: Record<string, { vi: string; en: string; className: string }> = {
    UNPAID: {
      vi: 'Chưa thanh toán',
      en: 'Unpaid',
      className:
        'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-800',
    },
    PENDING: {
      vi: 'Chờ đối soát',
      en: 'Pending',
      className:
        'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-800',
    },
    PAID: {
      vi: 'Đã thanh toán',
      en: 'Paid',
      className:
        'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-800',
    },
    REFUNDED: {
      vi: 'Đã hoàn tiền',
      en: 'Refunded',
      className:
        'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700',
    },
    FAILED: {
      vi: 'Thanh toán lỗi',
      en: 'Failed',
      className:
        'bg-red-100 dark:bg-red-950/60 text-red-900 dark:text-red-200 border-red-300 dark:border-red-800',
    },
  };
  const entry = map[key];
  if (entry) {
    return { label: isEn ? entry.en : entry.vi, className: entry.className };
  }
  return {
    label: key,
    className: 'bg-moss-soft text-ink-primary terroir-rule',
  };
}

function getShipmentStatusBadge(rawStatus: string | undefined, isEn: boolean): StatusBadgeInfo {
  const key = String(rawStatus || 'PENDING').toUpperCase();
  const map: Record<string, { vi: string; en: string; className: string }> = {
    PENDING: {
      vi: 'Chờ lấy hàng',
      en: 'Pending Pickup',
      className:
        'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-800',
    },
    PICKED_UP: {
      vi: 'Đã lấy hàng',
      en: 'Picked Up',
      className:
        'bg-sky-100 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 border-sky-300 dark:border-sky-800',
    },
    IN_TRANSIT: {
      vi: 'Đang vận chuyển',
      en: 'In Transit',
      className:
        'bg-blue-100 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200 border-blue-300 dark:border-blue-800',
    },
    SHIPPING: {
      vi: 'Đang giao hàng',
      en: 'Shipping',
      className:
        'bg-blue-100 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200 border-blue-300 dark:border-blue-800',
    },
    OUT_FOR_DELIVERY: {
      vi: 'Đang giao tới bạn',
      en: 'Out for Delivery',
      className:
        'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-200 border-indigo-300 dark:border-indigo-800',
    },
    READY: {
      vi: 'Sẵn sàng giao',
      en: 'Ready',
      className:
        'bg-teal-100 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200 border-teal-300 dark:border-teal-800',
    },
    DELIVERED: {
      vi: 'Đã giao thành công',
      en: 'Delivered',
      className:
        'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-800',
    },
    FAILED: {
      vi: 'Giao không thành công',
      en: 'Delivery Failed',
      className:
        'bg-red-100 dark:bg-red-950/60 text-red-900 dark:text-red-200 border-red-300 dark:border-red-800',
    },
    RETURNED: {
      vi: 'Hoàn trả',
      en: 'Returned',
      className:
        'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700',
    },
  };
  const entry = map[key];
  if (entry) {
    return { label: isEn ? entry.en : entry.vi, className: entry.className };
  }
  return {
    label: key,
    className: 'bg-accent-botanical text-white border-accent-botanical',
  };
}

export default function CheckoutOrShowcasePage() {
  const { data, language, cart, cartSubtotal, updateCartQty, removeFromCart, clearCart } = useApp();
  const isEn = language === 'en';
  const cs = data.commerceSettings;
  const commerceEnabled = Boolean(cs?.commerceEnabled ?? data.settings?.commerceEnabled ?? false);
  const enableCustomerPortal = Boolean(
    cs?.enableCustomerPortal ?? data.settings?.enableCustomerPortal ?? false
  );
  const accountHref = isEn ? '/en/account' : '/tai-khoan';
  const menuHref = isEn ? '/en/menu' : '/thuc-don';

  const [activeTab, setActiveTab] = useState<'checkout' | 'lookup'>('checkout');
  const [zones, setZones] = useState<ShippingZoneItem[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddressItem[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [suggestedVouchers, setSuggestedVouchers] = useState<SuggestedVoucherItem[]>([]);
  const [customerChecked, setCustomerChecked] = useState(false);
  const [isCustomerLoggedIn, setIsCustomerLoggedIn] = useState(false);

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
  const lastValidatedVoucherRef = useRef<{ code: string; subtotal: number } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [orderResult, setOrderResult] = useState<{ order: any; vietQrUrl: string | null } | null>(null);

  const [lookupCode, setLookupCode] = useState('');
  const [lookupLast4, setLookupLast4] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [lookupOrder, setLookupOrder] = useState<any | null>(null);

  // Safely read ?tab=lookup from URL search params without useSearchParams Suspense issues
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('tab') === 'lookup') {
        setActiveTab('lookup');
      }
    } catch {
      // ignore
    }
  }, []);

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
  }, [
    commerceEnabled,
    cs?.enableDelivery,
    cs?.enablePickup,
    cs?.enableDineInBbq,
    cs?.enableVietQr,
    cs?.enableCod,
  ]);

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
      .catch(() => {});

    fetch('/api/commerce/vouchers/validate', { cache: 'no-store' })
      .then((res) => res.json().catch(() => null))
      .then((json) => {
        if (!active || !json?.success || !Array.isArray(json.data)) return;
        setSuggestedVouchers(json.data);
      })
      .catch(() => {});

    if (enableCustomerPortal) {
      fetch('/api/customer/me', { cache: 'no-store', credentials: 'include' })
        .then((res) => (res.ok ? res.json().catch(() => null) : null))
        .then((json) => {
          if (!active) return;
          const loggedIn = Boolean(json?.success && json?.authenticated && json?.data);
          setIsCustomerLoggedIn(loggedIn);
          setCustomerChecked(true);
          if (loggedIn && json.data) {
            setCustomerName((prev) => prev || json.data.fullName || '');
            setCustomerPhone((prev) => prev || json.data.phone || '');
            setCustomerEmail((prev) => prev || json.data.email || '');
          }
        })
        .catch(() => {
          if (active) setCustomerChecked(true);
        });

      fetch('/api/customer/addresses', { cache: 'no-store', credentials: 'include' })
        .then((res) => (res.ok ? res.json().catch(() => null) : null))
        .then((json) => {
          if (!active || !json?.success || !Array.isArray(json.data) || json.data.length === 0)
            return;
          const list: SavedAddressItem[] = json.data;
          setSavedAddresses(list);
          const def = list.find((a) => a.isDefault) || list[0];
          if (def) {
            setSelectedAddressId(def.id);
            setCustomerName((prev) => prev || def.recipientName);
            setCustomerPhone((prev) => prev || def.phone);
            setShippingAddress(
              (prev) => prev || `${def.addressLine}, ${def.wardDistrict}, ${def.provinceCity}`
            );
          }
        })
        .catch(() => {});
    } else {
      setCustomerChecked(true);
    }

    return () => {
      active = false;
    };
  }, [commerceEnabled, enableCustomerPortal]);

  const appliedVoucherCode = appliedVoucher?.code || '';

  // Automatically re-validate or clear appliedVoucher whenever cartSubtotal changes (fixes stale voucher bug)
  useEffect(() => {
    if (!appliedVoucherCode) return;

    if (cartSubtotal <= 0) {
      setAppliedVoucher(null);
      lastValidatedVoucherRef.current = null;
      return;
    }

    if (
      lastValidatedVoucherRef.current &&
      lastValidatedVoucherRef.current.code === appliedVoucherCode &&
      lastValidatedVoucherRef.current.subtotal === cartSubtotal
    ) {
      return;
    }

    let cancelled = false;
    const code = appliedVoucherCode;

    (async () => {
      setVoucherLoading(true);
      try {
        const res = await fetch('/api/commerce/vouchers/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code, subtotal: cartSubtotal }),
        });
        const json = await res.json().catch(() => null);
        if (cancelled) return;
        if (res.ok && json?.success && json.data) {
          lastValidatedVoucherRef.current = { code: json.data.code, subtotal: cartSubtotal };
          setAppliedVoucher({
            code: json.data.code,
            nameVi: json.data.nameVi || json.data.code,
            discountAmount: json.data.discountAmount || 0,
            isFreeShip: Boolean(json.data.isFreeShip),
          });
          setVoucherError('');
        } else {
          lastValidatedVoucherRef.current = null;
          setAppliedVoucher(null);
          setVoucherError(
            json?.error ||
              (isEn
                ? `Voucher ${code} was removed because your cart subtotal changed.`
                : `Mã ${code} đã được gỡ vì tổng tạm tính thay đổi không còn đủ điều kiện.`)
          );
        }
      } catch {
        if (!cancelled) {
          lastValidatedVoucherRef.current = null;
          setAppliedVoucher(null);
        }
      } finally {
        if (!cancelled) setVoucherLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [cartSubtotal, appliedVoucherCode, isEn]);

  const applySavedAddress = (addrId: string) => {
    setSelectedAddressId(addrId);
    const addr = savedAddresses.find((a) => a.id === addrId);
    if (!addr) return;
    setCustomerName(addr.recipientName);
    setCustomerPhone(addr.phone);
    setShippingAddress(`${addr.addressLine}, ${addr.wardDistrict}, ${addr.provinceCity}`);
    if (addr.note && !customerNote) {
      setCustomerNote(addr.note);
    }
  };

  const selectedZone = zones.find((z) => z.id === shippingZoneId);
  const freeShipAt = Math.max(
    1000,
    selectedZone?.freeShipThreshold ?? cs?.defaultFreeShipThreshold ?? 300000
  );
  const freeShipRemaining = Math.max(0, freeShipAt - cartSubtotal);
  const freeShipPercent = Math.min(100, Math.round((cartSubtotal / freeShipAt) * 100));

  let shippingFee = 0;
  if (fulfillmentType === 'DELIVERY' && selectedZone && !appliedVoucher?.isFreeShip) {
    shippingFee = cartSubtotal >= freeShipAt ? 0 : selectedZone.fee;
  }

  const discountAmount = appliedVoucher?.discountAmount || 0;
  const vatPct = cs?.vatPercent || 0;
  const taxable = Math.max(0, cartSubtotal - discountAmount);
  const taxAmount = Math.round((taxable * vatPct) / 100);
  const totalAmount = taxable + shippingFee + taxAmount;

  const validateVoucher = async (codeToCheck: string) => {
    const clean = codeToCheck.trim().toUpperCase();
    if (!clean) return;
    setVoucherCode(clean);
    setVoucherLoading(true);
    setVoucherError('');
    try {
      const res = await fetch('/api/commerce/vouchers/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: clean, subtotal: cartSubtotal }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success && json.data) {
        lastValidatedVoucherRef.current = { code: json.data.code, subtotal: cartSubtotal };
        setAppliedVoucher({
          code: json.data.code,
          nameVi: json.data.nameVi || json.data.code,
          discountAmount: json.data.discountAmount || 0,
          isFreeShip: Boolean(json.data.isFreeShip),
        });
      } else {
        lastValidatedVoucherRef.current = null;
        setAppliedVoucher(null);
        setVoucherError(json?.error || (isEn ? 'Invalid voucher code' : 'Mã giảm giá không hợp lệ'));
      }
    } catch {
      setVoucherError(
        isEn ? 'Cannot validate voucher right now' : 'Không thể kiểm tra mã giảm giá lúc này'
      );
    } finally {
      setVoucherLoading(false);
    }
  };

  const handleApplyVoucher = () => validateVoucher(voucherCode);

  const handleClearVoucher = () => {
    lastValidatedVoucherRef.current = null;
    setAppliedVoucher(null);
    setVoucherCode('');
    setVoucherError('');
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
            variantId: c.variantId,
            variantName: c.variantName || undefined,
            quantity: c.quantity,
            selectedOptions:
              Array.isArray(c.selectedOptions) && c.selectedOptions.length > 0
                ? c.selectedOptions
                : undefined,
          })),
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success && json.data?.order) {
        clearCart();
        lastValidatedVoucherRef.current = null;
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
      setSubmitError(
        isEn ? 'Connection error while creating order' : 'Lỗi kết nối khi gửi đơn hàng'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const performOrderLookup = async (codeRaw: string, last4Raw: string) => {
    const clean = codeRaw.trim().toUpperCase();
    const cleanLast4 = last4Raw.replace(/\D/g, '').slice(-4);
    if (!clean) return;
    if (cleanLast4.length !== 4) {
      setLookupError(
        isEn
          ? 'Please enter the last 4 digits of your order phone number.'
          : 'Vui lòng nhập đủ 4 số cuối số điện thoại đặt đơn.'
      );
      return;
    }

    setLookupLoading(true);
    setLookupError('');
    setLookupOrder(null);
    try {
      const qs = `?last4=${encodeURIComponent(cleanLast4)}`;
      const res = await fetch(`/api/commerce/orders/${encodeURIComponent(clean)}${qs}`, {
        cache: 'no-store',
        credentials: 'include',
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success && json.data) {
        setLookupOrder(json.data);
      } else {
        setLookupError(json?.error || (isEn ? 'Order not found' : 'Không tìm thấy đơn hàng'));
      }
    } catch {
      setLookupError(
        isEn ? 'Connection error while looking up order' : 'Lỗi kết nối khi tra cứu đơn hàng'
      );
    } finally {
      setLookupLoading(false);
    }
  };

  const handleLookupOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    await performOrderLookup(lookupCode, lookupLast4);
  };

  if (!commerceEnabled) {
    return (
      <main className="min-h-screen pt-[72px] bg-paper text-ink-primary">
        <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-6">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-moss-soft border terroir-rule flex items-center justify-center">
            <ShieldCheck className="w-7 h-7 text-accent-botanical" />
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold">
            {isEn ? 'Streamside Showcase Mode' : 'Cẩm Cù House — Đặt Món Qua Hotline'}
          </h1>
          <p className="text-[15px] text-ink-muted leading-relaxed">
            {isEn
              ? 'Online ordering is currently paused. Please view our 67-item botanical menu or call our hotline directly for fresh preparation and streamside BBQ bookings.'
              : 'Tính năng đặt món trực tuyến hiện đang tạm nghỉ. Quý khách vui lòng xem Thực đơn 67 món hoặc gọi trực tiếp Hotline để được quán chuẩn bị chu đáo nhất.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href={menuHref}
              className="px-5 py-3 rounded-xl bg-accent-botanical text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              <UtensilsCrossed className="w-4 h-4" />
              <span>{isEn ? 'Explore 67 Menu Items' : 'Xem Thực Đơn 67 Món'}</span>
            </Link>
            <a
              href="tel:0382851688"
              className="px-5 py-3 rounded-xl bg-moss-soft border terroir-rule text-ink-primary text-sm font-semibold inline-flex items-center gap-2"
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
                activeTab === 'checkout'
                  ? 'bg-accent-botanical text-white'
                  : 'text-ink-muted hover:text-ink-primary'
              }`}
            >
              {isEn ? 'Checkout' : 'Giỏ hàng & Thanh toán'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('lookup')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                activeTab === 'lookup'
                  ? 'bg-accent-botanical text-white'
                  : 'text-ink-muted hover:text-ink-primary'
              }`}
            >
              {isEn ? 'Track Order' : 'Tra cứu đơn hàng'}
            </button>
          </div>
        </div>

        {activeTab === 'lookup' ? (
          <div className="max-w-2xl mx-auto space-y-6">
            <form
              onSubmit={handleLookupOrder}
              className="bg-white dark:bg-forest-900 p-6 rounded-2xl border terroir-rule space-y-4"
            >
              <h2 className="font-serif text-xl font-bold">
                {isEn ? 'Track Your Order Status' : 'Tra Cứu Trạng Thái Đơn Hàng'}
              </h2>
              <p className="text-sm text-ink-muted">
                {isEn
                  ? 'Enter your order code and the last 4 digits of your phone number to view order details and delivery progress.'
                  : 'Nhập mã đơn hàng và 4 số cuối số điện thoại đặt đơn để xem chi tiết thanh toán & tiến trình giao nhận.'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-6">
                  <label htmlFor="lookup-order-code" className="block text-sm font-medium mb-1">
                    {isEn ? 'Order Code *' : 'Mã đơn hàng *'}
                  </label>
                  <input
                    id="lookup-order-code"
                    name="orderCode"
                    type="text"
                    value={lookupCode}
                    onChange={(e) => setLookupCode(e.target.value)}
                    placeholder={isEn ? 'e.g. CCH-261210-ABCD' : 'vd: CCH-261210-ABCD'}
                    className="w-full px-4 py-2.5 rounded-xl border terroir-rule bg-paper text-sm font-mono uppercase"
                    required
                  />
                </div>
                <div className="sm:col-span-3">
                  <label htmlFor="lookup-phone-last4" className="block text-sm font-medium mb-1">
                    {isEn ? 'Phone Last 4 *' : '4 số cuối SĐT *'}
                  </label>
                  <input
                    id="lookup-phone-last4"
                    name="last4"
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    pattern="\d{4}"
                    value={lookupLast4}
                    onChange={(e) => setLookupLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="1688"
                    className="w-full px-4 py-2.5 rounded-xl border terroir-rule bg-paper text-sm font-mono"
                    required
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    disabled={lookupLoading}
                    className="w-full px-5 py-2.5 rounded-xl bg-accent-botanical text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                  >
                    {lookupLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Search className="w-4 h-4" />
                    )}
                    <span>{isEn ? 'Search' : 'Tra cứu'}</span>
                  </button>
                </div>
              </div>
              {lookupError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-200 text-sm font-medium">
                  {lookupError}
                </div>
              )}
            </form>

            {lookupOrder &&
              (() => {
                const orderBadge = getOrderStatusBadge(lookupOrder.orderStatus, isEn);
                const paymentBadge = getPaymentStatusBadge(lookupOrder.paymentStatus, isEn);
                return (
                  <div className="bg-white dark:bg-forest-900 p-6 rounded-2xl border terroir-rule space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b terroir-rule pb-3">
                      <div>
                        <div className="text-xs font-mono uppercase text-ink-muted">
                          {isEn ? 'Order Code' : 'Mã đơn hàng'}
                        </div>
                        <div className="font-mono text-lg font-bold text-accent-botanical">
                          {lookupOrder.orderCode}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <span
                          className={`px-3 py-1 rounded-full border text-xs font-sans font-bold ${orderBadge.className}`}
                        >
                          {orderBadge.label}
                        </span>
                        <span
                          className={`px-3 py-1 rounded-full border text-xs font-sans font-bold ${paymentBadge.className}`}
                        >
                          {paymentBadge.label}
                        </span>
                      </div>
                    </div>

                    {lookupOrder.requiresPhoneVerification ? (
                      <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 space-y-3">
                        <div className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
                          <Lock className="w-4 h-4 shrink-0" />
                          <span>
                            {isEn
                              ? 'Phone verification required to display full details & delivery info.'
                              : 'Vui lòng xác thực đúng 4 số cuối SĐT để xem tổng tiền, thông tin nhận hàng và vận đơn.'}
                          </span>
                        </div>
                        <div className="space-y-1.5 text-sm">
                          {(lookupOrder.items || []).map((it: any) => (
                            <div key={it.id} className="text-ink-primary">
                              {it.quantity} × {isEn && it.itemNameEn ? it.itemNameEn : it.itemNameVi}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="space-y-2 text-sm">
                          {(lookupOrder.items || []).map((it: any) => (
                            <div key={it.id} className="flex justify-between gap-3">
                              <span>
                                {it.quantity} ×{' '}
                                {isEn && it.itemNameEn ? it.itemNameEn : it.itemNameVi}
                              </span>
                              <span className="font-mono font-semibold shrink-0">
                                {Number(it.lineTotal ?? 0).toLocaleString('vi-VN')}₫
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="pt-3 border-t terroir-rule space-y-1.5 text-sm">
                          {lookupOrder.customerName && (
                            <div className="flex justify-between text-ink-muted">
                              <span>{isEn ? 'Recipient' : 'Người nhận'}</span>
                              <span className="font-medium text-ink-primary">
                                {lookupOrder.customerName} · {lookupOrder.customerPhone}
                              </span>
                            </div>
                          )}
                          {lookupOrder.shippingAddress && (
                            <div className="flex justify-between gap-4 text-ink-muted">
                              <span>{isEn ? 'Address' : 'Địa chỉ'}</span>
                              <span className="text-right text-ink-primary">
                                {lookupOrder.shippingAddress}
                              </span>
                            </div>
                          )}
                          <div className="pt-2 border-t terroir-rule flex justify-between font-bold text-base">
                            <span>{isEn ? 'Total' : 'Tổng cộng'}</span>
                            <span className="font-mono text-accent-botanical">
                              {Number(lookupOrder.totalAmount ?? 0).toLocaleString('vi-VN')}₫
                            </span>
                          </div>
                        </div>

                        {/* Shipments Progress */}
                        {Array.isArray(lookupOrder.shipments) &&
                          lookupOrder.shipments.length > 0 && (
                            <div className="pt-4 border-t terroir-rule space-y-3">
                              <div className="text-xs font-mono uppercase tracking-wider text-accent-earth font-bold flex items-center gap-1.5">
                                <Truck className="w-3.5 h-3.5" />
                                <span>{isEn ? 'Delivery Tracking' : 'Tiến Trình Vận Đơn'}</span>
                              </div>
                              <div className="space-y-2.5">
                                {lookupOrder.shipments.map((sh: any) => {
                                  const shipBadge = getShipmentStatusBadge(sh.status, isEn);
                                  return (
                                    <div
                                      key={sh.id}
                                      className="p-3.5 rounded-xl bg-moss-soft border terroir-rule text-sm space-y-1"
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-semibold text-ink-primary">
                                          {sh.carrier}{' '}
                                          {sh.trackingCode ? `· ${sh.trackingCode}` : ''}
                                        </span>
                                        <span
                                          className={`text-xs font-sans px-2.5 py-0.5 rounded-full border font-bold ${shipBadge.className}`}
                                        >
                                          {shipBadge.label}
                                        </span>
                                      </div>
                                      {sh.note && <p className="text-ink-muted">{sh.note}</p>}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                      </>
                    )}
                  </div>
                );
              })()}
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
                    {Number(orderResult.order.totalAmount).toLocaleString('vi-VN')}₫ •{' '}
                    {orderResult.order.orderCode}
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setLookupCode(orderResult.order.orderCode);
                  const digits = String(orderResult.order.customerPhone || '').replace(/\D/g, '');
                  if (digits.length >= 4) setLookupLast4(digits.slice(-4));
                  setLookupOrder(orderResult.order);
                  setOrderResult(null);
                  setActiveTab('lookup');
                }}
                className="px-5 py-2.5 rounded-xl bg-accent-botanical text-white text-sm font-semibold"
              >
                {isEn ? 'View Order Details' : 'Theo dõi đơn hàng'}
              </button>
              <Link
                href={menuHref}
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
              href={menuHref}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-accent-botanical text-white text-sm font-semibold"
            >
              <UtensilsCrossed className="w-4 h-4" />
              <span>{isEn ? 'Browse Menu' : 'Xem Thực Đơn 67 Món'}</span>
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleCreateOrder}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            {/* Left Column: Member Prompt, Freeship Progress, Items & Guest Info */}
            <div className="lg:col-span-7 space-y-6">
              {/* Subtle Sign-In / Member Link Banner when Customer Portal is ON & guest not signed in */}
              {enableCustomerPortal && customerChecked && !isCustomerLoggedIn && (
                <div className="p-4 rounded-2xl bg-moss-soft/90 border terroir-rule flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start sm:items-center gap-2.5 text-sm text-ink-primary">
                    <UserCheck className="w-4 h-4 text-accent-botanical shrink-0 mt-0.5 sm:mt-0" />
                    <span>
                      {isEn
                        ? 'Already a Cẩm Cù House member? Sign in to autofill saved addresses and earn loyalty points.'
                        : 'Bạn là thành viên Cẩm Cù House? Đăng nhập để điền nhanh sổ địa chỉ và tích điểm tự động.'}
                    </span>
                  </div>
                  <Link
                    href={accountHref}
                    className="text-sm font-semibold text-accent-botanical hover:underline whitespace-nowrap shrink-0"
                  >
                    {isEn ? 'Sign In / Account →' : 'Đăng nhập / Tài khoản →'}
                  </Link>
                </div>
              )}

              {/* Freeship Progress Bar (only when Delivery with configured zones) */}
              {fulfillmentType === 'DELIVERY' && zones.length > 0 && (
                <div className="bg-moss-soft/90 p-5 rounded-2xl border terroir-rule space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-sm font-medium">
                    <span className="inline-flex items-center gap-2 text-ink-primary">
                      <Truck className="w-4 h-4 text-accent-botanical shrink-0" />
                      {freeShipRemaining === 0 ? (
                        <span className="text-accent-botanical font-bold">
                          {isEn
                            ? 'Free delivery unlocked for your order!'
                            : 'Đơn hàng đã đủ điều kiện Miễn phí giao hàng!'}
                        </span>
                      ) : (
                        <span>
                          {isEn
                            ? `Add ${freeShipRemaining.toLocaleString('vi-VN')}₫ more for Free Delivery (threshold ${freeShipAt.toLocaleString('vi-VN')}₫)`
                            : `Mua thêm ${freeShipRemaining.toLocaleString('vi-VN')}₫ để được Miễn phí giao hàng (mốc ${freeShipAt.toLocaleString('vi-VN')}₫)`}
                        </span>
                      )}
                    </span>
                    <span className="font-mono text-xs uppercase font-bold text-accent-earth">
                      {freeShipPercent}%
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={freeShipPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={isEn ? 'Free delivery progress' : 'Tiến trình miễn phí giao hàng'}
                    className="w-full h-2.5 rounded-full bg-forest-200 dark:bg-forest-800 overflow-hidden"
                  >
                    <div
                      className="h-full bg-accent-botanical transition-all duration-300"
                      style={{ width: `${freeShipPercent}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="bg-white dark:bg-forest-900 p-6 rounded-2xl border terroir-rule space-y-4">
                <h2 className="font-serif text-xl font-bold">
                  {isEn ? '1. Selected Items' : '1. Danh Sách Món Đã Chọn'}
                </h2>
                <div className="divide-y terroir-rule">
                  {cart.map((item) => (
                    <div key={item.key} className="py-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="font-serif font-bold text-base truncate">
                          {isEn && item.nameEn ? item.nameEn : item.nameVi}
                        </div>
                        {item.variantName && (
                          <div className="text-sm text-ink-muted">{item.variantName}</div>
                        )}
                        {Array.isArray(item.selectedOptions) && item.selectedOptions.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {item.selectedOptions.map((opt, idx) => (
                              <span
                                key={`${item.key}-opt-${idx}`}
                                className="px-2 py-0.5 rounded bg-moss-soft border terroir-rule text-xs font-sans text-ink-primary"
                              >
                                {isEn && opt.labelEn ? opt.labelEn : opt.labelVi}
                                {opt.priceDelta && opt.priceDelta > 0
                                  ? ` (+${opt.priceDelta.toLocaleString('vi-VN')}₫)`
                                  : ''}
                              </span>
                            ))}
                          </div>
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
                        <span className="w-8 text-center font-mono text-sm font-bold">
                          {item.quantity}
                        </span>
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
                          className="w-8 h-8 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center justify-center ml-1"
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
                  {isEn
                    ? '2. Fulfillment & Guest Details'
                    : '2. Hình Thức Nhận Món & Thông Tin Khách'}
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

                {/* Quick-Select Saved Address when logged into Customer Portal */}
                {savedAddresses.length > 0 && (
                  <div className="p-4 rounded-xl bg-moss-soft/70 border terroir-rule space-y-2">
                    <label
                      htmlFor="checkout-saved-address"
                      className="block text-sm font-semibold text-ink-primary flex items-center gap-1.5"
                    >
                      <MapPin className="w-4 h-4 text-accent-botanical" />
                      <span>
                        {isEn ? 'Quick-Select Saved Address' : 'Chọn nhanh địa chỉ đã lưu'}
                      </span>
                    </label>
                    <select
                      id="checkout-saved-address"
                      name="savedAddressId"
                      value={selectedAddressId}
                      onChange={(e) => applySavedAddress(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                    >
                      {savedAddresses.map((addr) => (
                        <option key={addr.id} value={addr.id}>
                          [{addr.label}] {addr.recipientName} — {addr.addressLine},{' '}
                          {addr.wardDistrict}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {fulfillmentType === 'DELIVERY' && zones.length > 0 && (
                  <div>
                    <label
                      htmlFor="checkout-shipping-zone"
                      className="block text-sm font-medium mb-1"
                    >
                      {isEn ? 'Delivery Zone' : 'Khu vực giao hàng'}
                    </label>
                    <select
                      id="checkout-shipping-zone"
                      name="shippingZoneId"
                      value={shippingZoneId}
                      onChange={(e) => setShippingZoneId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                    >
                      {zones.map((z) => (
                        <option key={z.id} value={z.id}>
                          {isEn && z.nameEn ? z.nameEn : z.nameVi} — {z.fee.toLocaleString('vi-VN')}
                          ₫
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="checkout-customer-name"
                      className="block text-sm font-medium mb-1"
                    >
                      {isEn ? 'Full Name *' : 'Họ và tên *'}
                    </label>
                    <input
                      id="checkout-customer-name"
                      name="customerName"
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="checkout-customer-phone"
                      className="block text-sm font-medium mb-1"
                    >
                      {isEn ? 'Phone Number *' : 'Số điện thoại *'}
                    </label>
                    <input
                      id="checkout-customer-phone"
                      name="customerPhone"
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
                    <label
                      htmlFor="checkout-customer-email"
                      className="block text-sm font-medium mb-1"
                    >
                      {isEn ? 'Email (optional)' : 'Email (không bắt buộc)'}
                    </label>
                    <input
                      id="checkout-customer-email"
                      name="customerEmail"
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                    />
                  </div>
                  {fulfillmentType === 'DELIVERY' && (
                    <div>
                      <label
                        htmlFor="checkout-shipping-address"
                        className="block text-sm font-medium mb-1"
                      >
                        {isEn ? 'Delivery Address *' : 'Địa chỉ nhận món *'}
                      </label>
                      <input
                        id="checkout-shipping-address"
                        name="shippingAddress"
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
                  <label
                    htmlFor="checkout-customer-note"
                    className="block text-sm font-medium mb-1"
                  >
                    {isEn ? 'Preparation Note' : 'Ghi chú pha chế / giao nhận'}
                  </label>
                  <textarea
                    id="checkout-customer-note"
                    name="customerNote"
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
            <div className="lg:col-span-5 lg:sticky lg:top-[112px] space-y-6">
              <div className="bg-white dark:bg-forest-900 p-6 rounded-2xl border terroir-rule space-y-5">
                <h2 className="font-serif text-xl font-bold">
                  {isEn ? '3. Voucher & Payment' : '3. Mã Giảm Giá & Thanh Toán'}
                </h2>

                <div className="space-y-2.5">
                  <label htmlFor="checkout-voucher-code" className="block text-sm font-medium">
                    {isEn ? 'Promo / Voucher Code' : 'Mã ưu đãi / Khuyến mãi'}
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="checkout-voucher-code"
                      name="voucherCode"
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
                      {voucherLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin text-accent-botanical" />
                      ) : (
                        <Ticket className="w-4 h-4 text-accent-botanical" />
                      )}
                      <span>{isEn ? 'Apply' : 'Áp dụng'}</span>
                    </button>
                  </div>

                  {suggestedVouchers.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-xs font-mono uppercase text-ink-muted font-semibold block">
                        {isEn ? 'Available Vouchers:' : 'Mã ưu đãi đang mở:'}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {suggestedVouchers.map((v) => (
                          <button
                            key={v.code}
                            type="button"
                            onClick={() => validateVoucher(v.code)}
                            className="px-2.5 py-1 rounded-lg bg-moss-soft border terroir-rule hover:border-accent-botanical text-sm font-mono text-accent-botanical font-semibold transition-colors"
                            title={isEn && v.nameEn ? v.nameEn : v.nameVi}
                          >
                            {v.code}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {voucherError && (
                    <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-200 text-sm">
                      {voucherError}
                    </div>
                  )}
                  {appliedVoucher && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-sm font-medium flex items-center justify-between gap-2">
                      <span>
                        ✓ {appliedVoucher.code}:{' '}
                        {appliedVoucher.isFreeShip
                          ? isEn
                            ? 'Free shipping applied'
                            : 'Miễn phí giao hàng'
                          : `-${appliedVoucher.discountAmount.toLocaleString('vi-VN')}₫`}
                      </span>
                      <button
                        type="button"
                        onClick={handleClearVoucher}
                        aria-label={isEn ? 'Remove voucher' : 'Gỡ mã giảm giá'}
                        className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-2.5">
                  {cs?.enableVietQr !== false && (
                    <label
                      htmlFor="checkout-payment-vietqr"
                      className="flex items-center justify-between p-3.5 rounded-xl border terroir-rule bg-paper cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 text-sm font-semibold">
                        <QrCode className="w-4 h-4 text-accent-botanical" />
                        <span>{isEn ? 'VietQR Bank Transfer' : 'Chuyển khoản VietQR'}</span>
                      </span>
                      <input
                        id="checkout-payment-vietqr"
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === 'VIETQR'}
                        onChange={() => setPaymentMethod('VIETQR')}
                        className="accent-accent-botanical"
                      />
                    </label>
                  )}
                  {cs?.enableCod !== false && (
                    <label
                      htmlFor="checkout-payment-cod"
                      className="flex items-center justify-between p-3.5 rounded-xl border terroir-rule bg-paper cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 text-sm font-semibold">
                        <Banknote className="w-4 h-4 text-accent-earth" />
                        <span>{isEn ? 'Cash on Delivery / Counter' : 'Tiền mặt khi nhận món'}</span>
                      </span>
                      <input
                        id="checkout-payment-cod"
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
                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-200 text-sm">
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
