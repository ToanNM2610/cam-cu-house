import { MetadataRoute } from 'next';
import { prisma } from '@/lib/prisma';
import { initialDbData } from '@/lib/seedData';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://camcuhouse.online';

  let siteContent: {
    showPageAbout: boolean;
    showPageSpace: boolean;
    showPageMenu: boolean;
    showPageReviews: boolean;
    showPageNews: boolean;
    showPageContact: boolean;
  } | null = null;
  let pageConfigMap = new Map<string, boolean>();

  try {
    const [sc, pcs] = await Promise.all([
      prisma.siteContent
        .findUnique({
          where: { id: 'default' },
          select: {
            showPageAbout: true,
            showPageSpace: true,
            showPageMenu: true,
            showPageReviews: true,
            showPageNews: true,
            showPageContact: true,
          },
        })
        .catch(() => null),
      prisma.pageConfig
        .findMany({ select: { pageKey: true, enabled: true } })
        .catch(() => []),
    ]);
    siteContent = sc;
    pageConfigMap = new Map(pcs.map((p) => [p.pageKey, p.enabled]));
  } catch {
    // fallback to all visible
  }

  const isPageEnabled = (pageKey: string, scFlag?: boolean) =>
    (scFlag ?? true) && (pageConfigMap.get(pageKey) ?? true);

  const routePairs = [
    { key: 'home', enabled: isPageEnabled('home'), vi: '', en: '', priority: 1.0, freq: 'daily' as const },
    { key: 'about', enabled: isPageEnabled('about', siteContent?.showPageAbout), vi: '/gioi-thieu', en: '/about', priority: 0.9, freq: 'weekly' as const },
    { key: 'space', enabled: isPageEnabled('space', siteContent?.showPageSpace), vi: '/khong-gian', en: '/space', priority: 0.9, freq: 'weekly' as const },
    { key: 'menu', enabled: isPageEnabled('menu', siteContent?.showPageMenu), vi: '/thuc-don', en: '/menu', priority: 0.9, freq: 'daily' as const },
    { key: 'reviews', enabled: isPageEnabled('reviews', siteContent?.showPageReviews), vi: '/khach-hang', en: '/reviews', priority: 0.8, freq: 'weekly' as const },
    { key: 'events', enabled: isPageEnabled('news', siteContent?.showPageNews), vi: '/su-kien', en: '/events', priority: 0.8, freq: 'daily' as const },
    { key: 'news', enabled: isPageEnabled('news', siteContent?.showPageNews), vi: '/tin-tuc', en: '/news', priority: 0.8, freq: 'daily' as const },
    { key: 'contact', enabled: isPageEnabled('contact', siteContent?.showPageContact), vi: '/lien-he', en: '/contact', priority: 0.8, freq: 'monthly' as const },
    { key: 'search', enabled: true, vi: '/tim-kiem', en: '/search', priority: 0.7, freq: 'weekly' as const },
  ].filter((r) => r.enabled);

  const sitemapEntries: MetadataRoute.Sitemap = [];

  for (const pair of routePairs) {
    const viUrl = `${baseUrl}${pair.vi || '/'}`;
    const enUrl = `${baseUrl}/en${pair.en}`;

    // VI entry
    sitemapEntries.push({
      url: viUrl,
      lastModified: new Date(),
      changeFrequency: pair.freq,
      priority: pair.priority,
      alternates: {
        languages: {
          vi: viUrl,
          en: enUrl,
          'x-default': viUrl,
        },
      },
    });

    // EN entry
    sitemapEntries.push({
      url: enUrl,
      lastModified: new Date(),
      changeFrequency: pair.freq,
      priority: pair.priority,
      alternates: {
        languages: {
          vi: viUrl,
          en: enUrl,
          'x-default': viUrl,
        },
      },
    });
  }

  // Dynamic CMS-managed Legal Pages, Menu Items & Blog Posts
  try {
    const showNews = isPageEnabled('news', siteContent?.showPageNews);
    const showMenu = isPageEnabled('menu', siteContent?.showPageMenu);
    const [pages, legalPages, posts, menuItems] = await Promise.all([
      prisma.staticPage
        .findMany({
          where: { published: true },
          select: { slug: true, updatedAt: true },
        })
        .catch(() => []),
      prisma.legalPage
        .findMany({
          where: { published: true },
          select: { slug: true, updatedAt: true },
        })
        .catch(() => []),
      showNews
        ? prisma.post
            .findMany({
              where: { published: true },
              select: { slug: true, updatedAt: true },
            })
            .catch(() => [])
        : Promise.resolve([]),
      showMenu
        ? prisma.menuItem
            .findMany({
              where: { isVisible: true },
              select: { id: true, updatedAt: true },
            })
            .catch(() => [])
        : Promise.resolve([]),
    ]);

    const legalSlugs = new Set(legalPages.map((lp) => lp.slug));
    const defaultLegalSlugs = [
      'noi-quy-khong-gian',
      'chinh-sach-bao-mat',
      'chinh-sach-doi-tra',
      'chinh-sach-bao-hanh',
      'chinh-sach-thanh-toan',
      'dieu-khoan-su-dung',
    ];

    for (const lp of legalPages) {
      const viUrl = `${baseUrl}/phap-ly/${lp.slug}`;
      const enUrl = `${baseUrl}/en/phap-ly/${lp.slug}`;
      sitemapEntries.push({
        url: viUrl,
        lastModified: lp.updatedAt,
        changeFrequency: 'monthly',
        priority: 0.6,
        alternates: { languages: { vi: viUrl, en: enUrl, 'x-default': viUrl } },
      });
      sitemapEntries.push({
        url: enUrl,
        lastModified: lp.updatedAt,
        changeFrequency: 'monthly',
        priority: 0.6,
        alternates: { languages: { vi: viUrl, en: enUrl, 'x-default': viUrl } },
      });
    }

    for (const slug of defaultLegalSlugs) {
      if (legalSlugs.has(slug)) continue;
      legalSlugs.add(slug);
      const viUrl = `${baseUrl}/phap-ly/${slug}`;
      const enUrl = `${baseUrl}/en/phap-ly/${slug}`;
      sitemapEntries.push({
        url: viUrl,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.6,
        alternates: { languages: { vi: viUrl, en: enUrl, 'x-default': viUrl } },
      });
      sitemapEntries.push({
        url: enUrl,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.6,
        alternates: { languages: { vi: viUrl, en: enUrl, 'x-default': viUrl } },
      });
    }

    if (showMenu) {
      const resolvedMenu =
        menuItems.length > 0
          ? menuItems.map((m) => ({ id: m.id, updatedAt: m.updatedAt }))
          : initialDbData.menu
              .filter((m) => m.isVisible !== false)
              .map((m) => ({ id: m.id, updatedAt: new Date() }));

      for (const item of resolvedMenu) {
        const viUrl = `${baseUrl}/thuc-don/${encodeURIComponent(item.id)}`;
        const enUrl = `${baseUrl}/en/menu/${encodeURIComponent(item.id)}`;
        sitemapEntries.push({
          url: viUrl,
          lastModified: item.updatedAt,
          changeFrequency: 'weekly',
          priority: 0.7,
          alternates: { languages: { vi: viUrl, en: enUrl, 'x-default': viUrl } },
        });
        sitemapEntries.push({
          url: enUrl,
          lastModified: item.updatedAt,
          changeFrequency: 'weekly',
          priority: 0.7,
          alternates: { languages: { vi: viUrl, en: enUrl, 'x-default': viUrl } },
        });
      }
    }

    for (const post of posts) {
      const viUrl = `${baseUrl}/tin-tuc/${post.slug}`;
      const enUrl = `${baseUrl}/en/news/${post.slug}`;
      sitemapEntries.push({
        url: viUrl,
        lastModified: post.updatedAt,
        changeFrequency: 'weekly',
        priority: 0.7,
        alternates: { languages: { vi: viUrl, en: enUrl, 'x-default': viUrl } },
      });
      sitemapEntries.push({
        url: enUrl,
        lastModified: post.updatedAt,
        changeFrequency: 'weekly',
        priority: 0.7,
        alternates: { languages: { vi: viUrl, en: enUrl, 'x-default': viUrl } },
      });
    }

    for (const p of pages) {
      if (legalSlugs.has(p.slug)) continue;
      const viUrl = `${baseUrl}/p/${p.slug}`;
      const enUrl = `${baseUrl}/en/p/${p.slug}`;

      sitemapEntries.push({
        url: viUrl,
        lastModified: p.updatedAt,
        changeFrequency: 'monthly',
        priority: 0.6,
        alternates: {
          languages: {
            vi: viUrl,
            en: enUrl,
            'x-default': viUrl,
          },
        },
      });

      sitemapEntries.push({
        url: enUrl,
        lastModified: p.updatedAt,
        changeFrequency: 'monthly',
        priority: 0.6,
        alternates: {
          languages: {
            vi: viUrl,
            en: enUrl,
            'x-default': viUrl,
          },
        },
      });
    }
  } catch {
    console.error('[Sitemap] Unable to load CMS pages; returning static routes.');
  }

  return sitemapEntries;
}
