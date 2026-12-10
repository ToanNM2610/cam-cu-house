import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { isDatabaseReachable } from '@/lib/db-health';
import { getSessionUser, requireModuleAuth } from '@/lib/auth';
import { runAntiSpamGuard, commitSubmission } from '@/lib/antiSpam';
import {
  syncCommentToCustomerReview,
  deleteCommentAndMirroredReview,
  mergeCommentsAndReviews,
  toReviewStatus,
} from '@/lib/review-sync';

export const dynamic = 'force-dynamic';

// GET /api/comments - returns approved comments+reviews for public, or all for admin
export async function GET(request: NextRequest) {
  try {
    if (!(await isDatabaseReachable())) {
      return NextResponse.json(
        {
          success: true,
          data: [],
          dbConnected: false,
          statusText: 'Chưa kết nối',
        },
        { status: 200 }
      );
    }

    const session = await getSessionUser(request);
    const isAdmin = Boolean(session);

    const [comments, reviews] = await Promise.all([
      prisma.guestComment.findMany({
        orderBy: { createdAt: 'desc' },
      }),
      prisma.customerReview
        .findMany({
          orderBy: { createdAt: 'desc' },
        })
        .catch(() => []),
    ]);

    const unified = mergeCommentsAndReviews(comments, reviews, { includeAll: isAdmin });

    return NextResponse.json({
      success: true,
      data: unified,
      dbConnected: true,
    });
  } catch (error) {
    console.warn('GET /api/comments offline fallback:', (error as any)?.message || error);
    return NextResponse.json(
      {
        success: true,
        data: [],
        dbConnected: false,
        statusText: 'Chưa kết nối',
      },
      { status: 200 }
    );
  }
}

// POST /api/comments - public submission with 7-layer anti-spam protection
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // 1. Anti-Spam & Anti-Crash 7-Layer Verification
    const antiSpamResult = await runAntiSpamGuard(request, body, {
      nameField: 'authorName',
      contentField: 'content',
    });

    if (!antiSpamResult.passed) {
      if (antiSpamResult.isHoneypotBot) {
        // Silently accept bots to avoid probing
        return NextResponse.json({
          success: true,
          message: 'Cảm nhận của bạn đã được gửi thành công và đang chờ ban quản trị kiểm duyệt.',
        });
      }
      return antiSpamResult.response;
    }

    const clientIp = antiSpamResult.ip;
    const { authorName, rating, content, visitDate } = body;

    if (!authorName || !content || content.trim().length < 5) {
      return NextResponse.json(
        { success: false, error: 'Vui lòng nhập tên và nội dung cảm nhận (tối thiểu 5 ký tự).' },
        { status: 400 }
      );
    }

    const cleanAuthor = authorName.trim();
    const cleanContent = content.trim();
    const cleanRating = Math.min(5, Math.max(1, Number(rating) || 5));
    const cleanVisitDate = visitDate || 'Ghé thăm gần đây';

    const newComment = await prisma.$transaction(async (tx) => {
      const created = await tx.guestComment.create({
        data: {
          authorName: cleanAuthor,
          rating: cleanRating,
          content: cleanContent,
          visitDate: cleanVisitDate,
          status: 'PENDING',
          isFeatured: false,
          ipAddress: clientIp,
        },
      });

      await tx.customerReview.create({
        data: {
          id: created.id,
          authorName: cleanAuthor,
          rating: cleanRating,
          contentVi: cleanContent,
          visitDate: cleanVisitDate,
          ipAddress: clientIp,
          status: toReviewStatus('PENDING'),
          isFeatured: false,
        },
      });

      return created;
    });

    // Record submission for rate limiting
    commitSubmission(clientIp);

    return NextResponse.json({
      success: true,
      message: 'Cảm nhận của bạn đã được gửi thành công và đang chờ ban quản trị kiểm duyệt.',
      comment: newComment,
    });
  } catch (error: any) {
    console.error('POST /api/comments error:', error);
    return NextResponse.json({ success: false, error: 'Không thể gửi cảm nhận. Vui lòng thử lại sau.' }, { status: 500 });
  }
}

// PUT /api/comments - admin moderation (update status, toggle isFeatured, reply)
export async function PUT(request: NextRequest) {
  try {
    const auth = await requireModuleAuth(request, 'interactions');
    if ('errorResponse' in auth) return auth.errorResponse;

    const body = await request.json();
    const { id, status, isFeatured, replyVi, replyEn, contentEn } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: 'Thiếu mã đánh giá (id)' }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.guestComment.findUnique({ where: { id } });
      if (!existing) {
        const existingRev = await tx.customerReview.findUnique({ where: { id } });
        if (!existingRev) return null;
        const updatedRev = await tx.customerReview.update({
          where: { id },
          data: {
            status: status !== undefined ? toReviewStatus(status) : undefined,
            isFeatured: isFeatured !== undefined ? Boolean(isFeatured) : undefined,
            replyVi: replyVi !== undefined ? (replyVi === null ? null : String(replyVi)) : undefined,
            replyEn: replyEn !== undefined ? (replyEn === null ? null : String(replyEn)) : undefined,
            contentEn: contentEn !== undefined ? (contentEn === null ? null : String(contentEn)) : undefined,
          },
        });
        const nextStatus = status !== undefined ? String(status) : updatedRev.status;
        await tx.guestComment.upsert({
          where: { id: updatedRev.id },
          update: {
            status: nextStatus,
            isFeatured: updatedRev.isFeatured,
          },
          create: {
            id: updatedRev.id,
            authorName: updatedRev.authorName,
            rating: updatedRev.rating,
            content: updatedRev.contentVi,
            visitDate: updatedRev.visitDate || 'Ghé thăm gần đây',
            ipAddress: updatedRev.ipAddress,
            status: nextStatus,
            isFeatured: updatedRev.isFeatured,
          },
        });
        return {
          id: updatedRev.id,
          authorName: updatedRev.authorName,
          rating: updatedRev.rating,
          content: updatedRev.contentVi,
          visitDate: updatedRev.visitDate,
          status: nextStatus,
          isFeatured: updatedRev.isFeatured,
          replyVi: updatedRev.replyVi,
          replyEn: updatedRev.replyEn,
        };
      }

      const nextComment = await tx.guestComment.update({
        where: { id },
        data: {
          status: status !== undefined ? status : undefined,
          isFeatured: isFeatured !== undefined ? Boolean(isFeatured) : undefined,
        },
      });

      await syncCommentToCustomerReview(
        tx,
        nextComment,
        {
          replyVi: replyVi !== undefined ? (replyVi === null ? null : String(replyVi)) : undefined,
          replyEn: replyEn !== undefined ? (replyEn === null ? null : String(replyEn)) : undefined,
          contentEn: contentEn !== undefined ? (contentEn === null ? null : String(contentEn)) : undefined,
        },
        { authorName: existing.authorName, content: existing.content }
      );

      return nextComment;
    });

    if (!updated) {
      return NextResponse.json({ success: false, error: 'Không tìm thấy đánh giá cần cập nhật' }, { status: 404 });
    }

    revalidatePath('/', 'layout');
    revalidatePath('/khach-hang');

    return NextResponse.json({ success: true, comment: updated });
  } catch (error: any) {
    console.error('PUT /api/comments error:', error);
    return NextResponse.json({ success: false, error: 'Không thể cập nhật đánh giá' }, { status: 500 });
  }
}

// DELETE /api/comments - admin deletion
export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireModuleAuth(request, 'interactions');
    if ('errorResponse' in auth) return auth.errorResponse;

    const { searchParams } = new URL(request.url);
    let id = searchParams.get('id');
    if (!id) {
      try {
        const body = await request.json();
        id = body?.id;
      } catch {}
    }

    if (!id) {
      return NextResponse.json({ success: false, error: 'Thiếu mã đánh giá cần xóa (id)' }, { status: 400 });
    }

    const deleted = await prisma.$transaction(async (tx) => {
      return deleteCommentAndMirroredReview(tx, id!);
    });

    if (!deleted) {
      return NextResponse.json({ success: false, error: 'Không tìm thấy đánh giá cần xóa' }, { status: 404 });
    }

    revalidatePath('/', 'layout');
    revalidatePath('/khach-hang');

    return NextResponse.json({ success: true, message: 'Đã xóa đánh giá thành công' });
  } catch (error: any) {
    console.error('DELETE /api/comments error:', error);
    return NextResponse.json({ success: false, error: error?.message || 'Lỗi khi xóa đánh giá' }, { status: 500 });
  }
}
