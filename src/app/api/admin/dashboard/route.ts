import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { canViewFinanceMetrics } from '@/lib/rbac';
import { isSeededSampleReviewId, normalizeReviewMatchKey } from '@/lib/review-sync';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  try {
    const showFinance = canViewFinanceMetrics(auth.user.role);

    const [
      unreadReservations,
      unreadContacts,
      pendingCustomerReviews,
      allGuestComments,
      activeMenuItems,
      totalMenuItems,
      visibleGalleryPlates,
      totalGalleryPlates,
      publishedPosts,
      activePages,
      pendingOrdersCount,
      completedOrders,
      allNonCancelledOrders,
      lowStockItems,
      recentInquiries,
      recentReviews,
      recentPendingOrders,
      commerceSettings,
    ] = await Promise.all([
      prisma.reservationInquiry.count({ where: { status: 'NEW' } }).catch(() => 0),
      prisma.contactSubmission.count({ where: { status: 'NEW' } }).catch(() => 0),
      prisma.customerReview
        .findMany({
          where: {
            status: 'PENDING',
            id: { notIn: ['rev-1', 'rev-2', 'rev-3', 'rev-4', 'rev-5', 'rev-6'] },
          },
          select: { id: true, authorName: true, contentVi: true },
        })
        .catch(() => []),
      prisma.guestComment
        .findMany({
          where: {
            id: { notIn: ['rev-1', 'rev-2', 'rev-3', 'rev-4', 'rev-5', 'rev-6'] },
          },
          select: { id: true, authorName: true, content: true, status: true },
        })
        .catch(() => []),
      prisma.menuItem.count({ where: { isAvailable: true, inStock: true } }).catch(() => 0),
      prisma.menuItem.count().catch(() => 0),
      prisma.galleryPlate.count({ where: { isVisible: true } }).catch(() => 0),
      prisma.galleryPlate.count().catch(() => 0),
      prisma.post.count({ where: { published: true } }).catch(() => 0),
      prisma.pageConfig.count({ where: { enabled: true } }).catch(() => 7),
      prisma.order.count({ where: { orderStatus: 'PENDING' } }).catch(() => 0),
      prisma.order
        .findMany({
          where: { orderStatus: 'COMPLETED' },
          select: { subtotal: true, totalAmount: true, discountAmount: true, costTotal: true },
        })
        .catch(() => []),
      prisma.order.count({ where: { orderStatus: { not: 'CANCELLED' } } }).catch(() => 0),
      prisma.menuItem
        .findMany({
          where: { trackInventory: true },
          select: { id: true, nameVi: true, vietnameseTitle: true, stockQuantity: true, stockReserved: true, lowStockThreshold: true },
        })
        .then((list) => list.filter((i) => i.stockQuantity <= i.lowStockThreshold))
        .catch(() => []),
      prisma.reservationInquiry
        .findMany({ take: 5, orderBy: { createdAt: 'desc' } })
        .catch(() => []),
      prisma.customerReview
        .findMany({
          where: { id: { notIn: ['rev-1', 'rev-2', 'rev-3', 'rev-4', 'rev-5', 'rev-6'] } },
          take: 5,
          orderBy: { createdAt: 'desc' },
        })
        .catch(() => []),
      prisma.order
        .findMany({
          where: { orderStatus: { in: ['PENDING', 'CONFIRMED'] } },
          take: 5,
          orderBy: { createdAt: 'desc' },
          select: { id: true, orderCode: true, customerName: true, customerPhone: true, totalAmount: true, orderStatus: true, source: true, createdAt: true },
        })
        .catch(() => []),
      prisma.commerceSettings.findUnique({ where: { id: 'commerce-settings' } }).catch(() => null),
    ]);

    const guestIds = new Set<string>();
    const guestKeys = new Set<string>();
    let unifiedPendingReviews = 0;
    for (const c of allGuestComments) {
      if (isSeededSampleReviewId(c.id)) continue;
      guestIds.add(c.id);
      guestKeys.add(normalizeReviewMatchKey(c.authorName, c.content));
      if (c.status === 'PENDING') {
        unifiedPendingReviews++;
      }
    }
    for (const r of pendingCustomerReviews) {
      if (isSeededSampleReviewId(r.id)) continue;
      const key = normalizeReviewMatchKey(r.authorName, r.contentVi);
      if (!guestIds.has(r.id) && !guestKeys.has(key)) {
        unifiedPendingReviews++;
      }
    }

    const grossRevenue = completedOrders.reduce((acc, o) => acc + (o.subtotal || 0), 0);
    const netRevenue = completedOrders.reduce((acc, o) => acc + (o.totalAmount || 0), 0);
    const totalOrders = await prisma.order.count().catch(() => 0);
    const conversionRate = totalOrders > 0 ? Math.round((completedOrders.length / totalOrders) * 100) : 0;

    return NextResponse.json(
      {
        success: true,
        data: {
          unreadInquiries: unreadReservations + unreadContacts,
          pendingReviews: unifiedPendingReviews,
          activeMenuItems,
          totalMenuItems,
          visiblePhotos: visibleGalleryPlates,
          totalPhotos: totalGalleryPlates,
          publishedPosts,
          activePages: typeof activePages === 'number' ? activePages : 7,
          commerceEnabled: Boolean(commerceSettings?.commerceEnabled ?? false),
          enableCustomerPortal: Boolean(commerceSettings?.enableCustomerPortal ?? false),
          pendingOrdersCount,
          lowStockCount: lowStockItems.length,
          grossRevenue: showFinance ? grossRevenue : null,
          netRevenue: showFinance ? netRevenue : null,
          completedOrdersCount: completedOrders.length,
          activeOrdersCount: allNonCancelledOrders,
          conversionRate,
          recentInquiries,
          recentReviews,
          recentPendingOrders,
          lowStockItems: lowStockItems.slice(0, 6),
        },
        kpis: {
          reservations: { unread: unreadReservations + unreadContacts },
          orders: { pending: pendingOrdersCount },
        },
      },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    );
  } catch (error) {
    console.error('Error fetching admin dashboard metrics:', error);
    return NextResponse.json(
      { success: false, error: 'Không thể tải thống kê thời gian thực' },
      { status: 500 }
    );
  }
}
