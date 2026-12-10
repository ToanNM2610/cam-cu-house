'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Star,
  ShieldCheck,
  Sparkles,
  MessageSquarePlus,
  Send,
  CheckCircle2,
  Calendar,
  ArrowRight,
  Heart,
  Quote,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { HighlightStory, GuestComment } from '@/types';
import FooterSection from '@/components/home/FooterSection';
import { ScrollLayoutCard3D } from '@/components/motion/ScrollMotion120';
import { InteractiveTiltCard, MagneticButton } from '@/components/motion/VividMotion';
import ReviewShowcase3 from '@/components/testimonials/ReviewShowcase3';
import HumanChallengeBox, {
  ChallengeState,
  HumanChallengeBoxRef,
} from '@/components/security/HumanChallengeBox';

export default function KhachHangPage() {
  const { data, content: ctxContent, language, comments, commentsLoading: loadingComments, commentsConnected } = useApp();
  const c = ctxContent || data.content;
  const s = data.settings;
  const isEn = language === 'en';

  const reviewsEyebrow = isEn && c?.reviewsEyebrowEn ? c.reviewsEyebrowEn : (c?.reviewsEyebrow || (isEn ? 'COMMUNITY & GUEST EXPERIENCES' : 'DẤU ẤN NHỊP SỐNG & CẢM NHẬN THỰC KHÁCH'));
  const reviewsTitle = isEn && c?.reviewsTitleEn ? c.reviewsTitleEn : (c?.reviewsTitle || (isEn ? 'Milestones & Memories' : 'Dấu Ấn Bên Suối'));
  const rawReviewsSubtitle = isEn && c?.reviewsSubtitleEn ? c.reviewsSubtitleEn : (c?.reviewsSubtitle || (isEn ? 'Heartfelt Customer Voices' : '& Cảm Nhận Thực Khách'));
  const reviewsIntro = isEn && c?.reviewsIntroEn ? c.reviewsIntroEn : (c?.reviewsIntro || (isEn ? 'Cherished moments beside the cool stream in Gia Nghia, seasonal local harvests, and verified experiences shared by our visitors.' : 'Những khoảnh khắc đáng nhớ bên bờ suối mát, câu chuyện mùa vụ nông sản Đăk Nông và những cảm nhận chân thực nhất từ thực khách đã ghé thăm Cẩm Cù House.'));
  const reviewsPrompt = isEn && c?.reviewsPromptEn ? c.reviewsPromptEn : (c?.reviewsPrompt || (isEn ? 'Share Your Streamside Experience' : 'Gửi Cảm Nhận Của Bạn Về Quán'));

  // Form states
  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Anti-spam & Cooldown states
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

  const approvedComments = comments.filter((cm) => cm.status === 'APPROVED');
  const approvedCount = approvedComments.length;
  const recommendedCount = approvedComments.filter((cm) => (cm.rating ?? 5) >= 4).length;
  const recommendedPercent = approvedCount > 0 ? Math.round((recommendedCount / approvedCount) * 100) : 0;
  const avgRating = approvedCount > 0
    ? (approvedComments.reduce((acc, cm) => acc + (cm.rating ?? 5), 0) / approvedCount).toFixed(1)
    : '5.0';
  const reviewsSubtitle =
    approvedCount === 0 && (rawReviewsSubtitle.includes('100%') || rawReviewsSubtitle.includes('Đề xuất') || rawReviewsSubtitle.includes('Recommended'))
      ? (isEn ? 'Heartfelt Customer Voices' : '& Cảm Nhận Thực Khách')
      : rawReviewsSubtitle;

  // Cooldown restoration from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('cam_cu_cooldown_comment');
      if (saved) {
        const expiresAt = parseInt(saved, 10);
        const now = Date.now();
        if (expiresAt > now) {
          setCooldownRemaining(Math.ceil((expiresAt - now) / 1000));
        } else {
          localStorage.removeItem('cam_cu_cooldown_comment');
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
            localStorage.removeItem('cam_cu_cooldown_comment');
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
          ? `Please wait ${cooldownRemaining}s before submitting again.`
          : `Vui lòng đợi ${cooldownRemaining}s để gửi lại.`
      );
      return;
    }

    const trimmedName = authorName.trim();
    const trimmedContent = content.trim();

    if (!trimmedName || trimmedName.length < 2) {
      setErrorMessage(
        isEn
          ? 'Please enter your full name (minimum 2 characters).'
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

    if (!trimmedContent || trimmedContent.length < 10) {
      setErrorMessage(
        isEn
          ? 'Please enter your feedback (minimum 10 characters).'
          : 'Vui lòng chia sẻ cảm nhận chi tiết hơn (tối thiểu 10 ký tự).'
      );
      return;
    }

    if (trimmedContent.length > 1200) {
      setErrorMessage(
        isEn
          ? 'Feedback content must not exceed 1200 characters.'
          : 'Nội dung cảm nhận không được vượt quá 1200 ký tự.'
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
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: trimmedName,
          rating,
          content: trimmedContent,
          visitDate: visitDate || (isEn ? 'Recent visit' : 'Ghé thăm gần đây'),
          challengeToken: challengeState.challengeToken,
          challengeAnswer: challengeState.challengeAnswer,
          websiteUrl: challengeState.websiteUrl,
          companyFax: challengeState.companyFax,
          honeypot: challengeState.websiteUrl,
        }),
      });

      if (res.ok) {
        setSubmitSuccess(true);
        setAuthorName('');
        setContent('');
        setVisitDate('');
        const cooldownMs = 60 * 1000;
        try {
          localStorage.setItem('cam_cu_cooldown_comment', String(Date.now() + cooldownMs));
        } catch {}
        setCooldownRemaining(60);
        challengeRef.current?.refresh();
      } else {
        const errJson = await res.json().catch(() => ({}));
        if (res.status === 429) {
          const retryHeader = res.headers.get('Retry-After');
          const retrySec = retryHeader ? parseInt(retryHeader, 10) : errJson.retryAfter || 60;
          try {
            localStorage.setItem('cam_cu_cooldown_comment', String(Date.now() + retrySec * 1000));
          } catch {}
          setCooldownRemaining(retrySec);
          setErrorMessage(
            errJson.error ||
              (isEn
                ? `Submission rate limit exceeded. Please wait ${retrySec}s.`
                : `Bạn gửi quá nhanh. Đợi ${retrySec}s để gửi tiếp...`)
          );
        } else {
          setErrorMessage(errJson.error || (isEn ? 'Failed to submit review. Please try again.' : 'Có lỗi xảy ra, vui lòng thử lại.'));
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
  const defaultReviewsOrder = ['header', 'reviewsList', 'submissionForm'];
  const reviewsOrder = (c?.reviewsSectionOrder && Array.isArray(c.reviewsSectionOrder) && c.reviewsSectionOrder.length > 0)
    ? c.reviewsSectionOrder
    : defaultReviewsOrder;

  const isSectionVisible = (id: string) => {
    if (c?.sectionVisibility && (c.sectionVisibility['reviews-' + id] === false || c.sectionVisibility['reviews-list'] === false && id === 'reviewsList' || c.sectionVisibility['reviews-form'] === false && id === 'submissionForm')) return false;
    return true;
  };

  /* ========================================================= */
  /* SECTION RENDERERS                                         */
  /* ========================================================= */

  // 1. Header
  const renderHeader = () => (
    <section key="header" className="py-14 sm:py-20 px-4 sm:px-8 max-w-7xl mx-auto border-b border-forest-200/60 dark:border-forest-700/50">
      <div className="max-w-3xl space-y-4">
        <div className="text-xs font-sans uppercase tracking-widest text-accent-botanical font-semibold flex items-center gap-2">
          <span className="w-8 h-px bg-accent-botanical" />
          <span>{reviewsEyebrow}</span>
        </div>

        <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold text-ink-primary leading-tight">
          {reviewsTitle} <br />
          <span className="italic font-normal text-accent-botanical">
            {reviewsSubtitle}
          </span>
        </h1>

        <p className="text-sm sm:text-base text-ink-muted leading-relaxed font-sans">
          {reviewsIntro}
        </p>

        {approvedCount > 0 && (
          <div className="pt-2 inline-flex items-center gap-3 p-4 rounded-2xl bg-white dark:bg-forest-900 border border-forest-200 dark:border-forest-700 shadow-subtle">
            <div className="flex items-center text-amber-500">
              {[...Array(Math.min(5, Math.max(1, Math.round(Number(avgRating)))))].map((_, i) => (
                <Star key={i} className="w-5 h-5 fill-amber-400 text-amber-400" />
              ))}
            </div>
            <div className="border-l border-forest-200 dark:border-forest-700 pl-3">
              <span className="font-serif font-bold text-base text-ink-primary block leading-none">
                {recommendedPercent === 100
                  ? (isEn ? '100% Recommended' : '100% Đề Xuất Tuyệt Đối')
                  : `${recommendedPercent}% ${isEn ? 'Recommended' : 'Đề Xuất'}`}
              </span>
              <span className="text-sm font-sans text-ink-muted">
                {isEn
                  ? `Based on ${recommendedCount}/${approvedCount} verified reviews`
                  : `Dựa trên ${recommendedCount}/${approvedCount} đánh giá thực khách`}
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );

  // 2. Reviews List
  const renderReviewsList = () => (
    <section key="reviewsList" className="py-16 sm:py-24 px-4 sm:px-8 max-w-7xl mx-auto border-b border-forest-200/60 dark:border-forest-700/50">
      <div className="space-y-3 mb-12 max-w-2xl">
        <div className="text-xs font-sans uppercase tracking-widest text-accent-botanical font-semibold flex items-center gap-2">
          <Heart className="w-4 h-4 text-accent-botanical" />
          <span>{isEn ? 'VERIFIED GUEST REVIEWS' : 'ĐÁNH GIÁ THỰC KHÁCH ĐÃ TRẢI NGHIỆM'}</span>
        </div>
        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink-primary">
          {isEn ? 'What Guests Say About Us' : 'Thực Khách Nói Gì Về Cẩm Cù House'}
        </h2>
        <p className="text-sm text-ink-muted leading-relaxed font-sans">
          {isEn
            ? 'Authentic feedback and recommendations from friends and families who spent tranquil hours beside the stream.'
            : 'Những lời chia sẻ ấm áp và chân thành từ các bạn trẻ, gia đình và du khách từng dừng chân uống cà phê bên suối.'}
        </p>
      </div>

      {loadingComments ? (
        <div className="py-12 text-center text-sm font-sans text-ink-muted">
          {isEn ? 'Loading verified reviews...' : 'Đang tải đánh giá thực khách...'}
        </div>
      ) : !commentsConnected && approvedCount === 0 ? (
        <div className="py-12 px-6 text-center bg-white dark:bg-forest-900 rounded-3xl border border-forest-200 dark:border-forest-700 shadow-subtle max-w-2xl mx-auto space-y-3">
          <span className="inline-block px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 text-xs font-mono uppercase font-semibold">
            {isEn ? 'NOT CONNECTED' : 'CHƯA KẾT NỐI'}
          </span>
          <p className="font-serif text-lg sm:text-xl font-bold text-ink-primary">
            {isEn
              ? 'Not connected to the review database yet.'
              : 'Chưa kết nối cơ sở dữ liệu đánh giá.'}
          </p>
          <p className="text-sm text-ink-muted font-sans">
            {isEn
              ? 'No fabricated ratings or reviews are displayed while offline. Please visit again or call Hotline 038 285 1688.'
              : 'Hệ thống không hiển thị số liệu hay đánh giá giả lập khi chưa kết nối dữ liệu thực.'}
          </p>
        </div>
      ) : (
        <ReviewShowcase3
          comments={comments}
          settings={s}
          layoutVariant={c?.sectionLayouts?.['reviews-reviewsList'] === '3-cols' ? '3-cols' : '2-cols'}
        />
      )}
    </section>
  );

  // 3. Submission Form
  const renderSubmissionForm = () => (
    <section key="submissionForm" id="feedback-form" className="py-16 sm:py-24 px-4 sm:px-8 max-w-4xl mx-auto">
      <div className="p-8 sm:p-12 bg-white dark:bg-forest-900 rounded-3xl border border-forest-200 dark:border-forest-700 shadow-elevated space-y-6">
        <div className="text-center space-y-2 max-w-md mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-forest-100 dark:bg-forest-800 text-accent-botanical text-xs uppercase font-sans font-bold">
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>{isEn ? 'GUEST FEEDBACK' : 'Ý KIẾN ĐÓNG GÓP'}</span>
          </div>
          <h2 className="font-serif text-3xl font-bold text-ink-primary">
            {reviewsPrompt}
          </h2>
          <p className="text-sm text-ink-muted font-sans">
            {isEn
              ? 'Your feedback helps Cẩm Cù House preserve our botanical sanctuary and serve you better.'
              : 'Mỗi lời góp ý là nguồn động viên quý giá để Cẩm Cù House ngày càng hoàn thiện không gian sinh thái.'}
          </p>
        </div>

        {submitSuccess ? (
          <div className="p-6 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-center space-y-2 animate-fadeIn">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
            <h3 className="font-serif font-bold text-lg text-emerald-900 dark:text-emerald-200">
              {isEn ? 'Thank you for your review!' : 'Cảm ơn bạn đã gửi cảm nhận!'}
            </h3>
            <p className="text-sm font-sans text-emerald-700 dark:text-emerald-300">
              {isEn
                ? (c?.reviewsThankYouEn || 'Your feedback has been received and will be displayed after editorial review.')
                : (c?.reviewsThankYou || 'Cảm nhận của bạn đã được gửi thành công và sẽ hiển thị trên website sau khi được kiểm duyệt.')}
            </p>
            <button
              onClick={() => setSubmitSuccess(false)}
              className="mt-3 text-sm font-sans text-accent-botanical underline hover:text-forest-800 font-semibold"
            >
              {isEn ? 'Submit another review' : 'Gửi thêm đánh giá khác'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMessage && (
              <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-300 rounded-xl text-sm font-sans flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {cooldownRemaining > 0 && (
              <div className="p-3 bg-amber-50/90 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 rounded-xl text-sm font-sans flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-medium">
                  <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 animate-pulse" />
                  <span>{isEn ? 'Anti-spam protection active:' : 'Hệ thống bảo vệ đang bật:'}</span>
                </span>
                <span className="font-bold font-sans px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/60 border border-amber-300 dark:border-amber-600">
                  {isEn ? `Wait ${cooldownRemaining}s to submit again...` : `Đợi ${cooldownRemaining}s để gửi tiếp...`}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="review-author-name" className="block text-xs font-sans text-ink-muted uppercase tracking-wider font-semibold">
                    {isEn ? 'Your Full Name *' : 'Họ và tên của bạn *'}
                  </label>
                  <span className={`text-xs font-sans ${authorName.length > 80 ? 'text-red-500 font-bold' : 'text-ink-muted'}`}>
                    {authorName.length}/80
                  </span>
                </div>
                <input
                  id="review-author-name"
                  name="authorName"
                  type="text"
                  required
                  maxLength={80}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder={isEn ? 'e.g. John Doe' : 'Ví dụ: Nguyễn Văn An'}
                  className="w-full px-4 py-2.5 bg-forest-50 dark:bg-forest-950 rounded-xl border border-forest-200 dark:border-forest-700 text-sm text-ink-primary focus:outline-none focus:border-accent-botanical font-sans"
                />
              </div>

              <div>
                <label htmlFor="review-visit-date" className="block text-xs font-sans text-ink-muted uppercase tracking-wider mb-1 font-semibold">
                  {isEn ? 'Visit Date / Timing' : 'Thời gian ghé quán'}
                </label>
                <input
                  id="review-visit-date"
                  name="visitDate"
                  type="text"
                  maxLength={60}
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  placeholder={isEn ? 'e.g. November 2026' : 'Ví dụ: Chiều Thứ Bảy vừa qua'}
                  className="w-full px-4 py-2.5 bg-forest-50 dark:bg-forest-950 rounded-xl border border-forest-200 dark:border-forest-700 text-sm text-ink-primary focus:outline-none focus:border-accent-botanical font-sans"
                />
              </div>
            </div>

            <div>
              <label id="review-rating-label" htmlFor="review-rating-5" className="block text-xs font-sans text-ink-muted uppercase tracking-wider mb-1.5 font-semibold">
                {isEn ? 'Your Rating (1 to 5 Stars)' : 'Mức độ hài lòng của bạn'}
              </label>
              <div role="group" aria-labelledby="review-rating-label" className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    id={`review-rating-${num}`}
                    name="rating"
                    type="button"
                    onClick={() => setRating(num)}
                    aria-label={isEn ? `Rate ${num} out of 5 stars` : `Đánh giá ${num} trên 5 sao`}
                    aria-pressed={rating === num}
                    className={`p-2 rounded-xl border transition-all ${
                      rating >= num
                        ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 text-amber-500'
                        : 'bg-forest-50/70 dark:bg-forest-800 border-forest-200 dark:border-forest-700 text-ink-muted'
                    }`}
                  >
                    <Star className={`w-5 h-5 ${rating >= num ? 'fill-amber-400' : ''}`} />
                  </button>
                ))}
                <span className="text-sm font-sans text-accent-earth font-bold ml-2">
                  {rating} / 5 {isEn ? 'Stars' : 'Sao'}
                </span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="review-content" className="block text-xs font-sans text-ink-muted uppercase tracking-wider font-semibold">
                  {isEn ? 'Your Detailed Experience *' : 'Cảm nhận chi tiết về không gian & đồ uống *'}
                </label>
                <span
                  className={`text-xs font-sans ${
                    content.length > 1200
                      ? 'text-red-500 font-bold'
                      : content.length > 0 && content.length < 10
                      ? 'text-amber-600 dark:text-amber-400 font-semibold'
                      : 'text-ink-muted'
                  }`}
                >
                  {content.length}/1200 {content.length > 0 && content.length < 10 && (isEn ? '(Min 10)' : '(Tối thiểu 10)')}
                </span>
              </div>
              <textarea
                id="review-content"
                name="content"
                rows={4}
                required
                maxLength={1200}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={
                  isEn
                    ? 'Share your thoughts about the natural stream, salted coffee, atmosphere, or staff...'
                    : 'Chia sẻ ấn tượng của bạn về con suối, tách cà phê muối, đĩa sinh tố bơ hay thái độ phục vụ...'
                }
                className="w-full px-4 py-2.5 bg-forest-50 dark:bg-forest-950 rounded-xl border border-forest-200 dark:border-forest-700 text-sm text-ink-primary focus:outline-none focus:border-accent-botanical font-sans"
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
              <div className="text-sm font-sans text-ink-muted text-left">
                {cooldownRemaining > 0 && (
                  <span className="text-amber-600 dark:text-amber-400 font-medium">
                    {isEn ? `Wait ${cooldownRemaining}s to submit again...` : `Đợi ${cooldownRemaining}s để gửi tiếp...`}
                  </span>
                )}
              </div>

              <MagneticButton
                type="submit"
                disabled={submitting || cooldownRemaining > 0 || !challengeState.isValid}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-accent-botanical hover:bg-forest-800 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-sm font-sans font-bold transition-all shadow-subtle active:scale-95"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {submitting
                    ? isEn
                      ? 'Submitting...'
                      : 'Đang gửi...'
                    : cooldownRemaining > 0
                    ? isEn
                      ? `Wait ${cooldownRemaining}s...`
                      : `Đợi ${cooldownRemaining}s để gửi tiếp...`
                    : isEn
                    ? 'Submit Review'
                    : 'Gửi cảm nhận'}
                </span>
              </MagneticButton>
            </div>
            <div className="pt-2 flex items-center gap-2 text-sm text-ink-muted">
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
    </section>
  );

  return (
    <main className="min-h-screen pt-[72px] bg-paper text-ink-primary">
      {reviewsOrder.map((sectionId) => {
        if (!isSectionVisible(sectionId)) return null;
        switch (sectionId) {
          case 'header':
            return renderHeader();
          case 'reviewsList':
            return renderReviewsList();
          case 'submissionForm':
            return renderSubmissionForm();
          default:
            return null;
        }
      })}

      <FooterSection />
    </main>
  );
}
