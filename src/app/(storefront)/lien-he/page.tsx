'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Phone,
  Clock,
  Compass,
  ExternalLink,
  Sparkles,
  ArrowRight,
  Utensils,
  Send,
  CheckCircle2,
  MessageSquare,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import OpenStatusBadge from '@/components/common/OpenStatusBadge';
import FooterSection from '@/components/home/FooterSection';
import { ScrollLayoutCard3D } from '@/components/motion/ScrollMotion120';
import { MagneticButton } from '@/components/motion/VividMotion';
import HumanChallengeBox, {
  ChallengeState,
  HumanChallengeBoxRef,
} from '@/components/security/HumanChallengeBox';

export default function LienHePage() {
  const { data, content, language } = useApp();
  const c = content || data.content;
  const s = data.settings;
  const isEn = language === 'en';

  const dualAddress = isEn
    ? 'Alley 437 Hung Vuong, Dong Gia Nghia, Lam Dong (Former Nghia Trung Ward, Gia Nghia City, Dak Nong)'
    : 'Hẻm 437 Hùng Vương, Đông Gia Nghĩa, Lâm Đồng (P. Nghĩa Trung, TP. Gia Nghĩa, Đắk Nông cũ)';
  const address = isEn
    ? (s.addressEn && s.addressEn.includes('Dak Nong') ? s.addressEn : dualAddress)
    : (s.address && s.address.includes('Đắk Nông') ? s.address : dualAddress);
  const monThuHours = isEn && s.hours.monThuEn ? s.hours.monThuEn : s.hours.monThu;
  const friSunHours = isEn && s.hours.friSunEn ? s.hours.friSunEn : s.hours.friSun;
  const rawEmbed = c?.contactMapEmbedUrl || '';
  const mapEmbedUrl =
    rawEmbed && !rawEmbed.includes('0x0%3A0x0')
      ? rawEmbed
      : 'https://maps.google.com/maps?q=11.99,107.69&z=15&output=embed';

  const contactEyebrow = isEn && c?.contactEyebrowEn
    ? c.contactEyebrowEn
    : (c?.contactEyebrow || (isEn ? 'MAP & BOTANICAL SANCTUARY CONTACT' : 'BẢN ĐỒ & LIÊN HỆ QUÁN'));
  const contactTitle = isEn && c?.contactTitleEn
    ? c.contactTitleEn
    : (c?.contactTitle || (isEn ? 'Contact & Directions' : 'Liên Hệ & Chỉ Đường'));
  const contactSubtitle = isEn
    ? (c?.contactSubtitleEn || 'Dong Gia Nghia, Lam Dong · Former Gia Nghia, Dak Nong')
    : (c?.contactSubtitle || 'Đông Gia Nghĩa, Lâm Đồng · Gia Nghĩa, Đắk Nông cũ');
  const quickInfoLayout = c?.sectionLayouts?.['contact-quickInfo'] || c?.contactQuickInfoLayout || '3-cols';
  const contactIntro = isEn && c?.contactIntroEn
    ? (c.contactIntroEn.includes('Dak Nong') ? c.contactIntroEn : `${c.contactIntroEn} (${dualAddress})`)
    : (c?.contactIntro ? (c.contactIntro.includes('Đắk Nông') ? c.contactIntro : `${c.contactIntro} (${dualAddress})`) : `Kết nối cùng Cẩm Cù House tại ${dualAddress}.`);
  const contactBbqCallout = isEn && c?.contactBbqCalloutEn
    ? c.contactBbqCalloutEn
    : (c?.contactBbqCallout || (isEn ? 'BBQ sets & streamside dining available upon direct hotline reservation.' : 'Quán phục vụ tiệc nướng BBQ & bàn ăn cạnh suối khi liên hệ trước qua hotline.'));
  const contactDirectionsNote = isEn && c?.contactDirectionsNoteEn
    ? c.contactDirectionsNoteEn
    : (c?.contactDirectionsNote || (isEn ? 'Follow Alley 437 Hung Vuong down the tree-shaded slope; motorbikes and cars can enter straight to the gate with spacious parking.' : 'Men theo hẻm 437 Hùng Vương (con dốc cây xanh mát), xe máy và ô tô vào tận cổng quán có bãi đậu xe rộng rãi.'));

  // Contact form state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Tư vấn chung');
  const [selectedChip, setSelectedChip] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Anti-spam challenge & Cooldown states
  const challengeRef = useRef<HumanChallengeBoxRef>(null);
  const [challengeState, setChallengeState] = useState<ChallengeState>({
    challengeToken: '',
    challengeAnswer: '',
    websiteUrl: '',
    companyFax: '',
    isReady: false,
    isAnswered: false,
    isValid: false,
  });
  const [cooldownRemaining, setCooldownRemaining] = useState<number>(0);

  // Cooldown restoration from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('cam_cu_cooldown_contact');
      if (saved) {
        const expiresAt = parseInt(saved, 10);
        const now = Date.now();
        if (expiresAt > now) {
          setCooldownRemaining(Math.ceil((expiresAt - now) / 1000));
        } else {
          localStorage.removeItem('cam_cu_cooldown_contact');
        }
      }
    } catch (e) {
      console.warn('LocalStorage error:', e);
    }
  }, []);

  // Cooldown countdown tick
  useEffect(() => {
    if (cooldownRemaining <= 0) return;
    const interval = setInterval(() => {
      setCooldownRemaining((prev) => {
        if (prev <= 1) {
          try {
            localStorage.removeItem('cam_cu_cooldown_contact');
          } catch {}
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [cooldownRemaining]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (cooldownRemaining > 0) {
      setErrorMessage(
        isEn
          ? `Please wait ${cooldownRemaining}s before sending another message.`
          : `Vui lòng đợi ${cooldownRemaining}s để gửi lại.`
      );
      return;
    }

    const trimmedName = fullName.trim();
    const trimmedPhone = phone.trim();
    const trimmedMsg = message.trim();

    if (!trimmedName || trimmedName.length < 2) {
      setErrorMessage(
        isEn
          ? 'Please enter your name (minimum 2 characters).'
          : 'Vui lòng nhập họ và tên của bạn (tối thiểu 2 ký tự).'
      );
      return;
    }

    if (trimmedName.length > 80) {
      setErrorMessage(
        isEn
          ? 'Full name must not exceed 80 characters.'
          : 'Họ tên không được vượt quá 80 ký tự.'
      );
      return;
    }

    if (!trimmedPhone) {
      setErrorMessage(
        isEn
          ? 'Please enter your phone number so we can contact you.'
          : 'Vui lòng cung cấp số điện thoại để quán liên hệ hỗ trợ.'
      );
      return;
    }

    if (!trimmedMsg || trimmedMsg.length < 10) {
      setErrorMessage(
        isEn
          ? 'Please enter your message (minimum 10 characters).'
          : 'Vui lòng nhập nội dung tin nhắn chi tiết hơn (tối thiểu 10 ký tự).'
      );
      return;
    }

    if (trimmedMsg.length > 1200) {
      setErrorMessage(
        isEn
          ? 'Message content must not exceed 1200 characters.'
          : 'Nội dung tin nhắn không được vượt quá 1200 ký tự.'
      );
      return;
    }

    if (!challengeState.challengeAnswer.trim()) {
      setErrorMessage(
        isEn
          ? 'Please enter the answer to the security math challenge.'
          : 'Vui lòng nhập đáp án câu hỏi xác minh bảo mật bên dưới.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: trimmedName,
          phone: trimmedPhone,
          email: email.trim(),
          subject,
          message: trimmedMsg,
          challengeToken: challengeState.challengeToken,
          challengeAnswer: challengeState.challengeAnswer,
          websiteUrl: challengeState.websiteUrl,
          companyFax: challengeState.companyFax,
          honeypot: challengeState.websiteUrl,
        }),
      });

      if (res.ok) {
        setSubmitSuccess(true);
        setFullName('');
        setPhone('');
        setEmail('');
        setMessage('');
        setSelectedChip(null);
        const cooldownMs = 60 * 1000;
        try {
          localStorage.setItem('cam_cu_cooldown_contact', String(Date.now() + cooldownMs));
        } catch {}
        setCooldownRemaining(60);
        challengeRef.current?.refresh();
      } else {
        const errJson = await res.json().catch(() => ({}));
        if (res.status === 429) {
          const retryHeader = res.headers.get('Retry-After');
          const retrySec = retryHeader ? parseInt(retryHeader, 10) : errJson.retryAfter || 60;
          try {
            localStorage.setItem('cam_cu_cooldown_contact', String(Date.now() + retrySec * 1000));
          } catch {}
          setCooldownRemaining(retrySec);
          setErrorMessage(
            errJson.error ||
              (isEn
                ? `Submission rate limit reached. Please wait ${retrySec}s.`
                : `Bạn gửi quá nhanh. Đợi ${retrySec}s để gửi tiếp...`)
          );
        } else {
          setErrorMessage(errJson.error || (isEn ? 'Failed to send message. Please try again.' : 'Có lỗi xảy ra, vui lòng thử lại.'));
        }
        challengeRef.current?.refresh();
      }
    } catch {
      setErrorMessage(isEn ? 'Cannot connect to the server.' : 'Không thể kết nối đến máy chủ.');
      challengeRef.current?.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  // Universal Section Order & Visibility Resolution
  const defaultContactOrder = ['header', 'quickInfo', 'contactForm', 'mapEmbed'];
  const contactOrder = (c?.contactSectionOrder && Array.isArray(c.contactSectionOrder) && c.contactSectionOrder.length > 0)
    ? c.contactSectionOrder
    : defaultContactOrder;

  const isSectionVisible = (id: string) => {
    if (
      c?.sectionVisibility &&
      (c.sectionVisibility['contact-' + id] === false ||
        (c.sectionVisibility['contact-form'] === false && id === 'contactForm') ||
        (c.sectionVisibility['contact-map'] === false && id === 'mapEmbed'))
    ) {
      return false;
    }
    return true;
  };

  /* ========================================================= */
  /* SECTION RENDERERS                                         */
  /* ========================================================= */

  // 1. Header
  const renderHeader = () => (
    <section
      key="header"
      className="py-12 sm:py-18 bg-paper border-b border-forest-200/70 dark:border-forest-700/60"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b terroir-rule">
          <OpenStatusBadge />
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-mono text-xs uppercase tracking-wider font-semibold bg-moss-soft border terroir-rule text-accent-earth">
            11.99° N, 107.69° E
          </span>
        </div>

        <div className="space-y-4 max-w-3xl">
          <div className="text-xs font-mono uppercase tracking-widest text-accent-botanical font-semibold flex items-center gap-2">
            <span className="w-8 h-px bg-accent-botanical" />
            <span>{contactEyebrow}</span>
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold text-ink-primary leading-[1.06]">
            {contactTitle}{' '}
            <span className="block italic font-normal text-accent-botanical mt-1 text-2xl sm:text-3xl lg:text-4xl">
              {contactSubtitle}
            </span>
          </h1>
          <p className="text-sm sm:text-base text-ink-muted leading-relaxed font-sans">
            {contactIntro}
          </p>

          {/* Instant Action Pills */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <a
              href="tel:0382851688"
              className="px-5 py-3 rounded-xl bg-accent-botanical hover:bg-forest-800 text-white text-sm font-sans font-semibold transition-colors shadow-subtle inline-flex items-center gap-2"
            >
              <Phone className="w-4 h-4" />
              <span>{isEn ? 'Call 038 285 1688' : 'Gọi 038 285 1688'}</span>
            </a>
            <a
              href={s.links.googleMaps}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3 rounded-xl bg-white dark:bg-forest-900 border terroir-rule hover:border-accent-botanical text-ink-primary text-sm font-sans font-semibold transition-colors shadow-subtle inline-flex items-center gap-2"
            >
              <Compass className="w-4 h-4 text-accent-earth" />
              <span>{isEn ? 'Open Google Maps' : 'Mở Google Maps'}</span>
            </a>
            <a
              href="#contact-form-section"
              className="px-4 py-3 rounded-xl bg-moss-soft border terroir-rule hover:border-accent-botanical text-ink-primary text-sm font-sans font-medium transition-colors inline-flex items-center gap-1.5"
            >
              <MessageSquare className="w-4 h-4 text-accent-botanical" />
              <span>{isEn ? 'Send a Note' : 'Gửi lời nhắn'}</span>
            </a>
            <a
              href="#map-embed-section"
              className="px-4 py-3 rounded-xl bg-moss-soft border terroir-rule hover:border-accent-botanical text-ink-primary text-sm font-sans font-medium transition-colors inline-flex items-center gap-1.5"
            >
              <MapPin className="w-4 h-4 text-accent-botanical" />
              <span>{isEn ? 'Wayfinding Map' : 'Bản đồ đường đi'}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );

  // 2. Quick Info Cards (Respects contact-quickInfo: 3-cols | 2-cols-map)
  const renderQuickInfo = () => (
    <section
      key="quickInfo"
      className="py-16 sm:py-24 bg-moss-soft/45 dark:bg-forest-950/40 border-b border-forest-200/60 dark:border-forest-700/50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="space-y-2 mb-10 max-w-2xl">
          <div className="text-xs font-mono uppercase tracking-widest text-accent-botanical font-semibold flex items-center gap-2">
            <span className="w-6 h-px bg-accent-botanical" />
            <span>{isEn ? 'DIRECT CONTACT INFORMATION' : 'THÔNG TIN LIÊN LẠC TRỰC TIẾP'}</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink-primary">
            {isEn ? 'Visit the Streamside Sanctuary' : 'Ghé Thăm Không Gian Quán'}
          </h2>
          <p className="text-sm sm:text-base text-ink-muted leading-relaxed font-sans">
            {isEn
              ? 'Nestled in a peaceful green valley beside a fresh mountain stream in Dong Gia Nghia, Lam Dong (former Gia Nghia, Dak Nong).'
              : 'Quán tọa lạc tại vị trí yên tĩnh bên bờ suối mát tại Đông Gia Nghĩa, Lâm Đồng (P. Nghĩa Trung, TP. Gia Nghĩa, Đắk Nông cũ).'}
          </p>
        </div>

        <div className={quickInfoLayout === '2-cols-map' ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch' : 'contents'}>
          <div
            className={
              quickInfoLayout === '2-cols-map'
                ? 'lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6'
                : 'grid grid-cols-1 md:grid-cols-3 gap-6'
            }
          >
            {/* 1. Address Card */}
            <ScrollLayoutCard3D delay={0.05} className={quickInfoLayout === '2-cols-map' ? 'sm:col-span-2' : ''}>
              <div className="p-6 sm:p-7 bg-white dark:bg-forest-900 rounded-2xl border terroir-rule shadow-subtle hover:shadow-elevated transition-shadow space-y-3 h-full flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-mono text-accent-botanical font-bold uppercase tracking-wider">
                    <MapPin className="w-4 h-4 text-accent-botanical" />
                    <span>{isEn ? 'SANCTUARY ADDRESS' : 'ĐỊA CHỈ QUÁN'}</span>
                  </div>
                  <p className="font-serif text-lg font-bold text-ink-primary leading-snug">
                    {address}
                  </p>
                  <p className="text-sm text-ink-muted leading-relaxed font-sans">
                    {contactDirectionsNote}
                  </p>
                </div>
                <div className="pt-3 border-t border-forest-100 dark:border-forest-800 flex items-center justify-between text-xs font-mono">
                  <span className="text-ink-muted">11.99° N, 107.69° E</span>
                  <a
                    href={s.links.googleMaps}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent-botanical font-bold hover:underline"
                  >
                    {isEn ? 'Maps →' : 'Chỉ đường →'}
                  </a>
                </div>
              </div>
            </ScrollLayoutCard3D>

            {/* 2. Hotlines Card */}
            <ScrollLayoutCard3D delay={0.1}>
              <div className="p-6 sm:p-7 bg-white dark:bg-forest-900 rounded-2xl border terroir-rule shadow-subtle hover:shadow-elevated transition-shadow space-y-3 h-full flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-mono text-accent-botanical font-bold uppercase tracking-wider">
                    <Phone className="w-4 h-4 text-accent-botanical" />
                    <span>{isEn ? 'HOTLINES & ZALO SUPPORT' : 'HOTLINE & HỖ TRỢ ZALO'}</span>
                  </div>
                  <div className="space-y-2.5">
                    <a
                      href="tel:0382851688"
                      className="p-3.5 bg-moss-soft/75 dark:bg-forest-800/80 hover:border-accent-botanical rounded-xl border terroir-rule text-sm transition-colors flex flex-col group"
                    >
                      <span className="text-sm font-sans text-ink-muted">
                        {isEn ? 'Hotline 1 (Zalo · Ms. Thuy Nhu):' : 'Hotline 1 (Zalo · Ms. Thùy Như):'}
                      </span>
                      <span className="font-mono text-base font-bold text-accent-botanical group-hover:underline">
                        038 285 1688
                      </span>
                    </a>
                    <a
                      href="tel:0774659000"
                      className="p-3.5 bg-moss-soft/75 dark:bg-forest-800/80 hover:border-accent-botanical rounded-xl border terroir-rule text-sm transition-colors flex flex-col group"
                    >
                      <span className="text-sm font-sans text-ink-muted">
                        {isEn ? 'Hotline 2 (Guest Support):' : 'Hotline 2 (Hỗ trợ khách):'}
                      </span>
                      <span className="font-mono text-base font-bold text-accent-botanical group-hover:underline">
                        077 465 9000
                      </span>
                    </a>
                  </div>
                </div>
              </div>
            </ScrollLayoutCard3D>

            {/* 3. Operating Hours Card */}
            <ScrollLayoutCard3D delay={0.15}>
              <div className="p-6 sm:p-7 bg-white dark:bg-forest-900 rounded-2xl border terroir-rule shadow-subtle hover:shadow-elevated transition-shadow space-y-3 h-full flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-mono text-accent-botanical font-bold uppercase tracking-wider">
                    <Clock className="w-4 h-4 text-accent-botanical" />
                    <span>{isEn ? 'OPERATING HOURS (GMT+7)' : 'GIỜ MỞ CỬA ĐÓN KHÁCH'}</span>
                  </div>
                  <div className="space-y-2.5 text-sm font-sans">
                    <div className="flex items-center justify-between gap-2 p-3 bg-moss-soft/75 dark:bg-forest-800/80 rounded-xl border terroir-rule">
                      <span className="text-ink-muted">
                        {isEn ? 'Mon – Thu:' : 'Thứ 2 – Thứ 5:'}
                      </span>
                      <span className="text-ink-primary font-mono font-bold">{monThuHours}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 p-3 bg-moss-soft/75 dark:bg-forest-800/80 rounded-xl border terroir-rule">
                      <span className="text-ink-muted">
                        {isEn ? 'Fri – Sun:' : 'Thứ 6 – CN:'}
                      </span>
                      <span className="text-accent-botanical font-mono font-bold">{friSunHours}</span>
                    </div>
                    <p className="text-sm font-serif italic text-accent-earth pt-1">
                      {isEn
                        ? '* Open late for evening night stream views & relaxing weekends by the stream.'
                        : '* Mở muộn ngắm cảnh suối đêm & thư giãn cuối tuần bên bờ suối.'}
                    </p>
                  </div>
                </div>
              </div>
            </ScrollLayoutCard3D>
          </div>

          {quickInfoLayout === '2-cols-map' && (
            <div className="lg:col-span-5 rounded-2xl overflow-hidden border terroir-rule bg-white dark:bg-forest-900 shadow-subtle flex flex-col">
              <iframe
                src={mapEmbedUrl}
                title={isEn ? 'Quick Directions Map' : 'Bản đồ chỉ đường nhanh'}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full flex-1 min-h-[280px] border-0 block"
              />
              <div className="p-4 bg-moss-soft/75 dark:bg-forest-950/80 border-t terroir-rule flex items-center justify-between gap-2 text-xs font-mono">
                <span className="text-ink-muted truncate">11.99° N, 107.69° E</span>
                <a
                  href={s.links.googleMaps}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent-botanical font-bold hover:underline shrink-0"
                >
                  {isEn ? 'Open Maps →' : 'Mở Maps →'}
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );

  // 3. Contact Form
  const renderContactForm = () => (
    <section
      id="contact-form-section"
      key="contactForm"
      className="py-16 sm:py-24 bg-paper border-b border-forest-200/60 dark:border-forest-700/50"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-8">
        <div className="p-6 sm:p-10 bg-white dark:bg-forest-900 rounded-3xl border terroir-rule shadow-subtle space-y-6">
          <div className="space-y-1.5">
            <div className="text-xs font-mono uppercase tracking-widest text-accent-botanical font-semibold flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-accent-botanical" />
              <span>{isEn ? 'DIRECT CONSULTATION FORM' : 'GỬI TIN NHẮN TƯ VẤN & HỖ TRỢ'}</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ink-primary">
              {isEn ? 'Leave Us a Message' : 'Để Lại Lời Nhắn Cho Cẩm Cù House'}
            </h2>
            <p className="text-sm sm:text-base text-ink-muted font-sans">
              {isEn
                ? 'Have questions about directions, our sanctuary space, or botanical drinks? Drop us a note.'
                : 'Bạn cần hỗ trợ chỉ đường, tìm hiểu không gian suối hoặc thông tin đồ uống? Hãy để lại lời nhắn bên dưới.'}
            </p>
          </div>

          {submitSuccess ? (
            <div className="p-6 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-700 dark:text-emerald-300 mx-auto" />
              <h3 className="font-serif font-bold text-lg text-emerald-950 dark:text-emerald-200">
                {isEn ? 'Message sent successfully!' : 'Tin nhắn đã được gửi thành công!'}
              </h3>
              <p className="text-sm font-sans text-emerald-800 dark:text-emerald-200">
                {isEn
                  ? 'Cẩm Cù House will get back to you shortly via your phone or email.'
                  : 'Ban quản lý Cẩm Cù House sẽ phản hồi lại bạn trong thời gian sớm nhất.'}
              </p>
              <button
                type="button"
                onClick={() => setSubmitSuccess(false)}
                className="mt-2 text-sm font-sans text-accent-botanical underline font-semibold"
              >
                {isEn ? 'Send another message' : 'Gửi thêm tin nhắn khác'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Quick Occasion Chips */}
              <div className="flex flex-wrap items-center gap-2 pb-1">
                <span className="text-sm font-sans text-ink-muted mr-1">
                  {isEn ? 'Quick select:' : 'Chọn nhanh:'}
                </span>
                {[
                  { label: isEn ? 'Morning Coffee' : 'Cà phê sáng', topic: 'Tư vấn chung' },
                  { label: isEn ? 'Evening BBQ' : 'Tiệc BBQ tối', topic: 'Đặt BBQ' },
                  { label: isEn ? 'Group / Birthday' : 'Họp nhóm / Sinh nhật', topic: 'Đặt BBQ' },
                ].map((chip) => {
                  const active = selectedChip === chip.label;
                  return (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => {
                        setSelectedChip(chip.label);
                        setSubject(chip.topic);
                        if (!message.trim()) {
                          setMessage(
                            isEn
                              ? `Inquiry regarding: ${chip.label}`
                              : `Mình muốn hỏi thông tin về: ${chip.label}`
                          );
                        }
                      }}
                      className={`px-3.5 py-1.5 rounded-lg border text-sm font-sans font-medium transition-colors ${
                        active
                          ? 'bg-accent-botanical text-white border-accent-botanical'
                          : 'bg-moss-soft hover:border-accent-botanical text-ink-primary terroir-rule'
                      }`}
                    >
                      + {chip.label}
                    </button>
                  );
                })}
              </div>

              {errorMessage && (
                <div className="p-3.5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-200 rounded-xl text-sm font-sans flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {cooldownRemaining > 0 && (
                <div className="p-3.5 bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 rounded-xl text-sm font-sans flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Clock className="w-4 h-4 text-amber-700 dark:text-amber-300" />
                    <span>{isEn ? 'Anti-spam protection active:' : 'Hệ thống bảo vệ đang bật:'}</span>
                  </span>
                  <span className="font-bold font-mono px-2.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/60 border border-amber-300 dark:border-amber-600">
                    {isEn ? `Wait ${cooldownRemaining}s` : `Đợi ${cooldownRemaining}s`}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="contact-full-name"
                      className="block text-xs font-mono text-ink-muted uppercase tracking-wider font-semibold"
                    >
                      {isEn ? 'Full Name *' : 'Họ và tên *'}
                    </label>
                    <span className={`text-sm font-sans ${fullName.length > 80 ? 'text-red-600 dark:text-red-400 font-bold' : 'text-ink-muted'}`}>
                      {fullName.length}/80
                    </span>
                  </div>
                  <input
                    id="contact-full-name"
                    name="fullName"
                    type="text"
                    required
                    maxLength={80}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={isEn ? 'e.g. David Nguyen' : 'Ví dụ: Nguyễn Văn An'}
                    className="w-full px-3.5 py-2.5 bg-paper dark:bg-forest-950 rounded-xl border terroir-rule text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-accent-botanical font-sans"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-phone"
                    className="block text-xs font-mono text-ink-muted uppercase tracking-wider mb-1.5 font-semibold"
                  >
                    {isEn ? 'Phone Number *' : 'Số điện thoại liên hệ *'}
                  </label>
                  <input
                    id="contact-phone"
                    name="phone"
                    type="tel"
                    required
                    maxLength={20}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="038 285 1688"
                    className="w-full px-3.5 py-2.5 bg-paper dark:bg-forest-950 rounded-xl border terroir-rule text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-accent-botanical font-sans"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-mono text-ink-muted uppercase tracking-wider mb-1.5 font-semibold"
                  >
                    {isEn ? 'Email (Optional)' : 'Email (Không bắt buộc)'}
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    maxLength={120}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@gmail.com"
                    className="w-full px-3.5 py-2.5 bg-paper dark:bg-forest-950 rounded-xl border terroir-rule text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-accent-botanical font-sans"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="block text-xs font-mono text-ink-muted uppercase tracking-wider mb-1.5 font-semibold"
                  >
                    {isEn ? 'Inquiry Topic' : 'Chủ đề liên hệ'}
                  </label>
                  <select
                    id="contact-subject"
                    name="subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-paper dark:bg-forest-950 rounded-xl border terroir-rule text-sm text-ink-primary focus:outline-none focus:border-accent-botanical font-medium cursor-pointer font-sans"
                  >
                    <option value="Tư vấn chung">{isEn ? 'General Inquiry' : 'Tư vấn chung'}</option>
                    <option value="Đặt BBQ">{isEn ? 'BBQ Reservation' : 'Đặt BBQ'}</option>
                    <option value="Góp ý không gian">{isEn ? 'Space Feedback' : 'Góp ý không gian'}</option>
                  </select>
                </div>
              </div>

              {contactBbqCallout && (
                <div className="p-3.5 bg-amber-50/90 dark:bg-amber-950/50 rounded-xl border border-amber-200 dark:border-amber-800/70 text-sm font-sans text-amber-950 dark:text-amber-200 flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-accent-earth flex-shrink-0 mt-0.5" />
                  <span>{contactBbqCallout}</span>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-mono text-ink-muted uppercase tracking-wider font-semibold"
                  >
                    {isEn ? 'Your Message *' : 'Nội dung tin nhắn *'}
                  </label>
                  <span
                    className={`text-sm font-sans ${
                      message.length > 1200
                        ? 'text-red-600 dark:text-red-400 font-bold'
                        : message.length > 0 && message.length < 10
                        ? 'text-amber-700 dark:text-amber-300 font-semibold'
                        : 'text-ink-muted'
                    }`}
                  >
                    {message.length}/1200{' '}
                    {message.length > 0 && message.length < 10 && (isEn ? '(Min 10)' : '(Tối thiểu 10)')}
                  </span>
                </div>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={4}
                  required
                  maxLength={1200}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Let us know how we can assist you (minimum 10 characters)...'
                      : 'Nhập nội dung cần hỗ trợ, thời gian dự kiến ghé quán hoặc câu hỏi của bạn (tối thiểu 10 ký tự)...'
                  }
                  className="w-full px-3.5 py-2.5 bg-paper dark:bg-forest-950 rounded-xl border terroir-rule text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-accent-botanical font-sans"
                />
              </div>

              <div className="pt-1">
                <HumanChallengeBox
                  ref={challengeRef}
                  onChange={setChallengeState}
                  disabled={submitting || cooldownRemaining > 0}
                  isEn={isEn}
                />
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="text-sm font-sans text-ink-muted text-left flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-accent-botanical shrink-0" />
                  <span>
                    {isEn
                      ? 'Protected against spam · Zero third-party ads'
                      : 'Bảo vệ chống spam · Không quảng cáo bên thứ ba'}
                  </span>
                </div>

                <MagneticButton
                  type="submit"
                  disabled={submitting || cooldownRemaining > 0 || !challengeState.isValid}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-accent-botanical hover:bg-forest-800 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-sm font-sans font-bold transition-all shadow-subtle active:scale-95"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {submitting
                      ? isEn
                        ? 'Sending...'
                        : 'Đang gửi...'
                      : cooldownRemaining > 0
                      ? isEn
                        ? `Wait ${cooldownRemaining}s...`
                        : `Đợi ${cooldownRemaining}s...`
                      : isEn
                      ? 'Send Message'
                      : 'Gửi tin nhắn'}
                  </span>
                </MagneticButton>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );

  // 4. Map & Directions
  const renderMapEmbed = () => (
    <section
      id="map-embed-section"
      key="mapEmbed"
      className="py-16 sm:py-24 bg-moss-soft/45 dark:bg-forest-950/40 border-b border-forest-200/60 dark:border-forest-700/50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="p-6 sm:p-10 bg-white dark:bg-forest-900 rounded-3xl border terroir-rule shadow-subtle space-y-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-forest-100 dark:border-forest-800">
            <div>
              <div className="text-xs font-mono uppercase tracking-widest text-accent-botanical font-semibold flex items-center gap-2 mb-1.5">
                <Compass className="w-4 h-4 text-accent-botanical" />
                <span>{isEn ? 'LOCATION & GOOGLE MAPS · 11.99° N, 107.69° E' : 'VỊ TRÍ & BẢN ĐỒ · 11.99° N, 107.69° E'}</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ink-primary">
                {isEn ? 'Directions to Cẩm Cù House Streamside' : 'Chỉ Đường Đến Bờ Suối Cẩm Cù House'}
              </h2>
            </div>

            <a
              href={s.links.googleMaps}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-5 py-3 bg-accent-botanical hover:bg-forest-800 text-white rounded-xl text-sm font-sans font-semibold transition-all shadow-sm active:scale-95 whitespace-nowrap self-start sm:self-auto"
            >
              <span>{isEn ? 'Open Google Maps' : 'Mở Google Maps'}</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>

          {/* Wayfinding Instructions */}
          <div className="space-y-4">
            <h3 className="text-xs font-mono uppercase tracking-wider text-ink-primary font-bold">
              {isEn ? '3 EASY STEPS TO REACH THE STREAMSIDE SANCTUARY:' : '3 BƯỚC ĐƠN GIẢN ĐỂ ĐẾN QUÁN:'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-ink-muted">
              <div className="flex items-start gap-3 p-4 bg-moss-soft/75 dark:bg-forest-800/70 rounded-2xl border terroir-rule">
                <span className="w-7 h-7 rounded-full bg-accent-botanical text-white font-mono text-sm flex items-center justify-center flex-shrink-0 font-bold">
                  1
                </span>
                <p className="leading-relaxed font-sans text-ink-primary/90">
                  {isEn
                    ? 'From city center: Go along Hung Vuong Street toward Dong Gia Nghia.'
                    : 'Từ trung tâm: Đi dọc theo đường Hùng Vương hướng về phía Đông Gia Nghĩa.'}
                </p>
              </div>

              <div className="flex items-start gap-3 p-4 bg-moss-soft/75 dark:bg-forest-800/70 rounded-2xl border terroir-rule">
                <span className="w-7 h-7 rounded-full bg-accent-botanical text-white font-mono text-sm flex items-center justify-center flex-shrink-0 font-bold">
                  2
                </span>
                <p className="leading-relaxed font-sans text-ink-primary/90">
                  {isEn
                    ? 'Look for Alley 437 Hung Vuong (a wide tree-shaded slope) and follow the gentle slope downward.'
                    : 'Tìm Hẻm 437 Hùng Vương (con dốc lớn rợp bóng cây xanh) và rẽ vào con dốc xuống bờ suối.'}
                </p>
              </div>

              <div className="flex items-start gap-3 p-4 bg-moss-soft/75 dark:bg-forest-800/70 rounded-2xl border terroir-rule">
                <span className="w-7 h-7 rounded-full bg-accent-botanical text-white font-mono text-sm flex items-center justify-center flex-shrink-0 font-bold">
                  3
                </span>
                <p className="leading-relaxed font-sans text-ink-primary/90">
                  {isEn
                    ? 'Follow the slope ~50m down to the stream to reach Cẩm Cù House. Spacious free parking available inside.'
                    : 'Men theo con dốc khoảng 50m xuống sát bờ suối là cổng quán Cẩm Cù House, có bãi đỗ xe máy & ô tô rộng rãi miễn phí.'}
                </p>
              </div>
            </div>
          </div>

          {/* Map Box with Live Google Maps Embed */}
          <div className="relative rounded-2xl overflow-hidden border terroir-rule bg-moss-soft/60 dark:bg-forest-950 p-4 sm:p-6 space-y-5">
            <div className="w-full rounded-xl overflow-hidden border terroir-rule bg-white dark:bg-forest-900">
              <iframe
                src={mapEmbedUrl}
                title={isEn ? 'Google Maps location for Cẩm Cù House' : 'Bản đồ Google Maps Cẩm Cù House'}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
                className="w-full h-72 sm:h-96 border-0 block"
              />
            </div>

            <div className="text-center space-y-3">
              <div className="space-y-1 max-w-xl mx-auto">
                <h3 className="font-serif text-xl font-bold text-ink-primary flex items-center justify-center gap-2">
                  <MapPin className="w-5 h-5 text-accent-botanical shrink-0" />
                  <span>
                    {isEn
                      ? 'Cẩm Cù House — Dong Gia Nghia, Lam Dong (Former Gia Nghia, Dak Nong)'
                      : 'Cẩm Cù House — Đông Gia Nghĩa, Lâm Đồng (Gia Nghĩa, Đắk Nông cũ)'}
                  </span>
                </h3>
                <p className="text-sm text-ink-muted font-sans">
                  {address}
                </p>
                {(c?.contactMapCaption || c?.contactMapCaptionEn) && (
                  <p className="text-sm font-sans text-ink-muted pt-1">
                    {isEn ? (c?.contactMapCaptionEn || c?.contactMapCaption) : c?.contactMapCaption}
                  </p>
                )}
              </div>
              <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
                <a
                  href={s.links.googleMaps}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 bg-accent-botanical hover:bg-forest-800 text-white rounded-xl text-sm font-sans font-semibold transition-all shadow-sm active:scale-95"
                >
                  <Compass className="w-4 h-4" />
                  <span>{isEn ? 'Get Directions on Google Maps' : 'Mở chỉ đường trên Google Maps'}</span>
                </a>
                <a
                  href="tel:0382851688"
                  className="inline-flex items-center gap-2 px-5 py-3 bg-white dark:bg-forest-900 hover:border-accent-botanical text-ink-primary rounded-xl text-sm font-sans font-semibold border terroir-rule transition-all shadow-subtle active:scale-95"
                >
                  <Phone className="w-4 h-4 text-accent-botanical" />
                  <span>{isEn ? 'Call Hotline for Guidance' : 'Gọi Hotline chỉ đường'}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );

  return (
    <main className="min-h-screen pt-[72px] bg-paper text-ink-primary">
      {contactOrder.map((sectionId) => {
        if (!isSectionVisible(sectionId)) return null;
        switch (sectionId) {
          case 'header':
            return renderHeader();
          case 'quickInfo':
            return renderQuickInfo();
          case 'contactForm':
            return renderContactForm();
          case 'mapEmbed':
            return renderMapEmbed();
          default:
            return null;
        }
      })}

      {/* Bottom Cross-Navigation Links */}
      <section className="py-16 sm:py-20 bg-paper">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Link
              href={isEn ? '/en/menu' : '/thuc-don'}
              className="p-7 sm:p-8 rounded-3xl bg-white dark:bg-forest-900 border terroir-rule shadow-subtle hover:shadow-elevated hover:border-accent-botanical/60 transition-all duration-300 flex items-center justify-between gap-4 group"
            >
              <div className="space-y-2">
                <span className="text-xs font-mono uppercase text-accent-botanical font-bold flex items-center gap-1.5">
                  <Utensils className="w-3.5 h-3.5" />
                  <span>{isEn ? 'BOTANICAL MENU' : 'THỰC ĐƠN QUÁN'}</span>
                </span>
                <h2 className="font-serif text-2xl font-bold text-ink-primary group-hover:text-accent-botanical transition-colors">
                  {isEn ? 'Explore 67-Item Menu' : 'Khám phá Thực đơn 67 món'}
                </h2>
                <p className="text-sm text-ink-muted font-sans">
                  {isEn ? 'Basalt salted coffee, herbal teas & avocado smoothie' : 'Cà phê muối bazan, trà thảo mộc & sinh tố bơ sáp'}
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-accent-botanical shrink-0 transform group-hover:translate-x-1.5 transition-transform" />
            </Link>

            <Link
              href={isEn ? '/en/news' : '/su-kien'}
              className="p-7 sm:p-8 rounded-3xl bg-white dark:bg-forest-900 border terroir-rule shadow-subtle hover:shadow-elevated hover:border-accent-botanical/60 transition-all duration-300 flex items-center justify-between gap-4 group"
            >
              <div className="space-y-2">
                <span className="text-xs font-mono uppercase text-accent-botanical font-bold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isEn ? 'STREAMSIDE HAPPENINGS' : 'SỰ KIỆN BÊN SUỐI'}</span>
                </span>
                <h2 className="font-serif text-2xl font-bold text-ink-primary group-hover:text-accent-botanical transition-colors">
                  {isEn ? 'Eco-Journal & Events' : 'Sự kiện & Bản tin sinh thái'}
                </h2>
                <p className="text-sm text-ink-muted font-sans">
                  {isEn ? 'Stay updated with seasonal harvests & happenings' : 'Cập nhật hoạt động nông sản và nhịp sống bên suối'}
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-accent-botanical shrink-0 transform group-hover:translate-x-1.5 transition-transform" />
            </Link>
          </div>
        </div>
      </section>

      <FooterSection />
    </main>
  );
}
