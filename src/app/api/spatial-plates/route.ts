import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';
import { requireModuleAuth } from '@/lib/auth';
import { logAction } from '@/lib/logger';

export const dynamic = 'force-dynamic';

const CHAPTER_TITLES_VI: Record<number, string> = {
  1: 'Chương I — Lối Nhỏ Vào Vườn',
  2: 'Chương II — Bên Bờ Suối Mát',
  3: 'Chương III — Nhà Gỗ & Lửa Trại',
  4: 'Chương IV — Sân Vườn BBQ & Hoàng Hôn',
};

const CHAPTER_TITLES_EN: Record<number, string> = {
  1: 'Chapter I — The Wax Flower Path',
  2: 'Chapter II — Beside the Cool Stream',
  3: 'Chapter III — Wooden Cabins & Campfire',
  4: 'Chapter IV — BBQ Garden & Twilight',
};

function parsePlateSortOrder(id: string): number {
  const match = id.match(/\d+/);
  return match ? parseInt(match[0], 10) : 99;
}

export async function GET() {
  try {
    const [figures, plates] = await Promise.all([
      prisma.spatialFigure.findMany({ orderBy: { id: 'asc' }, take: 30 }),
      prisma.galleryPlate.findMany({ orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }], take: 30 }),
    ]);

    if (plates.length > 0) {
      const figureMap = new Map(figures.map((f) => [f.id, f]));
      const seenIds = new Set<string>();
      const merged = plates.slice(0, 30).map((p) => {
        const plateKey = p.code || p.id;
        seenIds.add(plateKey);
        const fig = figureMap.get(plateKey);
        return {
          id: plateKey,
          chapter: p.chapter || fig?.chapter || 1,
          chapterTitleVi: p.chapterTitleVi || fig?.chapterTitleVi || 'Chương I — Lối Nhỏ Vào Vườn',
          chapterTitleEn: p.chapterTitleEn || fig?.chapterTitleEn || '',
          titleVi: p.titleVi || fig?.titleVi || '',
          titleEn: p.titleEn || fig?.titleEn || '',
          locationVi: p.zoneTag || fig?.locationVi || 'Bờ suối',
          locationEn: fig?.locationEn || p.zoneTag || '',
          descriptionVi: p.captionVi || fig?.descriptionVi || '',
          descriptionEn: p.captionEn || fig?.descriptionEn || '',
          imageUrl: p.imageUrl || fig?.imageUrl || '',
          customGlbUrl: fig?.customGlbUrl || null,
          aspectRatio: fig?.aspectRatio || (p.chapter % 2 === 1 ? '4/5' : '3/2'),
          isVisible: p.isVisible,
          sortOrder: p.sortOrder,
        };
      });

      for (const f of figures) {
        if (merged.length >= 30) break;
        if (!seenIds.has(f.id)) {
          merged.push({
            ...f,
            aspectRatio: f.aspectRatio || (f.chapter % 2 === 1 ? '4/5' : '3/2'),
            isVisible: true,
            sortOrder: parsePlateSortOrder(f.id),
          });
        }
      }

      return apiSuccess(merged.slice(0, 30));
    }

    return apiSuccess(figures.slice(0, 30));
  } catch (error) {
    console.error('Error fetching spatial plates:', error);
    return apiError('Không thể tải thư viện 30 ảnh', 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireModuleAuth(req, 'cms');
    if ('errorResponse' in auth) return auth.errorResponse;

    const body = await req.json();
    const plateId = String(body.id || body.code || '').trim();
    const titleVi = String(body.titleVi || '').trim();

    if (!plateId || !titleVi) {
      return apiError('Thiếu mã ảnh (id) hoặc tiêu đề (titleVi)', 400);
    }

    const chapterNum = typeof body.chapter === 'number' ? body.chapter : Number(body.chapter) || 1;
    const chapterTitleVi = body.chapterTitleVi || CHAPTER_TITLES_VI[chapterNum] || `Chương ${chapterNum}`;
    const chapterTitleEn = body.chapterTitleEn || CHAPTER_TITLES_EN[chapterNum] || `Chapter ${chapterNum}`;
    const titleEn = String(body.titleEn ?? titleVi);
    const locationVi = String(body.locationVi ?? body.zoneTag ?? 'Bờ suối');
    const locationEn = String(body.locationEn ?? locationVi);
    const descriptionVi = String(body.descriptionVi ?? body.captionVi ?? '');
    const descriptionEn = String(body.descriptionEn ?? body.captionEn ?? descriptionVi);
    const imageUrl = String(body.imageUrl ?? '');
    const customGlbUrl = body.customGlbUrl ?? null;
    const aspectRatio = body.aspectRatio || (chapterNum % 2 === 1 ? '4/5' : '3/2');
    const sortOrder = typeof body.sortOrder === 'number' ? body.sortOrder : parsePlateSortOrder(plateId);
    const isVisible = typeof body.isVisible === 'boolean' ? body.isVisible : true;

    const result = await prisma.$transaction(async (tx) => {
      const savedFigure = await tx.spatialFigure.upsert({
        where: { id: plateId },
        update: {
          chapter: chapterNum,
          chapterTitleVi,
          chapterTitleEn,
          titleVi,
          titleEn,
          locationVi,
          locationEn,
          descriptionVi,
          descriptionEn,
          imageUrl,
          customGlbUrl,
          aspectRatio,
        },
        create: {
          id: plateId,
          chapter: chapterNum,
          chapterTitleVi,
          chapterTitleEn,
          titleVi,
          titleEn,
          locationVi,
          locationEn,
          descriptionVi,
          descriptionEn,
          imageUrl,
          customGlbUrl,
          aspectRatio,
        },
      });

      const existingPlate = await tx.galleryPlate.findFirst({
        where: { OR: [{ id: plateId }, { code: plateId }] },
      });

      if (existingPlate) {
        await tx.galleryPlate.update({
          where: { id: existingPlate.id },
          data: {
            titleVi,
            titleEn,
            captionVi: descriptionVi,
            captionEn: descriptionEn,
            zoneTag: locationVi,
            imageUrl,
            sortOrder,
            isVisible,
            chapter: chapterNum,
            chapterTitleVi,
            chapterTitleEn,
          },
        });
      } else {
        await tx.galleryPlate.create({
          data: {
            id: plateId,
            code: plateId,
            titleVi,
            titleEn,
            captionVi: descriptionVi,
            captionEn: descriptionEn,
            zoneTag: locationVi,
            imageUrl,
            sortOrder,
            isVisible,
            chapter: chapterNum,
            chapterTitleVi,
            chapterTitleEn,
          },
        });
      }

      return savedFigure;
    });

    revalidatePath('/', 'layout');
    revalidatePath('/khong-gian');

    await logAction({
      level: 'INFO',
      category: 'CMS',
      action: 'SPATIAL_PLATE_UPSERT',
      actor: auth.user.username,
      details: `Upserted spatial plate & gallery plate: ${plateId}`,
    });

    return apiSuccess(result, { message: `Lưu ${plateId} thành công` }, 201);
  } catch (error: any) {
    console.error('Error creating spatial plate:', error);
    return apiError(error.message || 'Lỗi tạo ảnh không gian', 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireModuleAuth(req, 'cms');
    if ('errorResponse' in auth) return auth.errorResponse;

    const body = await req.json();
    const {
      id,
      titleVi,
      titleEn,
      locationVi,
      locationEn,
      zoneTag,
      descriptionVi,
      descriptionEn,
      captionVi,
      captionEn,
      chapter,
      chapterTitleVi,
      chapterTitleEn,
      imageUrl,
      customGlbUrl,
      aspectRatio,
      isVisible,
      sortOrder,
    } = body;

    if (!id) {
      return apiError('Thiếu mã ảnh (id, vd: FIG. 01)', 400);
    }

    const figureUpdate: Record<string, unknown> = {};
    const plateUpdate: Record<string, unknown> = {};

    if (titleVi !== undefined) {
      figureUpdate.titleVi = titleVi;
      plateUpdate.titleVi = titleVi;
    }
    if (titleEn !== undefined) {
      figureUpdate.titleEn = titleEn;
      plateUpdate.titleEn = titleEn;
    }
    const resolvedLocation = locationVi !== undefined ? locationVi : zoneTag;
    if (resolvedLocation !== undefined) {
      figureUpdate.locationVi = resolvedLocation;
      plateUpdate.zoneTag = resolvedLocation;
    }
    if (locationEn !== undefined) {
      figureUpdate.locationEn = locationEn;
    }
    const resolvedDescVi = descriptionVi !== undefined ? descriptionVi : captionVi;
    if (resolvedDescVi !== undefined) {
      figureUpdate.descriptionVi = resolvedDescVi;
      plateUpdate.captionVi = resolvedDescVi;
    }
    const resolvedDescEn = descriptionEn !== undefined ? descriptionEn : captionEn;
    if (resolvedDescEn !== undefined) {
      figureUpdate.descriptionEn = resolvedDescEn;
      plateUpdate.captionEn = resolvedDescEn;
    }

    if (typeof chapter === 'number') {
      figureUpdate.chapter = chapter;
      plateUpdate.chapter = chapter;
      const chVi = chapterTitleVi || CHAPTER_TITLES_VI[chapter] || `Chương ${chapter}`;
      const chEn = chapterTitleEn || CHAPTER_TITLES_EN[chapter] || `Chapter ${chapter}`;
      figureUpdate.chapterTitleVi = chVi;
      plateUpdate.chapterTitleVi = chVi;
      figureUpdate.chapterTitleEn = chEn;
      plateUpdate.chapterTitleEn = chEn;
    } else {
      if (chapterTitleVi !== undefined) {
        figureUpdate.chapterTitleVi = chapterTitleVi;
        plateUpdate.chapterTitleVi = chapterTitleVi;
      }
      if (chapterTitleEn !== undefined) {
        figureUpdate.chapterTitleEn = chapterTitleEn;
        plateUpdate.chapterTitleEn = chapterTitleEn;
      }
    }

    if (imageUrl !== undefined) {
      figureUpdate.imageUrl = imageUrl;
      plateUpdate.imageUrl = imageUrl;
    }
    if (customGlbUrl !== undefined) figureUpdate.customGlbUrl = customGlbUrl;
    if (aspectRatio !== undefined) figureUpdate.aspectRatio = aspectRatio;
    if (typeof isVisible === 'boolean') plateUpdate.isVisible = isVisible;
    if (typeof sortOrder === 'number') plateUpdate.sortOrder = sortOrder;

    const updated = await prisma.$transaction(async (tx) => {
      const existingFigure = await tx.spatialFigure.findUnique({ where: { id } });
      const existingPlate = await tx.galleryPlate.findFirst({
        where: { OR: [{ id }, { code: id }] },
      });

      if (!existingFigure && !existingPlate) {
        return null;
      }

      const savedFigure = existingFigure
        ? Object.keys(figureUpdate).length > 0
          ? await tx.spatialFigure.update({
              where: { id },
              data: figureUpdate,
            })
          : existingFigure
        : await tx.spatialFigure.create({
            data: {
              id,
              chapter: (figureUpdate.chapter as number) ?? existingPlate!.chapter,
              chapterTitleVi: (figureUpdate.chapterTitleVi as string) ?? existingPlate!.chapterTitleVi,
              chapterTitleEn: (figureUpdate.chapterTitleEn as string) ?? existingPlate!.chapterTitleEn,
              titleVi: (figureUpdate.titleVi as string) ?? existingPlate!.titleVi,
              titleEn: (figureUpdate.titleEn as string) ?? existingPlate!.titleEn,
              locationVi: (figureUpdate.locationVi as string) ?? existingPlate!.zoneTag,
              locationEn: (figureUpdate.locationEn as string) ?? existingPlate!.zoneTag,
              descriptionVi: (figureUpdate.descriptionVi as string) ?? existingPlate!.captionVi,
              descriptionEn: (figureUpdate.descriptionEn as string) ?? existingPlate!.captionEn,
              imageUrl: (figureUpdate.imageUrl as string) ?? existingPlate!.imageUrl,
              customGlbUrl: (figureUpdate.customGlbUrl as string | null) ?? null,
              aspectRatio: (figureUpdate.aspectRatio as string) ?? '4/3',
            },
          });

      if (existingPlate) {
        if (Object.keys(plateUpdate).length > 0) {
          await tx.galleryPlate.update({
            where: { id: existingPlate.id },
            data: plateUpdate,
          });
        }
      } else {
        await tx.galleryPlate.create({
          data: {
            id,
            code: id,
            titleVi: savedFigure.titleVi,
            titleEn: savedFigure.titleEn,
            captionVi: savedFigure.descriptionVi,
            captionEn: savedFigure.descriptionEn,
            zoneTag: savedFigure.locationVi || 'Bờ suối',
            imageUrl: savedFigure.imageUrl,
            sortOrder: typeof sortOrder === 'number' ? sortOrder : parsePlateSortOrder(id),
            isVisible: typeof isVisible === 'boolean' ? isVisible : true,
            chapter: savedFigure.chapter,
            chapterTitleVi: savedFigure.chapterTitleVi,
            chapterTitleEn: savedFigure.chapterTitleEn,
          },
        });
      }

      return savedFigure;
    });

    if (!updated) {
      return apiError('Không tìm thấy ảnh không gian tương ứng', 404);
    }

    revalidatePath('/', 'layout');
    revalidatePath('/khong-gian');

    await logAction({
      level: 'INFO',
      category: 'CMS',
      action: 'SPATIAL_PLATE_UPDATE',
      actor: auth.user.username,
      details: `Updated spatial figure & gallery plate: ${id}`,
    });

    return apiSuccess(updated, { message: `Cập nhật ${id} thành công` });
  } catch (error: any) {
    console.error('Error updating spatial plate:', error);
    return apiError(error.message || 'Lỗi cập nhật ảnh không gian', 500);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireModuleAuth(req, 'cms');
    if ('errorResponse' in auth) return auth.errorResponse;

    const { searchParams } = new URL(req.url);
    let id = searchParams.get('id');
    const hard = searchParams.get('hard') === 'true';
    if (!id) {
      try {
        const body = await req.json();
        id = body?.id;
      } catch {}
    }

    if (!id) {
      return apiError('Thiếu mã ảnh không gian cần gỡ (id, vd: FIG. 01)', 400);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const existingFigure = await tx.spatialFigure.findUnique({ where: { id: id! } });
      const existingPlate = await tx.galleryPlate.findFirst({
        where: { OR: [{ id: id! }, { code: id! }] },
      });

      if (!existingFigure && !existingPlate) {
        return null;
      }

      if (hard) {
        if (existingFigure) {
          await tx.spatialFigure.delete({ where: { id: id! } });
        }
        await tx.galleryPlate.deleteMany({
          where: { OR: [{ id: id! }, { code: id! }] },
        });
        return { id: id!, deleted: true };
      }

      // Reset image URL to empty string (fallback graphic mode) across both tables
      const clearedFigure = existingFigure
        ? await tx.spatialFigure.update({
            where: { id: id! },
            data: { imageUrl: '', customGlbUrl: null },
          })
        : { id: id!, imageUrl: '', customGlbUrl: null };

      await tx.galleryPlate.updateMany({
        where: { OR: [{ id: id! }, { code: id! }] },
        data: { imageUrl: '' },
      });

      return clearedFigure;
    });

    if (!updated) {
      return apiError('Không tìm thấy ảnh không gian tương ứng', 404);
    }

    revalidatePath('/', 'layout');
    revalidatePath('/khong-gian');

    await logAction({
      level: 'INFO',
      category: 'CMS',
      action: hard ? 'SPATIAL_PLATE_HARD_DELETE' : 'SPATIAL_PLATE_CLEAR_IMAGE',
      actor: auth.user.username,
      details: `${hard ? 'Deleted' : 'Cleared image for'} spatial plate & gallery plate: ${id}`,
    });

    return apiSuccess(updated, `Đã gỡ bỏ ảnh không gian ${id} thành công`);
  } catch (error: any) {
    console.error('Error deleting spatial plate:', error);
    return apiError(error.message || 'Lỗi khi gỡ ảnh không gian', 500);
  }
}
