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
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import FooterSection from '@/components/home/FooterSection';

export default function CustomerPortalPage() {
  const { data, language } = useApp();
  const isEn = language === 'en';
  const enableCustomerPortal = Boolean(
    data.commerceSettings?.enableCustomerPortal ?? data.settings?.enableCustomerPortal ?? false
  );

  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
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
        setCustomer(json.authenticated ? json.data : null);
      } else {
        setCustomer(null);
      }
    } catch {
      setDbConnected(false);
      setCustomer(null);
    } finally {
      setChecking(false);
    }
  }, [enableCustomerPortal]);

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
    }
  };

  if (!enableCustomerPortal) {
    return (
      <main className="min-h-screen pt-[72px] bg-paper text-ink-primary">
        <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-6">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-moss-soft border border-forest-200 flex items-center justify-center">
            <UserCheck className="w-7 h-7 text-accent-botanical" />
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold">
            {isEn ? 'Customer Portal Paused' : 'Cổng Tài Khoản Khách Hàng Đang Tạm Ẩn'}
          </h1>
          <p className="text-[15px] text-ink-muted leading-relaxed">
            {isEn
              ? 'Customer accounts are currently disabled in Showcase Mode. Please explore our 67-item botanical menu or call our hotline directly.'
              : 'Hiện website đang vận hành ở chế độ Giới thiệu (Giai đoạn 1) nên tính năng Tài khoản khách hàng đang được tạm ẩn. Quý khách vui lòng xem Thực đơn 67 món hoặc gọi trực tiếp Hotline.'}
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
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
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

            {/* Loyalty Member Card */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 p-6 rounded-2xl bg-forest-800 text-paper border border-forest-700 flex flex-col justify-between gap-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-mono uppercase tracking-wider text-emerald-300">
                      {isEn ? 'LOYALTY TIER' : 'HẠNG THÀNH VIÊN'}
                    </div>
                    <div className="font-serif text-2xl font-bold mt-1">{customer.segment || 'NEW'}</div>
                  </div>
                  <div className="px-3 py-1.5 rounded-lg bg-white/10 font-mono text-xs uppercase tracking-wider inline-flex items-center gap-1.5">
                    <QrCode className="w-4 h-4 text-emerald-300" />
                    <span>CCH-{String(customer.id).slice(-6).toUpperCase()}</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/15">
                  <div>
                    <div className="text-xs font-mono uppercase text-forest-200">
                      {isEn ? 'Points' : 'Điểm tích lũy'}
                    </div>
                    <div className="text-2xl font-mono font-bold text-emerald-300">
                      {customer.loyaltyPoints ?? 0}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-mono uppercase text-forest-200">
                      {isEn ? 'Orders' : 'Số đơn'}
                    </div>
                    <div className="text-2xl font-mono font-bold">{customer.orderCount ?? 0}</div>
                  </div>
                  <div>
                    <div className="text-xs font-mono uppercase text-forest-200">
                      {isEn ? 'Spent' : 'Tổng chi'}
                    </div>
                    <div className="text-xl font-mono font-bold">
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
                <Link
                  href={isEn ? '/en/menu' : '/thuc-don'}
                  className="w-full py-2.5 px-4 rounded-xl bg-accent-botanical text-white text-sm font-semibold text-center"
                >
                  {isEn ? 'Explore Menu' : 'Xem Thực Đơn'}
                </Link>
              </div>
            </div>

            {/* Order History */}
            <div className="bg-white dark:bg-forest-900 p-6 rounded-2xl border terroir-rule space-y-4">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-accent-botanical" />
                <h2 className="font-serif text-xl font-bold">
                  {isEn ? 'Recent Orders' : 'Lịch Sử Đơn Hàng'}
                </h2>
              </div>
              {!customer.orders || customer.orders.length === 0 ? (
                <p className="text-sm text-ink-muted py-4">
                  {isEn ? 'No orders placed yet.' : 'Chưa có đơn hàng nào.'}
                </p>
              ) : (
                <div className="divide-y terroir-rule">
                  {customer.orders.map((ord: any) => (
                    <div key={ord.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="font-mono font-bold text-accent-botanical">{ord.orderCode}</div>
                        <div className="text-sm text-ink-muted">
                          {(ord.items || [])
                            .map((i: any) => `${i.quantity}× ${isEn && i.itemNameEn ? i.itemNameEn : i.itemNameVi}`)
                            .join(', ')}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="px-2.5 py-1 rounded bg-moss-soft border terroir-rule text-xs font-mono uppercase">
                          {ord.orderStatus}
                        </span>
                        <span className="font-mono font-bold">
                          {Number(ord.totalAmount).toLocaleString('vi-VN')}₫
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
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
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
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
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                {error}
              </div>
            )}

            {authTab === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {isEn ? 'Email or Phone *' : 'Email hoặc Số điện thoại *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={isEn ? 'email@example.com or 038...' : 'email@... hoặc 038...'}
                    className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {isEn ? 'Password *' : 'Mật khẩu *'}
                  </label>
                  <input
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
                  <label className="block text-sm font-medium mb-1">
                    {isEn ? 'Full Name *' : 'Họ và tên *'}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {isEn ? 'Phone Number' : 'Số điện thoại'}
                  </label>
                  <input
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Email</label>
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border terroir-rule bg-paper text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {isEn ? 'Password (min 6 characters) *' : 'Mật khẩu (tối thiểu 6 ký tự) *'}
                  </label>
                  <input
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
