'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  PhoneCall,
  ArrowLeft,
  UtensilsCrossed,
  UserCheck,
  ShieldCheck,
  LogOut,
  Award,
  ShoppingBag,
  Loader2,
  QrCode,
  MapPin,
  Heart,
  Coins,
  ShieldAlert,
  Download,
  Trash2,
  Plus,
  Edit3,
  Check,
  Truck,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import FooterSection from '@/components/home/FooterSection';

interface AddressRecord {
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

interface WishlistEntry {
  id: string;
  menuItemId: string;
  createdAt: string;
  item: {
    id: string;
    categoryId: string;
    nameVi: string;
    nameEn?: string | null;
    vietnameseTitle?: string | null;
    name?: string | null;
    priceVnd: number;
    salePriceVnd?: number | null;
    isAvailable: boolean;
    isVisible: boolean;
  } | null;
}

type PortalTab = 'orders' | 'addresses' | 'wishlist' | 'loyalty' | 'privacy';

interface StatusBadgeInfo {
  label: string;
  className: string;
}

function getCustomerSegmentLabel(rawSegment: string | undefined, isEn: boolean): string {
  const key = String(rawSegment || 'NEW').toUpperCase();
  const map: Record<string, { vi: string; en: string }> = {
    NEW: { vi: 'Thành viên mới', en: 'New Member' },
    REGULAR: { vi: 'Khách thân thiết', en: 'Regular Member' },
    VIP: { vi: 'Thành viên VIP', en: 'VIP Member' },
    INACTIVE: { vi: 'Tạm ngưng', en: 'Inactive' },
    BLACKLIST: { vi: 'Hạn chế', en: 'Restricted' },
  };
  const found = map[key];
  return found ? (isEn ? found.en : found.vi) : key;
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
  return { label: key, className: 'bg-moss-soft text-ink-primary terroir-rule' };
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
  return { label: key, className: 'bg-moss-soft text-ink-primary terroir-rule' };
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
  return { label: key, className: 'bg-moss-soft text-ink-primary terroir-rule' };
}

function getLoyaltyLogTypeBadge(rawType: string | undefined, isEn: boolean): StatusBadgeInfo {
  const key = String(rawType || 'EARN').toUpperCase();
  const map: Record<string, { vi: string; en: string; className: string }> = {
    EARN: {
      vi: 'Tích điểm',
      en: 'Earned',
      className:
        'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-800',
    },
    BONUS: {
      vi: 'Điểm thưởng',
      en: 'Bonus',
      className:
        'bg-teal-100 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200 border-teal-300 dark:border-teal-800',
    },
    REDEEM: {
      vi: 'Đổi điểm',
      en: 'Redeemed',
      className:
        'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-800',
    },
    ADJUST: {
      vi: 'Điều chỉnh',
      en: 'Adjusted',
      className:
        'bg-sky-100 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 border-sky-300 dark:border-sky-800',
    },
    EXPIRE: {
      vi: 'Hết hạn',
      en: 'Expired',
      className:
        'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700',
    },
  };
  const entry = map[key];
  if (entry) {
    return { label: isEn ? entry.en : entry.vi, className: entry.className };
  }
  return { label: key, className: 'bg-moss-soft text-ink-primary terroir-rule' };
}

export default function CustomerPortalPage() {
  const { data, language, addToCart } = useApp();
  const isEn = language === 'en';
  const commerceEnabled = Boolean(
    data.commerceSettings?.commerceEnabled ?? data.settings?.commerceEnabled ?? false
  );
  const enableCustomerPortal = Boolean(
    data.commerceSettings?.enableCustomerPortal ?? data.settings?.enableCustomerPortal ?? false
  );
  const menuHref = isEn ? '/en/menu' : '/thuc-don';
  const checkoutHref = isEn ? '/en/checkout' : '/thanh-toan';

  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [portalTab, setPortalTab] = useState<PortalTab>('orders');
  const [checking, setChecking] = useState(true);
  const [customer, setCustomer] = useState<any | null>(null);
  const [dbConnected, setDbConnected] = useState(true);

  // Login fields
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register fields
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Addresses CRUD state
  const [addresses, setAddresses] = useState<AddressRecord[]>([]);
  const [addressesLoading, setAddressesLoading] = useState(false);
  const [addrFormOpen, setAddrFormOpen] = useState(false);
  const [editingAddrId, setEditingAddrId] = useState<string | null>(null);
  const [addrLabel, setAddrLabel] = useState('Nhà riêng');
  const [addrRecipient, setAddrRecipient] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrLine, setAddrLine] = useState('');
  const [addrWard, setAddrWard] = useState('');
  const [addrProvince, setAddrProvince] = useState('Đắk Nông / Lâm Đồng');
  const [addrNote, setAddrNote] = useState('');
  const [addrDefault, setAddrDefault] = useState(false);
  const [addrBusy, setAddrBusy] = useState(false);
  const [addrFeedback, setAddrFeedback] = useState('');

  // Wishlist state
  const [wishlist, setWishlist] = useState<WishlistEntry[]>([]);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [wishlistFeedback, setWishlistFeedback] = useState('');
  const [addedWishlistId, setAddedWishlistId] = useState<string | null>(null);

  // Privacy state
  const [privacyBusy, setPrivacyBusy] = useState(false);
  const [privacyFeedback, setPrivacyFeedback] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const loadAddresses = useCallback(async () => {
    setAddressesLoading(true);
    try {
      const res = await fetch('/api/customer/addresses', {
        cache: 'no-store',
        credentials: 'include',
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success && Array.isArray(json.data)) {
        setAddresses(json.data);
      }
    } catch {
      // ignore
    } finally {
      setAddressesLoading(false);
    }
  }, []);

  const loadWishlist = useCallback(async () => {
    setWishlistLoading(true);
    try {
      const res = await fetch('/api/customer/wishlist', {
        cache: 'no-store',
        credentials: 'include',
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success && Array.isArray(json.data)) {
        setWishlist(json.data);
      }
    } catch {
      // ignore
    } finally {
      setWishlistLoading(false);
    }
  }, []);

  const loadMe = useCallback(async () => {
    if (!enableCustomerPortal) {
      setChecking(false);
      return;
    }
    setChecking(true);
    try {
      const res = await fetch('/api/customer/me', { cache: 'no-store', credentials: 'include' });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        setDbConnected(json.dbConnected !== false);
        const me = json.authenticated ? json.data : null;
        setCustomer(me);
        if (me) {
          loadAddresses();
          loadWishlist();
        }
      } else {
        setCustomer(null);
      }
    } catch {
      setDbConnected(false);
      setCustomer(null);
    } finally {
      setChecking(false);
    }
  }, [enableCustomerPortal, loadAddresses, loadWishlist]);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/customer/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ identifier, password: loginPassword, honeypot }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        await loadMe();
      } else {
        setError(json?.error || (isEn ? 'Invalid credentials' : 'Sai Email/SĐT hoặc mật khẩu.'));
      }
    } catch {
      setError(isEn ? 'Connection error' : 'Lỗi kết nối hệ thống.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/customer/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          fullName,
          email: regEmail || undefined,
          phone: regPhone || undefined,
          password: regPassword,
          honeypot,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        await loadMe();
      } else {
        setError(json?.error || (isEn ? 'Unable to register' : 'Không thể đăng ký tài khoản.'));
      }
    } catch {
      setError(isEn ? 'Connection error' : 'Lỗi kết nối hệ thống.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/customer/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // ignore
    } finally {
      setCustomer(null);
      setAddresses([]);
      setWishlist([]);
    }
  };

  const openNewAddressForm = () => {
    setEditingAddrId(null);
    setAddrLabel(isEn ? 'Home' : 'Nhà riêng');
    setAddrRecipient(customer?.fullName || '');
    setAddrPhone(customer?.phone || '');
    setAddrLine('');
    setAddrWard('');
    setAddrProvince('Đắk Nông / Lâm Đồng');
    setAddrNote('');
    setAddrDefault(addresses.length === 0);
    setAddrFeedback('');
    setAddrFormOpen(true);
  };

  const openEditAddressForm = (addr: AddressRecord) => {
    setEditingAddrId(addr.id);
    setAddrLabel(addr.label);
    setAddrRecipient(addr.recipientName);
    setAddrPhone(addr.phone);
    setAddrLine(addr.addressLine);
    setAddrWard(addr.wardDistrict);
    setAddrProvince(addr.provinceCity);
    setAddrNote(addr.note || '');
    setAddrDefault(addr.isDefault);
    setAddrFeedback('');
    setAddrFormOpen(true);
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddrBusy(true);
    setAddrFeedback('');
    try {
      const method = editingAddrId ? 'PATCH' : 'POST';
      const payload = {
        ...(editingAddrId ? { id: editingAddrId } : {}),
        label: addrLabel.trim(),
        recipientName: addrRecipient.trim(),
        phone: addrPhone.trim(),
        addressLine: addrLine.trim(),
        wardDistrict: addrWard.trim(),
        provinceCity: addrProvince.trim(),
        note: addrNote.trim() || null,
        isDefault: addrDefault,
      };
      const res = await fetch('/api/customer/addresses', {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        setAddrFormOpen(false);
        await loadAddresses();
      } else {
        setAddrFeedback(json?.error || (isEn ? 'Unable to save address' : 'Không thể lưu địa chỉ'));
      }
    } catch {
      setAddrFeedback(isEn ? 'Connection error' : 'Lỗi kết nối');
    } finally {
      setAddrBusy(false);
    }
  };

  const handleSetDefaultAddress = async (id: string) => {
    setAddrBusy(true);
    try {
      const res = await fetch('/api/customer/addresses', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ id, isDefault: true }),
      });
      if (res.ok) await loadAddresses();
    } finally {
      setAddrBusy(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    setAddrBusy(true);
    try {
      const res = await fetch(`/api/customer/addresses?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (res.ok) await loadAddresses();
    } finally {
      setAddrBusy(false);
    }
  };

  const handleRemoveWishlist = async (menuItemId: string) => {
    setWishlistFeedback('');
    try {
      const res = await fetch(
        `/api/customer/wishlist?menuItemId=${encodeURIComponent(menuItemId)}`,
        { method: 'DELETE', credentials: 'include' }
      );
      if (res.ok) {
        setWishlist((prev) => prev.filter((w) => w.menuItemId !== menuItemId));
      } else {
        setWishlistFeedback(isEn ? 'Could not remove item.' : 'Không thể xóa khỏi yêu thích.');
      }
    } catch {
      setWishlistFeedback(isEn ? 'Connection error.' : 'Lỗi kết nối.');
    }
  };

  const handleQuickAddWishlistItem = (entry: WishlistEntry) => {
    if (!entry.item || entry.item.isAvailable === false) return;
    const unitPrice =
      entry.item.salePriceVnd && entry.item.salePriceVnd < entry.item.priceVnd
        ? entry.item.salePriceVnd
        : entry.item.priceVnd;
    addToCart(
      {
        menuItemId: entry.item.id || entry.menuItemId,
        nameVi: entry.item.vietnameseTitle || entry.item.nameVi || entry.item.name || entry.menuItemId,
        nameEn: entry.item.nameEn || undefined,
        unitPrice,
      },
      1
    );
    setAddedWishlistId(entry.menuItemId);
    window.setTimeout(() => {
      setAddedWishlistId((curr) => (curr === entry.menuItemId ? null : curr));
    }, 1500);
  };

  const handleExportPersonalData = async () => {
    setPrivacyBusy(true);
    setPrivacyFeedback('');
    try {
      const res = await fetch('/api/customer/privacy', {
        cache: 'no-store',
        credentials: 'include',
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success && json.data) {
        const blob = new Blob([JSON.stringify(json.data, null, 2)], {
          type: 'application/json;charset=utf-8',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `camcu-personal-data-${customer?.id || 'export'}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        setPrivacyFeedback(
          isEn
            ? 'Your personal data export (JSON) has been downloaded.'
            : 'Đã tải xuống tệp dữ liệu cá nhân (JSON) theo NĐ 13/2023.'
        );
      } else {
        setPrivacyFeedback(
          json?.error || (isEn ? 'Export failed.' : 'Không thể xuất dữ liệu cá nhân.')
        );
      }
    } catch {
      setPrivacyFeedback(isEn ? 'Connection error.' : 'Lỗi kết nối.');
    } finally {
      setPrivacyBusy(false);
    }
  };

  const handleAnonymizeAccount = async () => {
    setPrivacyBusy(true);
    setPrivacyFeedback('');
    try {
      const res = await fetch('/api/customer/privacy', {
        method: 'DELETE',
        credentials: 'include',
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        setConfirmDeleteOpen(false);
        setCustomer(null);
        setAddresses([]);
        setWishlist([]);
      } else {
        setPrivacyFeedback(
          json?.error || (isEn ? 'Action failed.' : 'Không thể xóa/ẩn danh tài khoản.')
        );
      }
    } catch {
      setPrivacyFeedback(isEn ? 'Connection error.' : 'Lỗi kết nối.');
    } finally {
      setPrivacyBusy(false);
    }
  };

  if (!enableCustomerPortal) {
    return (
      <main className="min-h-screen pt-[72px] bg-paper text-ink-primary">
        <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-6">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-moss-soft border terroir-rule flex items-center justify-center">
            <UserCheck className="w-7 h-7 text-accent-botanical" />
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold">
            {isEn ? 'Customer Portal Paused' : 'Cổng Tài Khoản Khách Hàng Đang Tạm Ẩn'}
          </h1>
          <p className="text-[15px] text-ink-muted leading-relaxed">
            {isEn
              ? 'Customer accounts are currently paused. Please explore our 67-item botanical menu or call our hotline directly.'
              : 'Tính năng Tài khoản khách hàng hiện đang tạm ẩn. Quý khách vui lòng xem Thực đơn 67 món hoặc gọi trực tiếp Hotline để được quán phục vụ.'}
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

  const portalTabs: Array<{
    id: PortalTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'orders', label: isEn ? 'Orders' : 'Đơn hàng', icon: ShoppingBag },
    { id: 'addresses', label: isEn ? 'Addresses' : 'Sổ địa chỉ', icon: MapPin },
    { id: 'wishlist', label: isEn ? 'Favorites' : 'Yêu thích', icon: Heart },
    { id: 'loyalty', label: isEn ? 'Loyalty Log' : 'Điểm Loyalty', icon: Coins },
    { id: 'privacy', label: isEn ? 'Privacy Hub' : 'Quyền riêng tư', icon: ShieldAlert },
  ];

  return (
    <main className="min-h-screen pt-[72px] bg-paper text-ink-primary">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        {checking ? (
          <div className="py-16 text-center space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-accent-botanical mx-auto" />
            <p className="text-sm text-ink-muted">
              {isEn ? 'Checking account session...' : 'Đang kiểm tra tài khoản thành viên...'}
            </p>
          </div>
        ) : customer ? (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b terroir-rule pb-5">
              <div>
                <div className="text-xs font-mono uppercase tracking-widest text-accent-earth font-bold mb-1">
                  {isEn ? 'CẨM CÙ HOUSE MEMBER' : 'THẺ THÀNH VIÊN CẨM CÙ HOUSE'}
                </div>
                <h1 className="font-serif text-3xl sm:text-4xl font-bold">{customer.fullName}</h1>
                <p className="text-sm text-ink-muted font-mono mt-1">
                  {[customer.phone, customer.email].filter(Boolean).join(' · ')}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="px-4 py-2.5 rounded-xl bg-moss-soft border terroir-rule text-sm font-semibold inline-flex items-center gap-2 hover:text-accent-earth self-start sm:self-auto"
              >
                <LogOut className="w-4 h-4" />
                <span>{isEn ? 'Sign Out' : 'Đăng xuất'}</span>
              </button>
            </div>

            {/* Loyalty Member Card — Hardcoded deep forest bg-[#1B2F24] & cream text-[#FAF6EE] for >10:1 contrast in BOTH Light & Dark modes */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 p-6 rounded-2xl bg-[#1B2F24] text-[#FAF6EE] border border-[#2F4D3C] shadow-md flex flex-col justify-between gap-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-mono uppercase tracking-wider text-[#86EFAC] font-semibold">
                      {isEn ? 'LOYALTY TIER' : 'HẠNG THÀNH VIÊN'}
                    </div>
                    <div className="font-serif text-2xl font-bold mt-1 text-[#FAF6EE]">
                      {getCustomerSegmentLabel(customer.segment, isEn)}
                    </div>
                  </div>
                  <div className="px-3 py-1.5 rounded-lg bg-white/15 text-[#FAF6EE] font-mono text-xs uppercase tracking-wider inline-flex items-center gap-1.5">
                    <QrCode className="w-4 h-4 text-[#86EFAC]" />
                    <span>CCH-{String(customer.id).slice(-6).toUpperCase()}</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/20">
                  <div>
                    <div className="text-xs font-mono uppercase text-[#D5E3D9]">
                      {isEn ? 'Points' : 'Điểm tích lũy'}
                    </div>
                    <div className="text-2xl font-mono font-bold text-[#86EFAC]">
                      {customer.loyaltyPoints ?? 0}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-mono uppercase text-[#D5E3D9]">
                      {isEn ? 'Orders' : 'Số đơn'}
                    </div>
                    <div className="text-2xl font-mono font-bold text-[#FAF6EE]">
                      {customer.orderCount ?? 0}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-mono uppercase text-[#D5E3D9]">
                      {isEn ? 'Spent' : 'Tổng chi'}
                    </div>
                    <div className="text-xl font-mono font-bold text-[#FAF6EE]">
                      {Number(customer.totalSpent ?? 0).toLocaleString('vi-VN')}₫
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-white dark:bg-forest-900 border terroir-rule flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <Award className="w-6 h-6 text-accent-earth" />
                  <h2 className="font-serif text-lg font-bold">
                    {isEn ? 'Quick Actions' : 'Tiện Ích Thành Viên'}
                  </h2>
                  <p className="text-sm text-ink-muted">
                    {isEn
                      ? 'Present your member code at our Gia Nghia counter or link your phone number when ordering.'
                      : 'Đọc số điện thoại hoặc mã thành viên khi thưởng thức tại quầy bên suối để tích điểm tự động.'}
                  </p>
                </div>
                <div className="space-y-2">
                  <Link
                    href={menuHref}
                    className="w-full py-2.5 px-4 rounded-xl bg-accent-botanical text-white text-sm font-semibold text-center block hover:opacity-95"
                  >
                    {isEn ? 'Explore Menu' : 'Xem Thực Đơn'}
                  </Link>
                  {commerceEnabled && (
                    <Link
                      href={checkoutHref}
                      className="w-full py-2.5 px-4 rounded-xl bg-moss-soft border terroir-rule text-ink-primary text-sm font-semibold text-center block hover:border-accent-botanical"
                    >
                      {isEn ? 'Go to Checkout' : 'Đi tới Giỏ hàng & Thanh toán'}
                    </Link>
                  )}
                </div>
              </div>
            </div>

            {/* Portal Section Navigation */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 border-b terroir-rule">
              {portalTabs.map((tab) => {
                const Icon = tab.icon;
                const active = portalTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPortalTab(tab.id)}
                    className={`mb-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap inline-flex items-center gap-2 transition-colors ${
                      active
                        ? 'bg-accent-botanical text-white'
                        : 'bg-white dark:bg-forest-900 border terroir-rule text-ink-muted hover:text-ink-primary'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab 1: Orders & Shipments */}
            {portalTab === 'orders' && (
              <div className="bg-white dark:bg-forest-900 p-6 rounded-2xl border terroir-rule space-y-4">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-accent-botanical" />
                  <h2 className="font-serif text-xl font-bold">
                    {isEn ? 'Order & Shipment History' : 'Lịch Sử Đơn Hàng & Vận Đơn'}
                  </h2>
                </div>
                {!customer.orders || customer.orders.length === 0 ? (
                  <p className="text-sm text-ink-muted py-4">
                    {isEn ? 'No orders placed yet.' : 'Chưa có đơn hàng nào.'}
                  </p>
                ) : (
                  <div className="divide-y terroir-rule">
                    {customer.orders.map((ord: any) => {
                      const orderBadge = getOrderStatusBadge(ord.orderStatus, isEn);
                      const paymentBadge = getPaymentStatusBadge(ord.paymentStatus, isEn);
                      return (
                        <div key={ord.id} className="py-4 space-y-2.5">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <div className="font-mono font-bold text-accent-botanical">
                                {ord.orderCode}
                              </div>
                              <div className="text-sm text-ink-muted">
                                {(ord.items || [])
                                  .map(
                                    (i: any) =>
                                      `${i.quantity}× ${isEn && i.itemNameEn ? i.itemNameEn : i.itemNameVi}`
                                  )
                                  .join(', ')}
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`px-2.5 py-1 rounded-full border text-xs font-sans font-bold ${orderBadge.className}`}
                              >
                                {orderBadge.label}
                              </span>
                              <span
                                className={`px-2.5 py-1 rounded-full border text-xs font-sans font-bold ${paymentBadge.className}`}
                              >
                                {paymentBadge.label}
                              </span>
                              <span className="font-mono font-bold text-base">
                                {Number(ord.totalAmount).toLocaleString('vi-VN')}₫
                              </span>
                            </div>
                          </div>

                          {Array.isArray(ord.shipments) && ord.shipments.length > 0 && (
                            <div className="pl-3 border-l-2 border-accent-botanical/40 space-y-1.5">
                              {ord.shipments.map((sh: any) => {
                                const shipBadge = getShipmentStatusBadge(sh.status, isEn);
                                return (
                                  <div
                                    key={sh.id}
                                    className="text-sm text-ink-muted flex flex-wrap items-center gap-2"
                                  >
                                    <Truck className="w-3.5 h-3.5 text-accent-botanical shrink-0" />
                                    <span className="font-semibold text-ink-primary">
                                      {sh.carrier}
                                    </span>
                                    {sh.trackingCode && (
                                      <span className="font-mono">({sh.trackingCode})</span>
                                    )}
                                    <span
                                      className={`px-2.5 py-0.5 rounded-full border text-xs font-sans font-bold ${shipBadge.className}`}
                                    >
                                      {shipBadge.label}
                                    </span>
                                    {sh.note && <span>· {sh.note}</span>}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Saved Addresses CRUD */}
            {portalTab === 'addresses' && (
              <div className="bg-white dark:bg-forest-900 p-6 rounded-2xl border terroir-rule space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-accent-botanical" />
                    <h2 className="font-serif text-xl font-bold">
                      {isEn ? 'Saved Delivery Addresses' : 'Sổ Địa Chỉ Giao Hàng'}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={openNewAddressForm}
                    className="px-4 py-2 rounded-xl bg-accent-botanical text-white text-sm font-semibold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isEn ? 'Add Address' : 'Thêm địa chỉ'}</span>
                  </button>
                </div>

                {addrFormOpen && (
                  <form
                    onSubmit={handleSaveAddress}
                    className="p-5 rounded-xl bg-moss-soft/70 border terroir-rule space-y-4"
                  >
                    <h3 className="font-serif text-lg font-bold">
                      {editingAddrId
                        ? isEn
                          ? 'Edit Address'
                          : 'Chỉnh Sửa Địa Chỉ'
                        : isEn
                        ? 'New Delivery Address'
                        : 'Thêm Địa Chỉ Mới'}
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label htmlFor="addr-label" className="block text-sm font-medium mb-1">
                          {isEn ? 'Label *' : 'Nhãn (vd: Nhà riêng) *'}
                        </label>
                        <input
                          id="addr-label"
                          name="label"
                          type="text"
                          required
                          value={addrLabel}
                          onChange={(e) => setAddrLabel(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="addr-recipient" className="block text-sm font-medium mb-1">
                          {isEn ? 'Recipient Name *' : 'Người nhận *'}
                        </label>
                        <input
                          id="addr-recipient"
                          name="recipientName"
                          type="text"
                          required
                          value={addrRecipient}
                          onChange={(e) => setAddrRecipient(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="addr-phone" className="block text-sm font-medium mb-1">
                          {isEn ? 'Phone Number *' : 'Số điện thoại *'}
                        </label>
                        <input
                          id="addr-phone"
                          name="phone"
                          type="tel"
                          required
                          value={addrPhone}
                          onChange={(e) => setAddrPhone(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label htmlFor="addr-line" className="block text-sm font-medium mb-1">
                          {isEn ? 'Street / House No. *' : 'Số nhà, đường *'}
                        </label>
                        <input
                          id="addr-line"
                          name="addressLine"
                          type="text"
                          required
                          value={addrLine}
                          onChange={(e) => setAddrLine(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="addr-ward" className="block text-sm font-medium mb-1">
                          {isEn ? 'Ward / District *' : 'Phường / Xã *'}
                        </label>
                        <input
                          id="addr-ward"
                          name="wardDistrict"
                          type="text"
                          required
                          value={addrWard}
                          onChange={(e) => setAddrWard(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="addr-province" className="block text-sm font-medium mb-1">
                          {isEn ? 'City / Province *' : 'Tỉnh / Thành phố *'}
                        </label>
                        <input
                          id="addr-province"
                          name="provinceCity"
                          type="text"
                          required
                          value={addrProvince}
                          onChange={(e) => setAddrProvince(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="addr-note" className="block text-sm font-medium mb-1">
                        {isEn ? 'Delivery Note (optional)' : 'Ghi chú chỉ đường (không bắt buộc)'}
                      </label>
                      <input
                        id="addr-note"
                        name="note"
                        type="text"
                        value={addrNote}
                        onChange={(e) => setAddrNote(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                      />
                    </div>

                    <label
                      htmlFor="addr-default"
                      className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer"
                    >
                      <input
                        id="addr-default"
                        name="isDefault"
                        type="checkbox"
                        checked={addrDefault}
                        onChange={(e) => setAddrDefault(e.target.checked)}
                        className="accent-accent-botanical w-4 h-4"
                      />
                      <span>{isEn ? 'Set as default address' : 'Đặt làm địa chỉ mặc định'}</span>
                    </label>

                    {addrFeedback && (
                      <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-200 text-sm">
                        {addrFeedback}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="submit"
                        disabled={addrBusy}
                        className="px-5 py-2.5 rounded-xl bg-accent-botanical text-white text-sm font-semibold inline-flex items-center gap-2"
                      >
                        {addrBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                        <span>{isEn ? 'Save Address' : 'Lưu địa chỉ'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setAddrFormOpen(false)}
                        className="px-4 py-2.5 rounded-xl bg-paper border terroir-rule text-sm font-semibold"
                      >
                        {isEn ? 'Cancel' : 'Hủy'}
                      </button>
                    </div>
                  </form>
                )}

                {addressesLoading ? (
                  <p className="text-sm text-ink-muted py-4">
                    {isEn ? 'Loading addresses...' : 'Đang tải sổ địa chỉ...'}
                  </p>
                ) : addresses.length === 0 ? (
                  <p className="text-sm text-ink-muted py-4">
                    {isEn ? 'No saved addresses yet.' : 'Bạn chưa lưu địa chỉ giao hàng nào.'}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {addresses.map((addr) => (
                      <div
                        key={addr.id}
                        className="p-4 rounded-xl bg-paper border terroir-rule flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-mono uppercase px-2 py-0.5 rounded bg-moss-soft border terroir-rule font-bold text-accent-botanical">
                              {addr.label}
                            </span>
                            {addr.isDefault && (
                              <span className="text-xs font-mono uppercase px-2 py-0.5 rounded bg-accent-botanical text-white font-bold inline-flex items-center gap-1">
                                <Check className="w-3 h-3" />
                                <span>{isEn ? 'Default' : 'Mặc định'}</span>
                              </span>
                            )}
                          </div>
                          <div className="font-semibold text-base text-ink-primary">
                            {addr.recipientName} · <span className="font-mono">{addr.phone}</span>
                          </div>
                          <p className="text-sm text-ink-muted">
                            {addr.addressLine}, {addr.wardDistrict}, {addr.provinceCity}
                          </p>
                          {addr.note && <p className="text-sm text-ink-muted italic">{addr.note}</p>}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t terroir-rule">
                          {!addr.isDefault && (
                            <button
                              type="button"
                              disabled={addrBusy}
                              onClick={() => handleSetDefaultAddress(addr.id)}
                              className="text-sm font-semibold text-accent-botanical hover:underline"
                            >
                              {isEn ? 'Set default' : 'Đặt mặc định'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditAddressForm(addr)}
                            className="inline-flex items-center gap-1 text-sm font-medium text-ink-primary hover:text-accent-botanical ml-auto"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>{isEn ? 'Edit' : 'Sửa'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={addrBusy}
                            onClick={() => handleDeleteAddress(addr.id)}
                            aria-label={isEn ? 'Delete address' : 'Xóa địa chỉ'}
                            className="inline-flex items-center gap-1 text-sm font-medium text-red-600 dark:text-red-400 hover:underline"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{isEn ? 'Delete' : 'Xóa'}</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Wishlist (Zero image tags) */}
            {portalTab === 'wishlist' && (
              <div className="bg-white dark:bg-forest-900 p-6 rounded-2xl border terroir-rule space-y-4">
                <div className="flex items-center gap-2">
                  <Heart className="w-5 h-5 text-accent-earth" />
                  <h2 className="font-serif text-xl font-bold">
                    {isEn ? 'Favorite Menu Items' : 'Món Yêu Thích (Thuần Chữ)'}
                  </h2>
                </div>

                {wishlistFeedback && (
                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-200 text-sm">
                    {wishlistFeedback}
                  </div>
                )}

                {wishlistLoading ? (
                  <p className="text-sm text-ink-muted py-4">
                    {isEn ? 'Loading favorites...' : 'Đang tải danh sách yêu thích...'}
                  </p>
                ) : wishlist.length === 0 ? (
                  <div className="py-6 space-y-3">
                    <p className="text-sm text-ink-muted">
                      {isEn
                        ? 'You have not saved any favorite drinks or dishes yet.'
                        : 'Bạn chưa lưu món yêu thích nào.'}
                    </p>
                    <Link
                      href={menuHref}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-accent-botanical text-white text-sm font-semibold"
                    >
                      {isEn ? 'Browse 67 Menu Items' : 'Khám phá Thực đơn 67 món'}
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {wishlist.map((entry) => {
                      const itemTitle = entry.item
                        ? isEn && entry.item.nameEn
                          ? entry.item.nameEn
                          : entry.item.vietnameseTitle ||
                            entry.item.nameVi ||
                            entry.item.name ||
                            entry.menuItemId
                        : entry.menuItemId;
                      const price = entry.item
                        ? entry.item.salePriceVnd && entry.item.salePriceVnd < entry.item.priceVnd
                          ? entry.item.salePriceVnd
                          : entry.item.priceVnd
                        : null;
                      const canOrder =
                        commerceEnabled && entry.item && entry.item.isAvailable !== false;
                      const justAdded = addedWishlistId === entry.menuItemId;

                      return (
                        <div
                          key={entry.id}
                          className="p-4 rounded-xl bg-paper border terroir-rule flex flex-col justify-between gap-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1 space-y-1">
                              <Link
                                href={
                                  isEn
                                    ? `/en/menu/${encodeURIComponent(entry.menuItemId)}`
                                    : `/thuc-don/${encodeURIComponent(entry.menuItemId)}`
                                }
                                className="font-serif font-bold text-base text-ink-primary hover:text-accent-botanical block truncate"
                              >
                                {itemTitle}
                              </Link>
                              <div className="flex items-center gap-2">
                                {price !== null && (
                                  <span className="font-mono text-sm font-semibold text-accent-botanical">
                                    {price.toLocaleString('vi-VN')}₫
                                  </span>
                                )}
                                {entry.item && entry.item.isAvailable === false && (
                                  <span className="text-xs font-mono uppercase px-2 py-0.5 rounded bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-200 font-bold">
                                    {isEn ? 'Sold Out' : 'Tạm hết'}
                                  </span>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveWishlist(entry.menuItemId)}
                              aria-label={isEn ? 'Remove from favorites' : 'Bỏ khỏi yêu thích'}
                              className="p-2 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          {canOrder && (
                            <div className="pt-2 border-t terroir-rule flex items-center justify-between gap-2">
                              <Link
                                href={
                                  isEn
                                    ? `/en/menu/${encodeURIComponent(entry.menuItemId)}`
                                    : `/thuc-don/${encodeURIComponent(entry.menuItemId)}`
                                }
                                className="text-sm font-medium text-accent-earth hover:underline"
                              >
                                {isEn ? 'Details →' : 'Chi tiết →'}
                              </Link>
                              <button
                                type="button"
                                onClick={() => handleQuickAddWishlistItem(entry)}
                                className="px-3.5 py-1.5 rounded-lg bg-accent-botanical text-white text-sm font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity"
                              >
                                {justAdded ? (
                                  <Check className="w-3.5 h-3.5" />
                                ) : (
                                  <ShoppingBag className="w-3.5 h-3.5" />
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
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Tab 4: Loyalty Points History */}
            {portalTab === 'loyalty' && (
              <div className="bg-white dark:bg-forest-900 p-6 rounded-2xl border terroir-rule space-y-4">
                <div className="flex items-center gap-2">
                  <Coins className="w-5 h-5 text-accent-botanical" />
                  <h2 className="font-serif text-xl font-bold">
                    {isEn ? 'Loyalty Points History' : 'Lịch Sử Điểm Thành Viên'}
                  </h2>
                </div>

                {!customer.loyaltyLogs || customer.loyaltyLogs.length === 0 ? (
                  <p className="text-sm text-ink-muted py-4">
                    {isEn
                      ? 'No loyalty point transactions yet.'
                      : 'Chưa có giao dịch tích/đổi điểm nào.'}
                  </p>
                ) : (
                  <div className="divide-y terroir-rule">
                    {customer.loyaltyLogs.map((log: any) => {
                      const typeBadge = getLoyaltyLogTypeBadge(log.type, isEn);
                      return (
                        <div key={log.id} className="py-3.5 flex items-center justify-between gap-4">
                          <div className="space-y-0.5">
                            <div className="font-medium text-sm text-ink-primary">{log.reason}</div>
                            <div className="text-sm text-ink-muted font-mono">
                              {new Date(log.createdAt).toLocaleDateString(
                                isEn ? 'en-US' : 'vi-VN'
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2.5 shrink-0">
                            <span
                              className={`text-xs font-sans font-bold px-2.5 py-0.5 rounded-full border ${typeBadge.className}`}
                            >
                              {typeBadge.label}
                            </span>
                            <span
                              className={`font-mono text-base font-bold ${
                                log.points >= 0 ? 'text-accent-botanical' : 'text-accent-earth'
                              }`}
                            >
                              {log.points >= 0 ? `+${log.points}` : log.points}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Tab 5: Privacy Hub (Nghị định 13/2023/NĐ-CP) */}
            {portalTab === 'privacy' && (
              <div className="bg-white dark:bg-forest-900 p-6 rounded-2xl border terroir-rule space-y-5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-accent-botanical" />
                  <h2 className="font-serif text-xl font-bold">
                    {isEn
                      ? 'Personal Data & Privacy Hub (Decree 13/2023)'
                      : 'Trung Tâm Quyền Riêng Tư (NĐ 13/2023)'}
                  </h2>
                </div>

                <p className="text-sm text-ink-muted leading-relaxed">
                  {isEn
                    ? 'Under Vietnam Personal Data Protection Decree 13/2023/ND-CP, you can export a copy of your stored personal data (profile, addresses, favorites, orders, loyalty logs) or permanently anonymize your account.'
                    : 'Theo Nghị định 13/2023/NĐ-CP về Bảo vệ dữ liệu cá nhân, bạn có quyền tải xuống bản sao dữ liệu cá nhân (hồ sơ, sổ địa chỉ, yêu thích, đơn hàng, điểm thưởng) hoặc yêu cầu xóa/ẩn danh tài khoản.'}
                </p>

                {privacyFeedback && (
                  <div className="p-3.5 rounded-xl bg-moss-soft border terroir-rule text-sm font-medium text-ink-primary">
                    {privacyFeedback}
                  </div>
                )}

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={privacyBusy}
                    onClick={handleExportPersonalData}
                    className="px-5 py-3 rounded-xl bg-accent-botanical text-white text-sm font-semibold inline-flex items-center gap-2 hover:opacity-95"
                  >
                    {privacyBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                    <span>
                      {isEn ? 'Download Personal Data (JSON)' : 'Tải dữ liệu cá nhân (JSON)'}
                    </span>
                  </button>

                  {!confirmDeleteOpen && (
                    <button
                      type="button"
                      disabled={privacyBusy}
                      onClick={() => setConfirmDeleteOpen(true)}
                      className="px-5 py-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-200 text-sm font-semibold inline-flex items-center gap-2"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>{isEn ? 'Delete / Anonymize Account' : 'Xóa / Ẩn danh tài khoản'}</span>
                    </button>
                  )}
                </div>

                {confirmDeleteOpen && (
                  <div className="p-5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 space-y-3">
                    <p className="text-sm font-semibold text-red-800 dark:text-red-200">
                      {isEn
                        ? 'Are you sure? This will remove your saved addresses & wishlist, anonymize your profile/order contact info, and sign you out permanently.'
                        : 'Bạn chắc chắn muốn xóa & ẩn danh tài khoản? Thao tác này sẽ xóa sổ địa chỉ, món yêu thích, ẩn danh thông tin liên hệ và đăng xuất ngay lập tức.'}
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        disabled={privacyBusy}
                        onClick={handleAnonymizeAccount}
                        className="px-4 py-2.5 rounded-xl bg-red-700 text-white text-sm font-bold inline-flex items-center gap-2"
                      >
                        {privacyBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                        <span>
                          {isEn ? 'Confirm Anonymize & Sign Out' : 'Xác nhận ẩn danh & Đăng xuất'}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={privacyBusy}
                        onClick={() => setConfirmDeleteOpen(false)}
                        className="px-4 py-2.5 rounded-xl bg-paper border terroir-rule text-sm font-semibold"
                      >
                        {isEn ? 'Cancel' : 'Hủy'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="max-w-md mx-auto bg-white dark:bg-forest-900 p-6 sm:p-8 rounded-2xl border terroir-rule shadow-subtle space-y-6">
            <div className="text-center space-y-2">
              <div className="text-xs font-mono uppercase tracking-widest text-accent-earth font-bold">
                CẨM CÙ HOUSE • {isEn ? 'CUSTOMER PORTAL' : 'THÀNH VIÊN'}
              </div>
              <h1 className="font-serif text-3xl font-bold">
                {isEn ? 'Customer Account' : 'Tài Khoản Khách Hàng'}
              </h1>
            </div>

            {!dbConnected && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-sm">
                {isEn
                  ? 'Database not connected — sign-in is temporarily unavailable.'
                  : 'Chưa kết nối cơ sở dữ liệu — tạm thời chưa thể đăng nhập.'}
              </div>
            )}

            <div className="grid grid-cols-2 rounded-xl bg-moss-soft p-1 border terroir-rule">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login');
                  setError('');
                }}
                className={`py-2 rounded-lg text-sm font-semibold transition-colors ${
                  authTab === 'login' ? 'bg-accent-botanical text-white' : 'text-ink-muted'
                }`}
              >
                {isEn ? 'Sign In' : 'Đăng nhập'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('register');
                  setError('');
                }}
                className={`py-2 rounded-lg text-sm font-semibold transition-colors ${
                  authTab === 'register' ? 'bg-accent-botanical text-white' : 'text-ink-muted'
                }`}
              >
                {isEn ? 'Register' : 'Đăng ký'}
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-200 text-sm">
                {error}
              </div>
            )}

            {authTab === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label
                    htmlFor="customer-login-identifier"
                    className="block text-sm font-medium mb-1"
                  >
                    {isEn ? 'Email or Phone *' : 'Email hoặc Số điện thoại *'}
                  </label>
                  <input
                    id="customer-login-identifier"
                    name="identifier"
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={isEn ? 'email@example.com or 038...' : 'email@... hoặc 038...'}
                    className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="customer-login-password"
                    className="block text-sm font-medium mb-1"
                  >
                    {isEn ? 'Password *' : 'Mật khẩu *'}
                  </label>
                  <input
                    id="customer-login-password"
                    name="password"
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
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
                <button
                  type="submit"
                  disabled={submitting || !dbConnected}
                  className="w-full py-3 rounded-xl bg-accent-botanical text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isEn ? 'Sign In' : 'Đăng nhập'}</span>
                </button>
                <div className="flex items-center justify-center gap-2 text-sm text-ink-muted pt-1">
                  <ShieldCheck className="w-4 h-4 text-accent-botanical shrink-0" />
                  <span>
                    {isEn
                      ? 'Form protected against spam · Zero third-party ads'
                      : 'Biểu mẫu được bảo vệ chống spam · Không quảng cáo bên thứ ba'}
                  </span>
                </div>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label
                    htmlFor="customer-reg-fullname"
                    className="block text-sm font-medium mb-1"
                  >
                    {isEn ? 'Full Name *' : 'Họ và tên *'}
                  </label>
                  <input
                    id="customer-reg-fullname"
                    name="fullName"
                    type="text"
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="customer-reg-phone" className="block text-sm font-medium mb-1">
                    {isEn ? 'Phone Number' : 'Số điện thoại'}
                  </label>
                  <input
                    id="customer-reg-phone"
                    name="phone"
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="customer-reg-email" className="block text-sm font-medium mb-1">
                    Email
                  </label>
                  <input
                    id="customer-reg-email"
                    name="email"
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="customer-reg-password"
                    className="block text-sm font-medium mb-1"
                  >
                    {isEn ? 'Password (min 6 characters) *' : 'Mật khẩu (tối thiểu 6 ký tự) *'}
                  </label>
                  <input
                    id="customer-reg-password"
                    name="password"
                    type="password"
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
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
                <button
                  type="submit"
                  disabled={submitting || !dbConnected}
                  className="w-full py-3 rounded-xl bg-accent-botanical text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isEn ? 'Create Account' : 'Tạo Tài Khoản'}</span>
                </button>
                <div className="flex items-center justify-center gap-2 text-sm text-ink-muted pt-1">
                  <ShieldCheck className="w-4 h-4 text-accent-botanical shrink-0" />
                  <span>
                    {isEn
                      ? 'Form protected against spam · Zero third-party ads'
                      : 'Biểu mẫu được bảo vệ chống spam · Không quảng cáo bên thứ ba'}
                  </span>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
      <FooterSection />
    </main>
  );
}
