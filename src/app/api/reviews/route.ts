import { NextRequest, NextResponse } from "next/server";
import { ReviewStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { runAntiSpamGuard, commitSubmission } from "@/lib/antiSpam";
import rawBackupData from "@/data/backup/camcu_raw_backup.json";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    let reviews: any[] = await prisma.customerReview
      .findMany({
        where: { status: ReviewStatus.APPROVED },
        orderBy: { createdAt: 'desc' },
      })
      .catch((err) => {
        console.warn('GET /api/reviews customerReview query warning:', err?.message || err);
        return [];
      });

    let sourceType = reviews.length > 0 ? 'database' : 'fallback';

    if (!reviews || reviews.length === 0) {
      // Fallback to guest comments
      const guestComments = await prisma.guestComment
        .findMany({
          where: { status: 'APPROVED' },
          orderBy: { createdAt: 'desc' },
        })
        .catch((err) => {
          console.warn('GET /api/reviews guestComment query warning:', err?.message || err);
          return [];
        });

      if (guestComments.length > 0) {
        sourceType = 'database';
        reviews = guestComments.map((c) => ({
          id: c.id,
          authorName: c.authorName,
          rating: c.rating,
          contentVi: c.content,
          contentEn: null,
          replyVi: null,
          replyEn: null,
          status: c.status,
          isFeatured: c.isFeatured,
          visitDate: c.visitDate || null,
          createdAt: c.createdAt,
          updatedAt: c.updatedAt,
        }));
      }
    }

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

    const displayReviews = reviews.length > 0 ? reviews : fallbackReviews;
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

    const review = await prisma.customerReview.create({
      data: {
        authorName: String(authorName).trim(),
        rating: Math.min(5, Math.max(1, Number(rating) || 5)),
        contentVi: finalContent,
        contentEn: contentEn ? String(contentEn).trim() : null,
        visitDate: visitDate ? String(visitDate).trim() : null,
        ipAddress: antiSpamResult.ip,
        status: ReviewStatus.PENDING,
        isFeatured: false,
      },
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
