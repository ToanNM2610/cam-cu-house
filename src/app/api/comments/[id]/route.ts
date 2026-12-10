import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireModuleAuth } from '@/lib/auth';
import { revalidatePath } from 'next/cache';
import { logAction } from '@/lib/logger';
import {
  syncCommentToCustomerReview,
  deleteCommentAndMirroredReview,
  toReviewStatus,
} from '@/lib/review-sync';

export const dynamic = 'force-dynamic';

interface RouteParams {
  params: {
    id: string;
  };
}

// PATCH /api/comments/[id] - toggle isFeatured, update status, edit content, or reply (syncs to CustomerReview)
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const auth = await requireModuleAuth(request, 'interactions');
    if ('errorResponse' in auth) return auth.errorResponse;
    const session = auth.user;

    const { id } = params;
    if (!id) {
      return NextResponse.json({ success: false, error: 'Thiếu mã đánh giá (id)' }, { status: 400 });
    }

    const body = await request.json();
    const { isFeatured, status, rating, content, authorName, visitDate, replyVi, replyEn, contentEn } = body;

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.guestComment.findUnique({ where: { id } });

      if (!existing) {
        const existingRev = await tx.customerReview.findUnique({ where: { id } });
        if (!existingRev) return null;

        const updatedRev = await tx.customerReview.update({
          where: { id },
          data: {
            isFeatured: isFeatured !== undefined ? Boolean(isFeatured) : undefined,
            status: status !== undefined ? toReviewStatus(status) : undefined,
            rating: rating !== undefined ? Number(rating) : undefined,
            contentVi: content !== undefined ? String(content).trim() : undefined,
            authorName: authorName !== undefined ? String(authorName).trim() : undefined,
            visitDate: visitDate !== undefined ? String(visitDate) : undefined,
            replyVi: replyVi !== undefined ? (replyVi === null ? null : String(replyVi)) : undefined,
            replyEn: replyEn !== undefined ? (replyEn === null ? null : String(replyEn)) : undefined,
            contentEn: contentEn !== undefined ? (contentEn === null ? null : String(contentEn)) : undefined,
          },
        });

        const nextStatus = status !== undefined ? String(status) : updatedRev.status;
        await tx.guestComment.upsert({
          where: { id: updatedRev.id },
          update: {
            isFeatured: updatedRev.isFeatured,
            status: nextStatus,
            rating: updatedRev.rating,
            content: updatedRev.contentVi,
            authorName: updatedRev.authorName,
            visitDate: updatedRev.visitDate || 'Ghé thăm gần đây',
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
          createdAt: updatedRev.createdAt,
          updatedAt: updatedRev.updatedAt,
        };
      }

      const nextComment = await tx.guestComment.update({
        where: { id },
        data: {
          isFeatured: isFeatured !== undefined ? Boolean(isFeatured) : undefined,
          status: status !== undefined ? status : undefined,
          rating: rating !== undefined ? Number(rating) : undefined,
          content: content !== undefined ? String(content).trim() : undefined,
          authorName: authorName !== undefined ? String(authorName).trim() : undefined,
          visitDate: visitDate !== undefined ? String(visitDate) : undefined,
        },
      });

      const syncedReview = await syncCommentToCustomerReview(
        tx,
        nextComment,
        {
          replyVi: replyVi !== undefined ? (replyVi === null ? null : String(replyVi)) : undefined,
          replyEn: replyEn !== undefined ? (replyEn === null ? null : String(replyEn)) : undefined,
          contentEn: contentEn !== undefined ? (contentEn === null ? null : String(contentEn)) : undefined,
        },
        { authorName: existing.authorName, content: existing.content }
      );

      return {
        ...nextComment,
        replyVi: syncedReview.replyVi,
        replyEn: syncedReview.replyEn,
      };
    });

    if (!updated) {
      return NextResponse.json({ success: false, error: 'Không tìm thấy đánh giá cần cập nhật' }, { status: 404 });
    }

    revalidatePath('/', 'layout');
    revalidatePath('/khach-hang');

    await logAction({
      level: 'INFO',
      category: 'CMS',
      action: 'COMMENT_UPDATE',
      actor: session.username,
      details: `Updated comment ${id} status/featured/reply (synced to CustomerReview)`,
    });

    return NextResponse.json({ success: true, comment: updated });
  } catch (error: any) {
    console.error('PATCH /api/comments/[id] error:', error);
    return NextResponse.json({ success: false, error: 'Không thể cập nhật đánh giá' }, { status: 500 });
  }
}

// PUT /api/comments/[id] - alias for update
export async function PUT(request: NextRequest, { params }: RouteParams) {
  return PATCH(request, { params });
}

// DELETE /api/comments/[id] - delete single comment & mirrored CustomerReview
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const auth = await requireModuleAuth(request, 'interactions');
    if ('errorResponse' in auth) return auth.errorResponse;
    const session = auth.user;

    const { id } = params;
    if (!id) {
      return NextResponse.json({ success: false, error: 'Thiếu mã đánh giá cần xóa' }, { status: 400 });
    }

    const deleted = await prisma.$transaction(async (tx) => {
      return deleteCommentAndMirroredReview(tx, id);
    });

    if (!deleted) {
      return NextResponse.json({ success: false, error: 'Không tìm thấy đánh giá cần xóa' }, { status: 404 });
    }

    revalidatePath('/', 'layout');
    revalidatePath('/khach-hang');

    await logAction({
      level: 'INFO',
      category: 'CMS',
      action: 'COMMENT_DELETE',
      actor: session.username,
      details: `Deleted comment ${id} from ${deleted.deletedAuthorName} (synced with CustomerReview)`,
    });

    return NextResponse.json({ success: true, message: 'Đã xóa đánh giá thành công' });
  } catch (error: any) {
    console.error('DELETE /api/comments/[id] error:', error);
    return NextResponse.json({ success: false, error: error?.message || 'Lỗi khi xóa đánh giá' }, { status: 500 });
  }
}
