import { Prisma, ReviewStatus } from '@prisma/client';

const LEGACY_SAMPLE_REVIEW_IDS = new Set(['rev-1', 'rev-2', 'rev-3', 'rev-4', 'rev-5', 'rev-6']);

export function isSeededSampleReviewId(id?: string | null): boolean {
  if (!id) return false;
  return (
    LEGACY_SAMPLE_REVIEW_IDS.has(id) ||
    id.startsWith('seed-review-') ||
    id.startsWith('fallback-')
  );
}

export function normalizeReviewMatchKey(authorName: string, content: string): string {
  return `${authorName.trim().toLowerCase()}::${content.trim()}`;
}

export function toReviewStatus(status?: string | null): ReviewStatus {
  if (status === 'APPROVED') return ReviewStatus.APPROVED;
  if (status === 'HIDDEN' || status === 'SPAM') return ReviewStatus.HIDDEN;
  return ReviewStatus.PENDING;
}

export interface UnifiedReviewItem {
  id: string;
  authorName: string;
  rating: number;
  content: string;
  contentVi: string;
  contentEn: string | null;
  replyVi: string | null;
  replyEn: string | null;
  status: 'PENDING' | 'APPROVED' | 'HIDDEN' | 'SPAM';
  isFeatured: boolean;
  visitDate: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export function mergeCommentsAndReviews(
  guestComments: Array<{
    id: string;
    authorName: string;
    rating: number;
    content: string;
    visitDate: string | null;
    status: string;
    isFeatured: boolean;
    createdAt: Date;
    updatedAt: Date;
  }>,
  customerReviews: Array<{
    id: string;
    authorName: string;
    rating: number;
    contentVi: string;
    contentEn: string | null;
    replyVi: string | null;
    replyEn: string | null;
    status: ReviewStatus;
    isFeatured: boolean;
    visitDate: string | null;
    createdAt: Date;
    updatedAt: Date;
  }>,
  options: { includeAll?: boolean } = {}
): UnifiedReviewItem[] {
  const includeAll = Boolean(options.includeAll);

  const reviewById = new Map<string, (typeof customerReviews)[number]>();
  const reviewByKey = new Map<string, (typeof customerReviews)[number]>();
  for (const r of customerReviews) {
    reviewById.set(r.id, r);
    reviewByKey.set(normalizeReviewMatchKey(r.authorName, r.contentVi), r);
  }

  const guestById = new Map<string, (typeof guestComments)[number]>();
  const guestByKey = new Map<string, (typeof guestComments)[number]>();
  for (const c of guestComments) {
    guestById.set(c.id, c);
    guestByKey.set(normalizeReviewMatchKey(c.authorName, c.content), c);
  }

  const merged: UnifiedReviewItem[] = [];
  const seenKeys = new Set<string>();

  // 1. GuestComment takes precedence for live moderation state when mirrored
  for (const c of guestComments) {
    if (isSeededSampleReviewId(c.id)) continue;
    if (!includeAll && c.status !== 'APPROVED') continue;
    const key = normalizeReviewMatchKey(c.authorName, c.content);
    if (seenKeys.has(c.id) || seenKeys.has(key)) continue;
    seenKeys.add(c.id);
    seenKeys.add(key);

    const matched = reviewById.get(c.id) || reviewByKey.get(key);
    const normalizedStatus = (
      c.status === 'APPROVED' || c.status === 'HIDDEN' || c.status === 'SPAM' ? c.status : 'PENDING'
    ) as UnifiedReviewItem['status'];

    merged.push({
      id: c.id,
      authorName: c.authorName,
      rating: c.rating,
      content: c.content,
      contentVi: c.content,
      contentEn: matched?.contentEn || null,
      replyVi: matched?.replyVi || null,
      replyEn: matched?.replyEn || null,
      status: normalizedStatus,
      isFeatured: c.isFeatured,
      visitDate: c.visitDate || matched?.visitDate || null,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    });
  }

  // 2. Include CustomerReviews submitted by real guests (exclude legacy sample seed IDs)
  for (const r of customerReviews) {
    if (isSeededSampleReviewId(r.id)) continue;
    const key = normalizeReviewMatchKey(r.authorName, r.contentVi);
    if (guestById.has(r.id) || guestByKey.has(key)) continue;
    if (!includeAll && r.status !== ReviewStatus.APPROVED) continue;
    if (seenKeys.has(r.id) || seenKeys.has(key)) continue;
    seenKeys.add(r.id);
    seenKeys.add(key);

    merged.push({
      id: r.id,
      authorName: r.authorName,
      rating: r.rating,
      content: r.contentVi,
      contentVi: r.contentVi,
      contentEn: r.contentEn || null,
      replyVi: r.replyVi || null,
      replyEn: r.replyEn || null,
      status: r.status as UnifiedReviewItem['status'],
      isFeatured: r.isFeatured,
      visitDate: r.visitDate || null,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    });
  }

  merged.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return merged;
}

export async function syncCommentToCustomerReview(
  tx: Prisma.TransactionClient,
  comment: {
    id: string;
    authorName: string;
    rating: number;
    content: string;
    visitDate: string | null;
    status: string;
    isFeatured: boolean;
    ipAddress?: string | null;
  },
  extra?: {
    replyVi?: string | null;
    replyEn?: string | null;
    contentEn?: string | null;
  },
  previousSnapshot?: {
    authorName: string;
    content: string;
  }
) {
  const mappedStatus = toReviewStatus(comment.status);

  let matchedReview = await tx.customerReview.findUnique({
    where: { id: comment.id },
  });

  if (!matchedReview && previousSnapshot) {
    matchedReview = await tx.customerReview.findFirst({
      where: {
        authorName: { equals: previousSnapshot.authorName.trim(), mode: 'insensitive' },
        contentVi: previousSnapshot.content.trim(),
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  if (!matchedReview) {
    matchedReview = await tx.customerReview.findFirst({
      where: {
        authorName: { equals: comment.authorName.trim(), mode: 'insensitive' },
        contentVi: comment.content.trim(),
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  const updateData: Prisma.CustomerReviewUpdateInput = {
    authorName: comment.authorName,
    rating: comment.rating,
    contentVi: comment.content,
    visitDate: comment.visitDate,
    status: mappedStatus,
    isFeatured: comment.isFeatured,
  };

  if (extra?.replyVi !== undefined) updateData.replyVi = extra.replyVi;
  if (extra?.replyEn !== undefined) updateData.replyEn = extra.replyEn;
  if (extra?.contentEn !== undefined) updateData.contentEn = extra.contentEn;

  if (matchedReview) {
    return tx.customerReview.update({
      where: { id: matchedReview.id },
      data: updateData,
    });
  }

  return tx.customerReview.create({
    data: {
      id: comment.id,
      authorName: comment.authorName,
      rating: comment.rating,
      contentVi: comment.content,
      contentEn: extra?.contentEn ?? null,
      replyVi: extra?.replyVi ?? null,
      replyEn: extra?.replyEn ?? null,
      visitDate: comment.visitDate,
      ipAddress: comment.ipAddress ?? null,
      status: mappedStatus,
      isFeatured: comment.isFeatured,
    },
  });
}

export async function deleteCommentAndMirroredReview(
  tx: Prisma.TransactionClient,
  id: string
): Promise<{ deletedAuthorName: string } | null> {
  const existingComment = await tx.guestComment.findUnique({ where: { id } });

  if (existingComment) {
    await tx.guestComment.delete({ where: { id } });
    const deletedById = await tx.customerReview.deleteMany({ where: { id } });
    if (deletedById.count === 0) {
      await tx.customerReview.deleteMany({
        where: {
          authorName: { equals: existingComment.authorName.trim(), mode: 'insensitive' },
          contentVi: existingComment.content.trim(),
        },
      });
    }
    return { deletedAuthorName: existingComment.authorName };
  }

  const existingReview = await tx.customerReview.findUnique({ where: { id } });
  if (existingReview) {
    await tx.customerReview.delete({ where: { id } });
    await tx.guestComment.deleteMany({
      where: {
        OR: [
          { id },
          {
            authorName: { equals: existingReview.authorName.trim(), mode: 'insensitive' },
            content: existingReview.contentVi.trim(),
          },
        ],
      },
    });
    return { deletedAuthorName: existingReview.authorName };
  }

  return null;
}
