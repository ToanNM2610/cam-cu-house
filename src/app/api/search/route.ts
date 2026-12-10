import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { initialDbData } from '@/lib/seedData';

export const dynamic = 'force-dynamic';

function normalizeVi(str: string | null | undefined): string {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim();
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q')?.trim() || '';

    if (!query || query.length < 2) {
      return NextResponse.json({
        menu: [],
        events: [],
        faqs: [],
        pages: [],
        plates: [],
      });
    }

    const lower = query.toLowerCase();
    const unaccented = normalizeVi(query);

    const matches = (fields: Array<string | null | undefined>) =>
      fields.some((f) => {
        if (!f) return false;
        return f.toLowerCase().includes(lower) || normalizeVi(f).includes(unaccented);
      });

    const [siteContent, pageConfigs] = await Promise.all([
      prisma.siteContent.findUnique({ where: { id: 'default' } }).catch(() => null),
      prisma.pageConfig.findMany({ select: { pageKey: true, enabled: true } }).catch(() => []),
    ]);

    const pageEnabledMap = new Map(pageConfigs.map((p) => [p.pageKey, p.enabled]));
    const showMenu = (siteContent?.showPageMenu ?? true) && (pageEnabledMap.get('menu') ?? true);
    const showSpace = (siteContent?.showPageSpace ?? true) && (pageEnabledMap.get('space') ?? true);
    const showNews = (siteContent?.showPageNews ?? true) && (pageEnabledMap.get('news') ?? true);
    const showFaqs = showNews && (siteContent?.showNewsFaq ?? true);

    const [menuItems, posts, legacyEvents, faqs, legalPages, staticPages, galleryPlates, legacyFigures] = await Promise.all([
      showMenu
        ? prisma.menuItem
            .findMany({
              where: { isVisible: true },
              select: {
                id: true,
                name: true,
                nameVi: true,
                nameEn: true,
                vietnameseTitle: true,
                description: true,
                descVi: true,
                descriptionEn: true,
                descEn: true,
                price: true,
                priceVnd: true,
                priceDisplay: true,
                categoryId: true,
                highlight: true,
                badgeVi: true,
                isAvailable: true,
                inStock: true,
              },
            })
            .catch(() => [])
        : Promise.resolve([]),
      showNews
        ? prisma.post
            .findMany({
              where: { published: true },
              orderBy: { sortOrder: 'asc' },
              select: {
                id: true,
                slug: true,
                titleVi: true,
                titleEn: true,
                subtitleVi: true,
                subtitleEn: true,
                contentVi: true,
                contentEn: true,
                badgeVi: true,
              },
            })
            .catch(() => [])
        : Promise.resolve([]),
      showNews
        ? prisma.eventPost
            .findMany({
              where: { active: true },
              select: {
                id: true,
                title: true,
                titleEn: true,
                subtitle: true,
                description: true,
                badge: true,
              },
            })
            .catch(() => [])
        : Promise.resolve([]),
      showFaqs
        ? prisma.faqItem
            .findMany({
              where: { published: true },
              select: {
                id: true,
                question: true,
                questionVi: true,
                questionEn: true,
                answer: true,
                answerVi: true,
                answerEn: true,
                category: true,
                categoryVi: true,
              },
            })
            .catch(() => [])
        : Promise.resolve([]),
      prisma.legalPage
        .findMany({
          where: { published: true },
          select: {
            id: true,
            slug: true,
            titleVi: true,
            titleEn: true,
            contentVi: true,
            contentEn: true,
          },
        })
        .catch(() => []),
      prisma.staticPage
        .findMany({
          where: { published: true },
          select: {
            id: true,
            slug: true,
            title: true,
            titleEn: true,
            content: true,
            contentEn: true,
          },
        })
        .catch(() => []),
      showSpace
        ? prisma.galleryPlate
            .findMany({
              where: { isVisible: true },
              orderBy: { sortOrder: 'asc' },
              select: {
                id: true,
                code: true,
                titleVi: true,
                titleEn: true,
                captionVi: true,
                captionEn: true,
                chapterTitleVi: true,
                zoneTag: true,
              },
            })
            .catch(() => [])
        : Promise.resolve([]),
      showSpace
        ? prisma.spatialFigure
            .findMany({
              select: {
                id: true,
                titleVi: true,
                titleEn: true,
                chapterTitleVi: true,
                locationVi: true,
                descriptionVi: true,
              },
            })
            .catch(() => [])
        : Promise.resolve([]),
    ]);

    const sourceMenu = menuItems.length > 0 ? menuItems : initialDbData.menu;
    const matchedMenu = sourceMenu
      .filter((m: any) =>
        matches([m.name, m.nameVi, m.vietnameseTitle, m.nameEn, m.description, m.descVi, m.descriptionEn, m.descEn])
      )
      .slice(0, 6)
      .map((m: any) => ({
        id: m.id,
        name: m.name || m.nameVi,
        nameEn: m.nameEn || undefined,
        vietnameseTitle: m.vietnameseTitle || m.nameVi || m.name || '',
        description: m.description || m.descVi || '',
        price: m.price || m.priceVnd,
        priceDisplay: m.priceDisplay || `${Number(m.price || m.priceVnd || 0).toLocaleString('vi-VN')}đ`,
        categoryId: m.categoryId,
        highlight: m.highlight || m.badgeVi || undefined,
        isAvailable: m.isAvailable ?? m.inStock ?? true,
      }));

    const canonicalEvents =
      posts.length > 0
        ? posts.map((p) => ({
            id: p.slug || p.id,
            slug: p.slug,
            title: p.titleVi,
            titleEn: p.titleEn || undefined,
            subtitle: p.subtitleVi || '',
            description: p.contentVi,
            badge: p.badgeVi || 'Tin tức',
          }))
        : legacyEvents.length > 0
        ? legacyEvents
        : initialDbData.events.filter((e) => e.active);

    const matchedEvents = canonicalEvents
      .filter((e) => matches([e.title, e.titleEn, e.subtitle, e.description]))
      .slice(0, 4);

    const sourceFaqs = faqs.length > 0 ? faqs : (initialDbData.faqs || []);
    const matchedFaqs = sourceFaqs
      .filter((f: any) => matches([f.questionVi || f.question, f.questionEn, f.answerVi || f.answer, f.answerEn]))
      .slice(0, 4)
      .map((f: any) => ({
        id: f.id,
        question: f.questionVi || f.question,
        questionEn: f.questionEn || undefined,
        answer: f.answerVi || f.answer,
        answerEn: f.answerEn || undefined,
        category: f.categoryVi || f.category,
      }));

    const legalMapped = legalPages.map((lp) => ({
      id: lp.id,
      slug: lp.slug,
      pageType: 'legal' as const,
      title: lp.titleVi,
      titleEn: lp.titleEn || undefined,
      content: lp.contentVi,
    }));
    const legalSlugSet = new Set(legalMapped.map((lp) => lp.slug));
    const staticMapped = staticPages
      .filter((sp) => !legalSlugSet.has(sp.slug))
      .map((sp) => ({
        id: sp.id,
        slug: sp.slug,
        pageType: 'static' as const,
        title: sp.title,
        titleEn: sp.titleEn || undefined,
        content: sp.content,
      }));

    const canonicalPages =
      legalMapped.length > 0 || staticMapped.length > 0
        ? [...legalMapped, ...staticMapped]
        : (initialDbData.staticPages || []).map((sp) => ({
            id: sp.id,
            slug: sp.slug,
            pageType: 'legal' as const,
            title: sp.title,
            titleEn: sp.titleEn || undefined,
            content: sp.content,
          }));

    const matchedPages = canonicalPages
      .filter((p) => matches([p.title, p.titleEn, p.content]))
      .slice(0, 4);

    const canonicalPlates =
      galleryPlates.length > 0
        ? galleryPlates.map((gp) => ({
            id: gp.code || gp.id,
            titleVi: gp.titleVi,
            titleEn: gp.titleEn || undefined,
            chapterTitleVi: gp.chapterTitleVi || 'Không gian Cẩm Cù House',
            locationVi: gp.zoneTag || 'Bờ suối',
            descriptionVi: gp.captionVi,
          }))
        : legacyFigures.length > 0
        ? legacyFigures
        : initialDbData.spatialPlates;

    const matchedPlates = canonicalPlates
      .filter((pl) => matches([pl.id, pl.titleVi, pl.titleEn, pl.locationVi, pl.descriptionVi]))
      .slice(0, 4);

    return NextResponse.json({
      query,
      menu: matchedMenu,
      events: matchedEvents,
      faqs: matchedFaqs,
      pages: matchedPages,
      plates: matchedPlates,
    });
  } catch (error) {
    console.error('Search API error:', error);
    return NextResponse.json({ error: 'Failed to perform search' }, { status: 500 });
  }
}
