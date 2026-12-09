import React from 'react';
import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { isDatabaseReachable } from '@/lib/db-health';
import { ArrowLeft, Calendar, Tag, PhoneCall, MapPin } from 'lucide-react';
import FooterSection from '@/components/home/FooterSection';
import { initialDbData } from '@/lib/seedData';
import type { Metadata } from 'next';

interface PostDetailProps {
  params: { slug: string };
}

export const dynamic = 'force-dynamic';

const LEGACY_EVENT_FALLBACKS: Record<
  string,
  {
    titleVi: string;
    titleEn: string;
    subtitleVi: string;
    subtitleEn: string;
    dateLabelVi: string;
    dateLabelEn: string;
    badgeVi: string;
    badgeEn: string;
    contentVi: string;
    contentEn: string;
    imageUrl?: string;
  }
> = {
  'evt-01': {
    titleVi: 'Đêm Nhạc & Không Gian Đêm Cuối Tuần Bên Suối',
    titleEn: 'Streamside Evening Gatherings & Weekend Nights',
    subtitleVi: 'Thứ 6 – Chủ Nhật • 07:00 – 22:00',
    subtitleEn: 'Friday – Sunday • 07:00 – 22:00',
    dateLabelVi: 'Cuối tuần bên suối',
    dateLabelEn: 'Weekends by the stream',
    badgeVi: 'Nhịp sống cuối tuần',
    badgeEn: 'Weekend Highlight',
    contentVi:
      'Vào mỗi dịp cuối tuần từ Thứ 6 đến Chủ Nhật (mở cửa tới 22:00), không gian bên bờ suối Cẩm Cù House được thắp sáng bởi ánh đèn vàng ấm áp hòa cùng tiếng suối đá róc rách giữa thung lũng Đông Gia Nghĩa.\n\nQuý khách có thể thưởng thức cà phê rang củi mộc, cacao nóng hoặc liên hệ đặt trước tiệc BBQ gia đình bên bờ suối qua Hotline 038 285 1688.',
    contentEn:
      'Every Friday through Sunday (open until 22:00), our streamside sanctuary glows with warm lantern light beside the gently flowing brook in Dong Gia Nghia.\n\nGuests are invited to savor wood-roasted basalt coffee, warm artisan cocoa, or reserve a cozy family BBQ gathering via Hotline 038 285 1688.',
    imageUrl: '/uploads/gallery/fig-26.jpg',
  },
  'evt-02': {
    titleVi: 'Mùa Bơ Sáp Đắk Nông',
    titleEn: 'Dak Nong Butter Avocado Season',
    subtitleVi: 'Đặc sản trứ danh từ vườn nhà Gia Nghĩa',
    subtitleEn: 'Celebrated local specialty from Gia Nghia orchards',
    dateLabelVi: 'Phục vụ theo mùa',
    dateLabelEn: 'Seasonal Harvest',
    badgeVi: 'Đặc sản mùa vụ',
    badgeEn: 'Seasonal Harvest',
    contentVi:
      'Thưởng thức những ly sinh tố bơ sáp và sinh tố bơ sầu riêng béo ngậy được tuyển chọn kỹ càng từ những vườn bơ hữu cơ địa phương tại Gia Nghĩa, Đắk Nông.',
    contentEn:
      'Enjoy luscious butter avocado and durian smoothies freshly crafted from selected local organic orchards in Gia Nghia, Dak Nong.',
    imageUrl: '/uploads/gallery/fig-19.jpg',
  },
  'evt-03': {
    titleVi: 'Buổi Sáng Bình Minh Bên Suối',
    titleEn: 'Morning Sunrise Beside the Stream',
    subtitleVi: '07:00 – 09:00 Mỗi Ngày',
    subtitleEn: '07:00 – 09:00 Daily',
    dateLabelVi: 'Mỗi ngày (07:00 – 09:00)',
    dateLabelEn: 'Daily (07:00 – 09:00)',
    badgeVi: 'Nhịp sống sớm mai',
    badgeEn: 'Morning Ritual',
    contentVi:
      'Đón chào ngày mới trong lành bên bờ suối với cà phê Robusta rang củi mộc truyền thống và điểm tâm sáng nóng hổi.',
    contentEn:
      'Welcome the fresh new morning beside the cool stream with traditional wood-roasted Robusta coffee and warm breakfast.',
    imageUrl: '/uploads/gallery/fig-15.jpg',
  },
};

function findFallbackPostOrEvent(slug: string) {
  const fromEvents = (initialDbData.events || []).find((e) => e.id === slug);
  if (fromEvents) {
    const now = new Date('2026-01-01T00:00:00.000Z');
    return {
      kind: 'post' as const,
      record: {
        id: fromEvents.id,
        slug: fromEvents.id,
        titleVi: fromEvents.title,
        titleEn: fromEvents.titleEn || fromEvents.title,
        subtitleVi: fromEvents.subtitle,
        subtitleEn: fromEvents.subtitleEn || fromEvents.subtitle,
        dateLabelVi: fromEvents.dateOrSchedule,
        dateLabelEn: fromEvents.dateOrScheduleEn || fromEvents.dateOrSchedule,
        badgeVi: fromEvents.badge || 'Tin tức',
        badgeEn: fromEvents.badgeEn || fromEvents.badge || 'News',
        contentVi: fromEvents.description,
        contentEn: fromEvents.descriptionEn || fromEvents.description,
        seoTitleVi: null,
        seoTitleEn: null,
        seoDescVi: null,
        seoDescEn: null,
        imageUrl: fromEvents.imageUrl || null,
        createdAt: now,
        updatedAt: now,
      },
    };
  }

  const fromStories = (initialDbData.stories || []).find((s) => s.id === slug);
  if (fromStories) {
    const now = new Date('2026-01-01T00:00:00.000Z');
    return {
      kind: 'post' as const,
      record: {
        id: fromStories.id,
        slug: fromStories.id,
        titleVi: fromStories.title,
        titleEn: fromStories.titleEn || fromStories.title,
        subtitleVi: fromStories.summary,
        subtitleEn: fromStories.summaryEn || fromStories.summary,
        dateLabelVi: fromStories.date,
        dateLabelEn: fromStories.dateEn || fromStories.date,
        badgeVi: fromStories.badge || 'Câu chuyện',
        badgeEn: fromStories.badgeEn || fromStories.badge || 'Story',
        contentVi: fromStories.content,
        contentEn: fromStories.contentEn || fromStories.content,
        seoTitleVi: null,
        seoTitleEn: null,
        seoDescVi: null,
        seoDescEn: null,
        imageUrl: fromStories.imageUrl || null,
        createdAt: now,
        updatedAt: now,
      },
    };
  }

  const legacy = LEGACY_EVENT_FALLBACKS[slug];
  if (legacy) {
    const now = new Date('2026-01-01T00:00:00.000Z');
    return {
      kind: 'event' as const,
      record: {
        id: slug,
        slug,
        ...legacy,
        seoTitleVi: null,
        seoTitleEn: null,
        seoDescVi: null,
        seoDescEn: null,
        imageUrl: legacy.imageUrl || null,
        createdAt: now,
        updatedAt: now,
      },
    };
  }

  return null;
}

async function getPostOrEventBySlug(slug: string) {
  if (await isDatabaseReachable()) {
    try {
      const post = await prisma.post.findFirst({
        where: {
          OR: [{ slug }, { id: slug }],
          published: true,
        },
      });
      if (post) return { kind: 'post' as const, record: post };

      const event = await prisma.eventPost.findFirst({
        where: { id: slug, active: true },
      });
      if (event) {
      return {
        kind: 'event' as const,
        record: {
          id: event.id,
          slug: event.id,
          titleVi: event.title,
          titleEn: event.titleEn || event.title,
          subtitleVi: event.subtitle,
          subtitleEn: event.subtitleEn || event.subtitle,
          dateLabelVi: event.dateOrSchedule,
          dateLabelEn: event.dateOrScheduleEn || event.dateOrSchedule,
          badgeVi: event.badge || 'Sự kiện',
          badgeEn: event.badgeEn || event.badge || 'Event',
          contentVi: event.description,
          contentEn: event.descriptionEn || event.description,
          seoTitleVi: null,
          seoTitleEn: null,
          seoDescVi: null,
          seoDescEn: null,
          imageUrl: event.imageUrl,
          createdAt: event.createdAt,
          updatedAt: event.updatedAt,
        },
      };
    }
    } catch {
      // fallback below when DB is offline
    }
  }
  return findFallbackPostOrEvent(slug);
}

export async function generateMetadata({ params }: PostDetailProps): Promise<Metadata> {
  const dbReady = await isDatabaseReachable();
  const siteContent = dbReady
    ? await prisma.siteContent.findUnique({ where: { id: 'default' } }).catch(() => null)
    : null;
  if (siteContent?.showPageNews === false) {
    return { title: 'Trang không khả dụng — Cẩm Cù House' };
  }
  const resolved = await getPostOrEventBySlug(params.slug);
  if (!resolved) return { title: 'Bài viết không tồn tại — Cẩm Cù House' };
  const post = resolved.record;
  const isEn = headers().get('x-locale') === 'en';
  return {
    title: isEn
      ? post.seoTitleEn || `${post.titleEn} — Cẩm Cù House`
      : post.seoTitleVi || `${post.titleVi} — Cẩm Cù House`,
    description: isEn
      ? post.seoDescEn || post.subtitleEn || post.contentEn.slice(0, 155)
      : post.seoDescVi || post.subtitleVi || post.contentVi.slice(0, 155),
    openGraph: post.imageUrl ? { images: [{ url: post.imageUrl }] } : undefined,
  };
}

export default async function NewsArticleDetailPage({ params }: PostDetailProps) {
  const dbReady = await isDatabaseReachable();
  const siteContent = dbReady
    ? await prisma.siteContent.findUnique({ where: { id: 'default' } }).catch(() => null)
    : null;
  if (siteContent?.showPageNews === false) {
    notFound();
  }

  const resolved = await getPostOrEventBySlug(params.slug);
  if (!resolved) {
    notFound();
  }
  const post = resolved.record;

  const dbRelated = dbReady
    ? await prisma.post
        .findMany({
          where: {
            published: true,
            NOT: { id: post.id },
          },
          orderBy: { sortOrder: 'asc' },
          take: 3,
        })
        .catch(() => [])
    : [];

  const relatedPosts =
    dbRelated.length > 0
      ? dbRelated
      : (initialDbData.events || [])
          .filter((e) => e.active && e.id !== post.id && e.id !== post.slug)
          .slice(0, 3)
          .map((e) => ({
            id: e.id,
            slug: e.id,
            titleVi: e.title,
            titleEn: e.titleEn || e.title,
            badgeVi: e.badge,
            badgeEn: e.badgeEn || e.badge,
            dateLabelVi: e.dateOrSchedule,
            dateLabelEn: e.dateOrScheduleEn || e.dateOrSchedule,
          }));

  const isEn = headers().get('x-locale') === 'en';
  const title = isEn ? post.titleEn : post.titleVi;
  const subtitle = isEn ? post.subtitleEn : post.subtitleVi;
  const dateLabel = isEn ? post.dateLabelEn : post.dateLabelVi;
  const badge = isEn ? post.badgeEn || 'Dispatch' : post.badgeVi || 'Bản tin';
  const body = isEn ? post.contentEn : post.contentVi;
  const dualAddress = isEn
    ? 'Alley 437 Hung Vuong, Dong Gia Nghia, Lam Dong (Former Nghia Trung Ward, Gia Nghia City, Dak Nong)'
    : 'Hẻm 437 Hùng Vương, Đông Gia Nghĩa, Lâm Đồng (P. Nghĩa Trung, TP. Gia Nghĩa, Đắk Nông cũ)';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description: subtitle || body.slice(0, 150),
    image: post.imageUrl || undefined,
    datePublished: post.createdAt.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    author: { '@type': 'Organization', name: 'Cẩm Cù House' },
  };

  return (
    <main className="min-h-screen pt-[72px] bg-paper text-ink-primary">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <article className="py-14 sm:py-20 px-4 sm:px-8 max-w-4xl mx-auto">
        <div className="mb-8">
          <Link
            href={isEn ? '/en/news' : '/tin-tuc'}
            className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-accent-botanical hover:underline font-bold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isEn ? 'Back to News & FAQ' : 'Quay lại Tin tức & FAQ'}</span>
          </Link>
        </div>

        <header className="space-y-4 pb-8 border-b border-forest-200/80 dark:border-forest-700/80">
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono uppercase tracking-wider">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-accent-botanical text-white font-semibold">
              <Tag className="w-3 h-3" />
              {badge}
            </span>
            {dateLabel && (
              <span className="inline-flex items-center gap-1.5 text-sm font-sans normal-case text-ink-muted">
                <Calendar className="w-3.5 h-3.5 text-accent-earth" />
                {dateLabel}
              </span>
            )}
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-ink-primary leading-tight">
            {title}
          </h1>

          {subtitle && (
            <p className="font-serif text-lg sm:text-xl italic text-ink-muted leading-relaxed">
              {subtitle}
            </p>
          )}
        </header>

        {post.imageUrl && (
          <figure className="my-8 overflow-hidden rounded-md border border-forest-200/80 dark:border-forest-700/80 bg-moss-soft">
            <img
              src={post.imageUrl}
              alt={title}
              className="w-full aspect-[3/2] object-cover"
            />
            <figcaption className="px-4 py-2.5 text-sm font-sans text-ink-muted border-t border-forest-200/60 dark:border-forest-700/60">
              Cẩm Cù House · {dualAddress} · 11.99° N, 107.69° E
            </figcaption>
          </figure>
        )}

        <div className="py-4 space-y-4 text-[15px] sm:text-base text-ink-primary leading-relaxed whitespace-pre-line font-sans">
          {body}
        </div>

        <div className="mt-12 p-6 rounded-md bg-moss-soft border border-forest-200 dark:border-forest-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-serif text-lg font-bold text-ink-primary">
              {isEn ? 'Visit Cẩm Cù House Beside the Stream' : 'Ghé Cẩm Cù House Bên Dòng Suối Mát'}
            </p>
            <p className="text-sm text-ink-muted flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-accent-earth shrink-0" />
              <span>{dualAddress}</span>
            </p>
          </div>
          <a
            href="tel:0382851688"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-accent-botanical text-white text-sm font-sans font-semibold whitespace-nowrap hover:opacity-95 transition-opacity"
          >
            <PhoneCall className="w-4 h-4" />
            <span>Hotline: 0382 851 688</span>
          </a>
        </div>

        {/* Related Posts */}
        {relatedPosts.length > 0 && (
          <section className="mt-14 pt-10 border-t border-forest-200/80 dark:border-forest-700/80 space-y-6">
            <h2 className="font-serif text-2xl font-bold text-ink-primary">
              {isEn ? 'Related Articles' : 'Bài Viết Liên Quan'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {relatedPosts.map((rel) => {
                const relTitle = isEn ? rel.titleEn || rel.titleVi : rel.titleVi;
                const relBadge = isEn ? rel.badgeEn || 'Dispatch' : rel.badgeVi || 'Bản tin';
                const relDate = isEn ? rel.dateLabelEn || rel.dateLabelVi : rel.dateLabelVi;
                return (
                  <Link
                    key={rel.id}
                    href={isEn ? `/en/news/${rel.slug}` : `/tin-tuc/${rel.slug}`}
                    className="p-5 rounded-2xl bg-white dark:bg-forest-900 border border-forest-200 dark:border-forest-700 hover:border-accent-botanical transition-colors flex flex-col justify-between gap-3 shadow-subtle"
                  >
                    <div className="space-y-2">
                      <span className="inline-block text-xs font-mono uppercase font-bold px-2.5 py-0.5 rounded-full bg-forest-100 dark:bg-forest-800 text-accent-botanical dark:text-emerald-300">
                        {relBadge}
                      </span>
                      <h3 className="font-serif text-base font-bold text-ink-primary line-clamp-2">
                        {relTitle}
                      </h3>
                    </div>
                    {relDate && (
                      <span className="text-sm font-sans text-ink-muted">{relDate}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </article>

      <FooterSection />
    </main>
  );
}
