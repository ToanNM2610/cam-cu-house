import React from 'react';
import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { ArrowLeft, Calendar, Tag, PhoneCall, MapPin } from 'lucide-react';
import FooterSection from '@/components/home/FooterSection';
import type { Metadata } from 'next';

interface PostDetailProps {
  params: { slug: string };
}

export const dynamic = 'force-dynamic';

async function getPostOrEventBySlug(slug: string) {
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
    // ignore
  }
  return null;
}

export async function generateMetadata({ params }: PostDetailProps): Promise<Metadata> {
  const siteContent = await prisma.siteContent.findUnique({ where: { id: 'default' } }).catch(() => null);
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
  const siteContent = await prisma.siteContent.findUnique({ where: { id: 'default' } }).catch(() => null);
  if (siteContent?.showPageNews === false) {
    notFound();
  }

  const resolved = await getPostOrEventBySlug(params.slug);
  if (!resolved) {
    notFound();
  }
  const post = resolved.record;

  const relatedPosts = await prisma.post
    .findMany({
      where: {
        published: true,
        NOT: { id: post.id },
      },
      orderBy: { sortOrder: 'asc' },
      take: 3,
    })
    .catch(() => []);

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
              <span className="inline-flex items-center gap-1.5 text-ink-muted">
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
            <figcaption className="px-4 py-2.5 text-xs font-mono text-ink-muted border-t border-forest-200/60 dark:border-forest-700/60">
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
                      <span className="inline-block text-[10px] font-mono uppercase font-bold px-2.5 py-0.5 rounded-full bg-forest-100 dark:bg-forest-800 text-accent-botanical dark:text-emerald-300">
                        {relBadge}
                      </span>
                      <h3 className="font-serif text-base font-bold text-ink-primary line-clamp-2">
                        {relTitle}
                      </h3>
                    </div>
                    {relDate && (
                      <span className="text-xs font-mono text-ink-muted">{relDate}</span>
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
