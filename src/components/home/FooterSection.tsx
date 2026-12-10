'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  MapPin,
  Phone,
  Mail,
  Compass,
  ExternalLink,
  ShieldCheck,
  ArrowUp,
  ShoppingBag,
  PackageSearch,
  User,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';

export default function FooterSection() {
  const pathname = usePathname();
  const { data, language, content, comments, cartCount, openCart } = useApp();

  const approvedComments = React.useMemo(
    () => (comments || []).filter((c) => c.status === 'APPROVED'),
    [comments]
  );
  const approvedCount = approvedComments.length;
  const recommendedCount = approvedComments.filter((c) => (c.rating ?? 5) >= 4).length;
  const recommendedPercent =
    approvedCount > 0 ? Math.round((recommendedCount / approvedCount) * 100) : 0;

  const [isAdminHost, setIsAdminHost] = React.useState(false);

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const isAdm =
        window.location.hostname.startsWith('admin.') ||
        window.location.hostname === 'admin.camcuhouse.online' ||
        window.location.host.startsWith('admin.');
      if (isAdm) {
        setIsAdminHost(true);
      }
    }
  }, []);

  if (pathname?.startsWith('/admin') || isAdminHost) {
    return null;
  }

  const s = data.settings;
  const isEn = language === 'en';
  const commerceEnabled = Boolean(
    data.commerceSettings?.commerceEnabled ?? data.settings?.commerceEnabled ?? false
  );
  const enableCustomerPortal = Boolean(
    data.commerceSettings?.enableCustomerPortal ?? data.settings?.enableCustomerPortal ?? false
  );

  const tagline = isEn && s.taglineEn ? s.taglineEn : s.tagline;
  const address = isEn && s.addressEn ? s.addressEn : s.address;
  const monThuHours = isEn && s.hours.monThuEn ? s.hours.monThuEn : s.hours.monThu;
  const friSunHours = isEn && s.hours.friSunEn ? s.hours.friSunEn : s.hours.friSun;
  const legalPrefix = isEn ? '/en/phap-ly' : '/phap-ly';
  const checkoutHref = isEn ? '/en/checkout' : '/thanh-toan';
  const accountHref = isEn ? '/en/account' : '/tai-khoan';

  const scrollToTop = () => {
    if (typeof window === 'undefined') return;
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  };

  return (
    <footer
      id="contact-section"
      className="bg-[#1A241E] text-[#EBF0EC] pt-16 sm:pt-20 pb-24 lg:pb-12 relative z-10 border-t border-forest-800"
    >
      {/* Flatsome-inspired circular Back-to-Top Medallion Button */}
      <button
        type="button"
        onClick={scrollToTop}
        aria-label={isEn ? 'Back to top' : 'Về đầu trang'}
        title={isEn ? 'Back to top' : 'Về đầu trang'}
        className="absolute -top-5 right-6 sm:right-10 w-11 h-11 rounded-full bg-[#233B2D] hover:bg-emerald-700 text-[#FAF6EE] border border-emerald-400/50 shadow-elevated flex items-center justify-center transition-transform duration-200 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
      >
        <ArrowUp className="w-5 h-5" />
      </button>

      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Main Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8 pb-14 border-b border-white/15">
          {/* Brand Info (3 cols when commerce ON, 4 cols when OFF) */}
          <div className={`${commerceEnabled ? 'lg:col-span-3' : 'lg:col-span-4'} space-y-4`}>
            <Link href={isEn ? '/en' : '/'} className="inline-flex items-center gap-3 group">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/camcu-logo.png"
                alt="Cẩm Cù House"
                className="h-12 w-12 object-contain shrink-0 transition-transform duration-200 group-hover:scale-105"
              />
              <span className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-white leading-none">
                CẨM CÙ <span className="font-normal italic text-emerald-300">HOUSE</span>
              </span>
            </Link>
            <p className="text-sm text-[#D8E2DB] leading-relaxed font-serif italic max-w-sm">
              &ldquo;{tagline}&rdquo;
            </p>
            {/* Real verified social proof badge: cleanly hidden if approved review count === 0 */}
            {approvedCount > 0 && (
              <div className="inline-flex items-center gap-1.5 p-3 bg-white/5 rounded-xl border border-white/15 text-sm font-sans text-emerald-300">
                <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>
                  {isEn
                    ? `${recommendedPercent}% Recommended (${recommendedCount}/${approvedCount} Verified Reviews)`
                    : `${recommendedPercent}% Đề xuất (${recommendedCount}/${approvedCount} Đánh giá thực khách)`}
                </span>
              </div>
            )}

            {/* Social ecosystem: Facebook, TikTok, YouTube */}
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {s.links?.facebook && (
                <a
                  href={s.links.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-[#EBF0EC] rounded-lg text-sm font-sans transition-colors"
                >
                  Facebook
                </a>
              )}
              {s.links?.tiktok && (
                <a
                  href={s.links.tiktok}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-[#EBF0EC] rounded-lg text-sm font-sans transition-colors"
                >
                  TikTok
                </a>
              )}
              {s.links?.youtube && (
                <a
                  href={s.links.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-[#EBF0EC] rounded-lg text-sm font-sans transition-colors"
                >
                  YouTube
                </a>
              )}
              {s.enableWhatsApp === true && s.whatsappUrl && (
                <a
                  href={s.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-[#EBF0EC] rounded-lg text-sm font-sans transition-colors"
                >
                  WhatsApp
                </a>
              )}
            </div>
          </div>

          {/* 7 Quick Navigation Corporate Pages (2 cols) */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-xs font-sans uppercase tracking-wider text-emerald-300 font-semibold">
              {isEn ? 'CORPORATE PAGES' : 'TRANG DOANH NGHIỆP'}
            </h2>
            <ul className="space-y-2.5 text-sm font-sans">
              <li>
                <Link
                  href={isEn ? '/en' : '/'}
                  className="text-[#D8E2DB] hover:text-white transition-colors"
                >
                  {isEn ? 'Home' : 'Trang chủ'}
                </Link>
              </li>
              {content?.showPageAbout !== false && (
                <li>
                  <Link
                    href={isEn ? '/en/about' : '/gioi-thieu'}
                    className="text-[#D8E2DB] hover:text-white transition-colors"
                  >
                    {isEn ? 'About Us' : 'Giới thiệu Cẩm Cù'}
                  </Link>
                </li>
              )}
              {content?.showPageSpace !== false && (
                <li>
                  <Link
                    href={isEn ? '/en/space' : '/khong-gian'}
                    className="text-[#D8E2DB] hover:text-white transition-colors"
                  >
                    {isEn ? 'Sanctuary (30 Plates)' : 'Không gian (30 Plates)'}
                  </Link>
                </li>
              )}
              {content?.showPageMenu !== false && (
                <li>
                  <Link
                    href={isEn ? '/en/menu' : '/thuc-don'}
                    className="text-[#D8E2DB] hover:text-white transition-colors"
                  >
                    {isEn ? 'Menu (~67 Items)' : 'Thực đơn (~67 món)'}
                  </Link>
                </li>
              )}
              {content?.showPageReviews !== false && (
                <li>
                  <Link
                    href={isEn ? '/en/reviews' : '/khach-hang'}
                    className="text-[#D8E2DB] hover:text-white transition-colors"
                  >
                    {isEn ? 'Reviews & Stories' : 'Dấu ấn & Đánh giá'}
                  </Link>
                </li>
              )}
              {content?.showPageNews !== false && (
                <li>
                  <Link
                    href={isEn ? '/en/news' : '/su-kien'}
                    className="text-[#D8E2DB] hover:text-white transition-colors"
                  >
                    {isEn ? 'News & FAQ' : 'Tin tức & FAQ'}
                  </Link>
                </li>
              )}
              {content?.showPageContact !== false && (
                <li>
                  <Link
                    href={isEn ? '/en/contact' : '/lien-he'}
                    className="text-[#D8E2DB] hover:text-white transition-colors"
                  >
                    {isEn ? 'Contact & Map' : 'Liên hệ & Chỉ đường'}
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {/* Commerce & Account Quick Link Group (2 cols when commerceEnabled is ON) */}
          {commerceEnabled && (
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-xs font-sans uppercase tracking-wider text-emerald-300 font-semibold">
                {isEn ? 'ORDER & ACCOUNT' : 'MUA HÀNG & TÀI KHOẢN'}
              </h2>
              <ul className="space-y-2.5 text-sm font-sans">
                <li>
                  <button
                    type="button"
                    onClick={openCart}
                    className="inline-flex items-center gap-2 text-[#D8E2DB] hover:text-white transition-colors text-left"
                  >
                    <ShoppingBag className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span>
                      {isEn
                        ? `Order Cart${cartCount > 0 ? ` (${cartCount})` : ''}`
                        : `Giỏ hàng${cartCount > 0 ? ` (${cartCount})` : ''}`}
                    </span>
                  </button>
                </li>
                <li>
                  <Link
                    href={checkoutHref}
                    className="inline-flex items-center gap-2 text-[#D8E2DB] hover:text-white transition-colors"
                  >
                    <ExternalLink className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span>{isEn ? 'Checkout' : 'Thanh toán'}</span>
                  </Link>
                </li>
                <li>
                  <Link
                    href={checkoutHref}
                    className="inline-flex items-center gap-2 text-[#D8E2DB] hover:text-white transition-colors"
                  >
                    <PackageSearch className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span>{isEn ? 'Track Order' : 'Tra cứu đơn hàng'}</span>
                  </Link>
                </li>
                {enableCustomerPortal && (
                  <li>
                    <Link
                      href={accountHref}
                      className="inline-flex items-center gap-2 text-[#D8E2DB] hover:text-white transition-colors"
                    >
                      <User className="w-4 h-4 text-emerald-300 shrink-0" />
                      <span>{isEn ? 'Member Account' : 'Tài khoản thành viên'}</span>
                    </Link>
                  </li>
                )}
              </ul>
            </div>
          )}

          {/* Contact & Hotlines (3 cols) */}
          <div className="lg:col-span-3 space-y-4">
            <h2 className="text-xs font-sans uppercase tracking-wider text-emerald-300 font-semibold">
              {isEn ? 'DIRECT CONTACT' : 'LIÊN HỆ TRỰC TIẾP'}
            </h2>
            <div className="space-y-3 text-sm leading-relaxed text-[#EBF0EC]">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-emerald-300 flex-shrink-0 mt-0.5" />
                <span>{address}</span>
              </div>

              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-emerald-300 flex-shrink-0 mt-0.5" />
                <div className="flex flex-wrap gap-2">
                  {s.hotlines && s.hotlines.length > 0 ? (
                    s.hotlines.map((h: any, idx: number) => {
                      const displayNum =
                        typeof h === 'string' ? h : h?.number || h?.rawNumber || '';
                      const rawNum =
                        typeof h === 'string'
                          ? h.replace(/\s+/g, '')
                          : h?.rawNumber || h?.number?.replace(/\s+/g, '') || '';
                      if (!displayNum) return null;
                      return (
                        <React.Fragment key={rawNum || idx}>
                          {idx > 0 && <span>—</span>}
                          <a
                            href={`tel:${rawNum}`}
                            className="font-mono text-emerald-300 hover:text-white underline font-semibold"
                          >
                            {isEn &&
                            (displayNum.startsWith('038') || displayNum.startsWith('077'))
                              ? displayNum.replace(/^0/, '+84 ')
                              : displayNum}
                          </a>
                        </React.Fragment>
                      );
                    })
                  ) : (
                    <>
                      <a
                        href="tel:0382851688"
                        className="font-mono text-emerald-300 hover:text-white underline font-semibold"
                      >
                        {isEn ? '+84 382 851 688' : '0382 851 688'}
                      </a>
                      <span>—</span>
                      <a
                        href="tel:0774659000"
                        className="font-mono text-emerald-300 hover:text-white underline font-semibold"
                      >
                        {isEn ? '+84 774 659 000' : '0774 659 000'}
                      </a>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-emerald-300 flex-shrink-0 mt-0.5" />
                <a
                  href={`mailto:${s.email}`}
                  className="text-[#D8E2DB] hover:text-white underline break-all"
                >
                  {s.email}
                </a>
              </div>

              <div className="pt-1">
                <a
                  href={s.links.googleMaps}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700/70 hover:bg-emerald-700 text-white rounded-xl text-sm font-medium transition-colors border border-emerald-400/40"
                >
                  <Compass className="w-4 h-4" />
                  <span>{isEn ? 'Google Maps Directions' : 'Google Maps chỉ đường'}</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </a>
              </div>
            </div>
          </div>

          {/* Operating Hours (2 cols when commerce ON, 3 cols when OFF) */}
          <div className={`${commerceEnabled ? 'lg:col-span-2' : 'lg:col-span-3'} space-y-4`}>
            <h2 className="text-xs font-sans uppercase tracking-wider text-emerald-300 font-semibold">
              {isEn ? 'OPERATING HOURS (GMT+7)' : 'GIỜ ĐÓN KHÁCH (GMT+7)'}
            </h2>
            <div className="space-y-2.5 text-sm font-sans">
              <div className="p-2.5 bg-white/5 rounded-xl border border-white/15 space-y-1">
                <span className="text-[#D8E2DB] block">
                  {isEn ? 'Monday – Thursday:' : 'Thứ Hai – Thứ Năm:'}
                </span>
                <span className="text-white font-bold">{monThuHours}</span>
              </div>
              <div className="p-2.5 bg-white/5 rounded-xl border border-white/15 space-y-1">
                <span className="text-[#D8E2DB] block">
                  {isEn ? 'Friday – Sunday:' : 'Thứ Sáu – Chủ Nhật:'}
                </span>
                <span className="text-emerald-300 font-bold">{friSunHours}</span>
                <span className="text-sm text-[#D8E2DB] block">
                  {isEn
                    ? '(Late stream view & serene nights)'
                    : '(Mở muộn ngắm suối đêm yên bình)'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Legal Bottom Bar */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-sm font-sans text-[#D8E2DB]">
          <div>
            © {new Date().getFullYear()} Cẩm Cù House.{' '}
            {isEn ? 'All rights reserved.' : 'Tất cả quyền được bảo lưu.'}
          </div>

          {/* Legal Policy Links */}
          <div className="flex flex-wrap items-center justify-center md:justify-end gap-3 sm:gap-4 text-sm font-sans">
            <Link
              href={`${legalPrefix}/noi-quy-khong-gian`}
              className="hover:text-emerald-300 underline transition-colors"
            >
              {isEn ? 'Eco-Sanctuary Rules' : 'Nội quy không gian sinh thái'}
            </Link>
            <span aria-hidden="true">•</span>
            <Link
              href={`${legalPrefix}/chinh-sach-bao-mat`}
              className="hover:text-emerald-300 underline transition-colors"
            >
              {isEn ? 'Privacy Policy' : 'Chính sách bảo mật'}
            </Link>
            <span aria-hidden="true">•</span>
            <Link
              href={`${legalPrefix}/chinh-sach-doi-tra`}
              className="hover:text-emerald-300 underline transition-colors"
            >
              {isEn ? 'Return Policy' : 'Chính sách đổi trả'}
            </Link>
            <span aria-hidden="true">•</span>
            <Link
              href={`${legalPrefix}/chinh-sach-bao-hanh`}
              className="hover:text-emerald-300 underline transition-colors"
            >
              {isEn ? 'Quality Warranty' : 'Chính sách bảo hành'}
            </Link>
            <span aria-hidden="true">•</span>
            <Link
              href={`${legalPrefix}/chinh-sach-thanh-toan`}
              className="hover:text-emerald-300 underline transition-colors"
            >
              {isEn ? 'Payment Policy' : 'Chính sách thanh toán'}
            </Link>
            <span aria-hidden="true">•</span>
            <Link
              href={`${legalPrefix}/dieu-khoan-su-dung`}
              className="hover:text-emerald-300 underline transition-colors"
            >
              {isEn ? 'Terms & Rules' : 'Điều khoản sử dụng'}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
