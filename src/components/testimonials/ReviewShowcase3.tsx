'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, CheckCircle2, Calendar, Quote, MessageSquarePlus } from 'lucide-react';
import { GuestComment, CafeSettings } from '@/types';
import { useApp } from '@/context/AppContext';
import { InteractiveTiltCard } from '@/components/motion/VividMotion';

interface ReviewShowcase3Props {
  comments: GuestComment[];
  settings?: Partial<CafeSettings>;
  layoutVariant?: '2-cols' | '3-cols';
}

// Utility: Fisher-Yates shuffle
function shuffleArray<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export default function ReviewShowcase3({ comments, settings, layoutVariant = '3-cols' }: ReviewShowcase3Props) {
  const { language } = useApp();
  const isEn = language === 'en';

  // Approved comments only (100% authentic, status === "APPROVED")
  const approved = useMemo(() => {
    return (comments || []).filter((c) => c.status === 'APPROVED');
  }, [comments]);

  // Mode and interval strictly controlled by Admin settings
  const isManualMode = settings?.reviewDisplayMode === 'MANUAL';
  const intervalSec = Math.min(30, Math.max(3, settings?.reviewAutoIntervalSec || 6));

  const [currentIds, setCurrentIds] = useState<string[]>([]);
  const [isHovered, setIsHovered] = useState(false);

  // Pick initial trio based on Admin settings
  const pickInitialTrio = useCallback(() => {
    if (approved.length === 0) return [];
    if (approved.length <= 3) return approved.map((c) => c.id);

    // MANUAL mode: Strictly prefer Admin-pinned reviews (isFeatured: true)
    if (isManualMode) {
      const featured = approved.filter((c) => c.isFeatured);
      const nonFeatured = approved.filter((c) => !c.isFeatured);
      const combined = [...featured, ...nonFeatured];
      return combined.slice(0, 3).map((c) => c.id);
    }

    // AUTO_RANDOM mode: Random 3 distinct reviews
    const shuffled = shuffleArray(approved);
    return shuffled.slice(0, 3).map((c) => c.id);
  }, [approved, isManualMode]);

  // Initialize or re-sync when settings or comments change
  useEffect(() => {
    if (approved.length > 0) {
      setCurrentIds(pickInitialTrio());
    }
  }, [approved, pickInitialTrio]);

  // Draw 3 fresh random reviews (only in AUTO_RANDOM mode)
  const drawNextRandom = useCallback(() => {
    if (approved.length <= 3 || isManualMode) return;

    let nextIds: string[] = [];
    let attempts = 0;
    const currentSet = new Set(currentIds);

    do {
      const shuffled = shuffleArray(approved);
      nextIds = shuffled.slice(0, 3).map((c) => c.id);
      attempts++;
    } while (
      attempts < 10 &&
      nextIds.length === 3 &&
      nextIds.every((id) => currentSet.has(id)) &&
      approved.length > 3
    );

    setCurrentIds(nextIds);
  }, [approved, currentIds, isManualMode]);

  // Silent automatic rotation timer (AUTO_RANDOM mode only, quietly paused on hover)
  useEffect(() => {
    if (isManualMode || isHovered || approved.length <= 3) {
      return;
    }

    const interval = setInterval(() => {
      drawNextRandom();
    }, intervalSec * 1000);

    return () => clearInterval(interval);
  }, [isManualMode, isHovered, intervalSec, approved.length, drawNextRandom]);

  // Resolve active 3 comment objects
  const activeReviews = useMemo(() => {
    if (approved.length === 0) return [];
    if (approved.length <= 3) return approved;

    if (isManualMode) {
      const featured = approved.filter((c) => c.isFeatured);
      const nonFeatured = approved.filter((c) => !c.isFeatured);
      return [...featured, ...nonFeatured].slice(0, 3);
    }

    const map = new Map(approved.map((c) => [c.id, c]));
    const list = currentIds.map((id) => map.get(id)).filter(Boolean) as GuestComment[];
    return list.length === 3 ? list : approved.slice(0, 3);
  }, [approved, currentIds, isManualMode]);

  if (approved.length === 0) {
    return (
      <div className="py-12 sm:py-16 px-6 text-center bg-white dark:bg-forest-900 rounded-3xl border border-forest-200 dark:border-forest-700 shadow-subtle max-w-2xl mx-auto space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-forest-100 dark:bg-forest-800 text-accent-botanical flex items-center justify-center mx-auto">
          <MessageSquarePlus className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <p className="font-serif text-lg sm:text-xl font-bold text-ink-primary">
            {isEn
              ? 'No reviews from guests yet — Be the first to share your authentic experience below!'
              : 'Chưa có đánh giá nào từ thực khách — Hãy là người đầu tiên chia sẻ trải nghiệm thực tế của bạn bên dưới!'}
          </p>
          <p className="text-sm text-ink-muted">
            {isEn
              ? 'Every piece of genuine feedback helps us nurture our botanical streamside sanctuary.'
              : 'Mỗi đánh giá thực tế của bạn là nguồn động viên quý báu giúp Cẩm Cù House ngày càng hoàn thiện.'}
          </p>
        </div>
        <div className="pt-2">
          <Link
            href={isEn ? '/en/reviews#feedback-form' : '/khach-hang#feedback-form'}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent-botanical hover:bg-forest-800 text-white font-sans text-sm font-semibold transition-all shadow-subtle active:scale-95"
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>{isEn ? 'Share Your Experience' : 'Gửi Cảm Nhận Ngay'}</span>
          </Link>
        </div>
      </div>
    );
  }

  const transitionKey = activeReviews.map((r) => r.id).join('-');

  const gridLayoutClass =
    activeReviews.length === 1
      ? 'max-w-lg mx-auto w-full'
      : layoutVariant === '2-cols' || activeReviews.length === 2
      ? 'grid grid-cols-1 md:grid-cols-2 max-w-5xl mx-auto gap-6 items-stretch'
      : 'grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch';

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={transitionKey}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className={gridLayoutClass}
        >
          {activeReviews.map((rev, idx) => (
            <motion.div
              key={rev.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.05 }}
              className="h-full flex"
            >
              <InteractiveTiltCard maxTilt={2.5} spotlight={true} className="w-full h-full flex">
                <div className="w-full h-full p-7 rounded-3xl border border-forest-200 dark:border-forest-700 bg-white dark:bg-forest-900 shadow-subtle hover:shadow-elevated transition-all flex flex-col justify-between relative group overflow-hidden">
                  {/* Decorative Quote Mark strictly at BOTTOM-RIGHT so it never overlaps top date */}
                  <Quote className="absolute right-4 bottom-4 w-16 h-16 text-forest-100 dark:text-forest-800 pointer-events-none -rotate-12 transition-transform group-hover:scale-110 opacity-30 select-none z-0" />

                  <div className="space-y-4 relative z-10">
                    {/* Top Meta: Stars on Left, Clean Date Badge on Right */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center text-amber-500 gap-0.5">
                        {[...Array(rev.rating || 5)].map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                        ))}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {rev.isFeatured && (
                          <span className="text-xs uppercase font-mono font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                            ★ {isEn ? 'Featured' : 'Nổi bật'}
                          </span>
                        )}
                        <span className="text-sm font-sans text-ink-muted flex items-center gap-1 bg-forest-50 dark:bg-forest-800 px-2.5 py-0.5 rounded-md border border-forest-100 dark:border-forest-700">
                          <Calendar className="w-3.5 h-3.5 text-accent-botanical" />
                          <span>{rev.visitDate || (isEn ? 'Recent visit' : 'Gần đây')}</span>
                        </span>
                      </div>
                    </div>

                    {/* Review Quote Body */}
                    <p className="font-serif italic text-sm sm:text-base text-ink-primary leading-relaxed my-2 line-clamp-4">
                      &ldquo;{isEn && (rev as any).contentEn ? (rev as any).contentEn : (rev.content || (rev as any).contentVi)}&rdquo;
                    </p>

                    {/* Admin Reply (if present) */}
                    {((rev as any).replyVi || (rev as any).replyEn) && (
                      <div className="mt-2 p-3 rounded-xl bg-forest-50 dark:bg-forest-800/80 border border-forest-200/80 dark:border-forest-700 text-sm font-sans space-y-1">
                        <span className="font-bold text-accent-botanical dark:text-emerald-300 block">
                          {isEn ? 'Reply from Cẩm Cù House:' : 'Phản hồi từ Cẩm Cù House:'}
                        </span>
                        <p className="text-ink-muted leading-relaxed">
                          {isEn && (rev as any).replyEn
                            ? (rev as any).replyEn
                            : ((rev as any).replyVi || (rev as any).replyEn)}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Bottom Author Card */}
                  <div className="pt-4 border-t border-forest-100 dark:border-forest-800/80 flex items-center justify-between relative z-10 mt-4">
                    <div>
                      <span className="font-serif font-bold text-base text-ink-primary block leading-snug">
                        {rev.authorName}
                      </span>
                      <span className="text-sm font-sans text-emerald-700 dark:text-emerald-400 flex items-center gap-1 mt-0.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isEn ? 'Verified Guest' : 'Thực khách xác thực'}</span>
                      </span>
                    </div>

                    <span className="text-xs font-mono text-ink-muted uppercase tracking-wider">
                      Cẩm Cù House
                    </span>
                  </div>
                </div>
              </InteractiveTiltCard>
            </motion.div>
          ))}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
