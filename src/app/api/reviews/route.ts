import { NextRequest, NextResponse } from "next/server";
import { ReviewStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { runAntiSpamGuard, commitSubmission } from "@/lib/antiSpam";
import { mergeCommentsAndReviews } from "@/lib/review-sync";
import rawBackupData from "@/data/backup/camcu_raw_backup.json";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    let dbError = false;
    const [allCustomerReviews, allGuestComments] = await Promise.all([
      prisma.customerReview
        .findMany({
          orderBy: { createdAt: 'desc' },
        })
        .catch((err) => {
          dbError = true;
          console.warn('GET /api/reviews customerReview query warning:', err?.message || err);
          return [];
        }),
      prisma.guestComment
        .findMany({
          orderBy: { createdAt: 'desc' },
        })
        .catch((err) => {
          dbError = true;
          console.warn('GET /api/reviews guestComment query warning:', err?.message || err);
          return [];
        }),
    ]);

    const mergedReviews = mergeCommentsAndReviews(allGuestComments, allCustomerReviews, {
      includeAll: false,
    });

    const hasAnyDbRecords = allCustomerReviews.length > 0 || allGuestComments.length > 0;
    const useFallback = !hasAnyDbRecords && (dbError || mergedReviews.length === 0);
    const sourceType = hasAnyDbRecords && !dbError ? 'database' : 'fallback';

    const fallbackReviews = (rawBackupData.reviews || []).map((r: any, idx: number) => ({
      id: r.id || `fallback-${idx}`,
      authorName: r.author || r.authorName || 'Khách ghé quán',
      rating: Number(r.rating) || 5,
      contentVi: r.textVi || r.content || '',
      contentEn: r.textEn || null,
      replyVi: null,
      replyEn: null,
      status: 'APPROVED',
      isFeatured: true,
      visitDate: r.publishedTimeVi || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    const displayReviews = useFallback ? fallbackReviews : mergedReviews;
    const totalCount = displayReviews.length;
    const avgRating =
      totalCount > 0
        ? Number(
            (
              displayReviews.reduce((acc, r) => acc + (Number(r.rating) || 5), 0) / totalCount
            ).toFixed(1)
          )
        : 0;

    return NextResponse.json(
      {
        success: true,
        reviews: displayReviews,
        stats: {
          averageRating: avgRating,
          totalReviews: totalCount,
          source: sourceType,
          sourceLabelVi: "Cảm nhận khách ghé quán",
          sourceLabelEn: "Verified Guest Reviews",
        },
      },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (error) {
    console.error('GET /api/reviews error:', error);
    return NextResponse.json(
      { success: false, error: "Lỗi tải đánh giá" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Anti-spam guard
    const antiSpamResult = await runAntiSpamGuard(request, body, {
      nameField: 'authorName',
      contentField: 'contentVi',
    });

    if (!antiSpamResult.passed) {
      if (antiSpamResult.isHoneypotBot) {
        return NextResponse.json({
          success: true,
          message: 'Đánh giá của bạn đã được ghi nhận và đang chờ duyệt.',
        });
      }
      return antiSpamResult.response;
    }

    const { authorName, rating, contentVi, contentEn, visitDate } = body;
    const finalContent = String(contentVi || body.content || '').trim();
    if (!authorName || !finalContent) {
      return NextResponse.json(
        { success: false, error: 'Vui lòng cung cấp họ tên và nội dung đánh giá.' },
        { status: 400 }
      );
    }

    const cleanAuthor = String(authorName).trim();
    const cleanRating = Math.min(5, Math.max(1, Number(rating) || 5));
    const cleanVisitDate = visitDate ? String(visitDate).trim() : null;

    const review = await prisma.$transaction(async (tx) => {
      const createdReview = await tx.customerReview.create({
        data: {
          authorName: cleanAuthor,
          rating: cleanRating,
          contentVi: finalContent,
          contentEn: contentEn ? String(contentEn).trim() : null,
          visitDate: cleanVisitDate,
          ipAddress: antiSpamResult.ip,
          status: ReviewStatus.PENDING,
          isFeatured: false,
        },
      });

      await tx.guestComment.create({
        data: {
          id: createdReview.id,
          authorName: cleanAuthor,
          rating: cleanRating,
          content: finalContent,
          visitDate: cleanVisitDate || 'Ghé thăm gần đây',
          ipAddress: antiSpamResult.ip,
          status: 'PENDING',
          isFeatured: false,
        },
      });

      return createdReview;
    });

    commitSubmission(antiSpamResult.ip);

    return NextResponse.json({
      success: true,
      message: 'Cảm ơn bạn! Đánh giá đã được gửi và sẽ hiển thị sau khi ban quản trị phê duyệt.',
      review,
    });
  } catch (error: any) {
    console.error('POST /api/reviews error:', error);
    return NextResponse.json(
      { success: false, error: 'Không thể gửi đánh giá. Vui lòng thử lại sau.' },
      { status: 500 }
    );
  }
}
