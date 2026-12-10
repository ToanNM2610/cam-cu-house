import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';
import { requireModuleAuth } from '@/lib/auth';
import { recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireModuleAuth(req, 'menu');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const menuItemId = new URL(req.url).searchParams.get('menuItemId');
    const [variants, optionGroups, item] = await Promise.all([
      menuItemId
        ? prisma.productVariant.findMany({
            where: { menuItemId },
            orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
          })
        : Promise.resolve([]),
      prisma.productOptionGroup.findMany({ orderBy: { createdAt: 'asc' } }),
      menuItemId
        ? prisma.menuItem.findUnique({
            where: { id: menuItemId },
            select: { id: true, optionGroups: true },
          })
        : Promise.resolve(null),
    ]);

    const assignedOptionGroupIds = Array.isArray(item?.optionGroups)
      ? item.optionGroups.filter((x): x is string => typeof x === 'string')
      : [];

    return apiSuccess({ variants, optionGroups, assignedOptionGroupIds });
  } catch (error) {
    console.error('Error loading variants & option groups:', error);
    return apiError('Không thể tải biến thể và nhóm tùy chọn món', 500);
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireModuleAuth(req, 'menu');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const body = await req.json();
    const { kind } = body;

    if (kind === 'variant') {
      const { menuItemId, nameVi, nameEn, sku, priceVnd, salePriceVnd, stockOnHand } = body;
      if (!menuItemId || !String(nameVi || '').trim()) {
        return apiError('Thiếu mã món hoặc tên biến thể', 400);
      }
      const sortOrder = await prisma.productVariant.count({ where: { menuItemId } });
      const created = await prisma.productVariant.create({
        data: {
          menuItemId,
          nameVi: String(nameVi).trim(),
          nameEn: nameEn ? String(nameEn).trim() : null,
          sku: sku ? String(sku).trim() : null,
          priceVnd: Math.max(0, Math.round(Number(priceVnd) || 0)),
          salePriceVnd: salePriceVnd ? Math.max(0, Math.round(Number(salePriceVnd))) : null,
          stockOnHand: Math.max(0, Math.round(Number(stockOnHand) || 0)),
          sortOrder,
          isActive: true,
        },
      });
      await recordAuditLog({
        action: 'PRODUCT_VARIANT_CREATE',
        module: 'PIM',
        recordId: created.id,
        details: `${menuItemId}:${created.nameVi}`,
        afterData: created,
        user: auth.user,
        req,
      });
      revalidatePath('/', 'layout');
      return apiSuccess(created, { message: 'Đã thêm biến thể mới' }, 201);
    }

    if (kind === 'optionGroup') {
      const { nameVi, nameEn, type = 'SINGLE', required = false, options = [] } = body;
      if (!String(nameVi || '').trim() || !Array.isArray(options) || options.length === 0) {
        return apiError('Vui lòng nhập tên nhóm tùy chọn và ít nhất 1 lựa chọn', 400);
      }
      const created = await prisma.productOptionGroup.create({
        data: {
          nameVi: String(nameVi).trim(),
          nameEn: nameEn ? String(nameEn).trim() : null,
          type: type === 'MULTIPLE' ? 'MULTIPLE' : 'SINGLE',
          required: Boolean(required),
          options: options.map((o: any) => ({
            labelVi: String(o.labelVi || '').trim(),
            labelEn: o.labelEn ? String(o.labelEn).trim() : '',
            priceDelta: Math.round(Number(o.priceDelta) || 0),
          })),
          isActive: true,
        },
      });
      await recordAuditLog({
        action: 'OPTION_GROUP_CREATE',
        module: 'PIM',
        recordId: created.id,
        details: created.nameVi,
        afterData: created,
        user: auth.user,
        req,
      });
      revalidatePath('/', 'layout');
      return apiSuccess(created, { message: 'Đã tạo nhóm tùy chọn mới' }, 201);
    }

    if (kind === 'assignOptionGroups') {
      const { menuItemId, optionGroupIds } = body;
      if (!menuItemId || !Array.isArray(optionGroupIds)) {
        return apiError('Thiếu mã món hoặc danh sách nhóm tùy chọn', 400);
      }
      const cleanIds = optionGroupIds.filter((x: unknown): x is string => typeof x === 'string');
      await prisma.menuItem.update({
        where: { id: menuItemId },
        data: { optionGroups: cleanIds },
      });
      await recordAuditLog({
        action: 'MENU_ASSIGN_OPTIONS',
        module: 'PIM',
        recordId: menuItemId,
        details: `${cleanIds.length} nhóm tùy chọn`,
        afterData: { optionGroups: cleanIds },
        user: auth.user,
        req,
      });
      revalidatePath('/', 'layout');
      return apiSuccess({ menuItemId, optionGroups: cleanIds }, { message: 'Đã lưu liên kết tùy chọn cho món' });
    }

    return apiError('Loại thao tác không hợp lệ', 400);
  } catch (error: any) {
    console.error('Error creating variant/option group:', error);
    return apiError(error?.message || 'Lỗi tạo biến thể / tùy chọn', 400);
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireModuleAuth(req, 'menu');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const body = await req.json();
    const { kind, id } = body;
    if (!id) return apiError('Thiếu id cần cập nhật', 400);

    if (kind === 'optionGroup') {
      const updated = await prisma.productOptionGroup.update({
        where: { id },
        data: {
          nameVi: body.nameVi !== undefined ? String(body.nameVi).trim() : undefined,
          nameEn: body.nameEn !== undefined ? (body.nameEn ? String(body.nameEn).trim() : null) : undefined,
          type: body.type !== undefined ? (body.type === 'MULTIPLE' ? 'MULTIPLE' : 'SINGLE') : undefined,
          required: typeof body.required === 'boolean' ? body.required : undefined,
          isActive: typeof body.isActive === 'boolean' ? body.isActive : undefined,
          options: Array.isArray(body.options) ? body.options : undefined,
        },
      });
      revalidatePath('/', 'layout');
      return apiSuccess(updated, { message: 'Đã cập nhật nhóm tùy chọn' });
    }

    const updated = await prisma.productVariant.update({
      where: { id },
      data: {
        nameVi: body.nameVi !== undefined ? String(body.nameVi).trim() : undefined,
        nameEn: body.nameEn !== undefined ? (body.nameEn ? String(body.nameEn).trim() : null) : undefined,
        sku: body.sku !== undefined ? (body.sku ? String(body.sku).trim() : null) : undefined,
        priceVnd: typeof body.priceVnd === 'number' ? Math.max(0, Math.round(body.priceVnd)) : undefined,
        salePriceVnd:
          body.salePriceVnd !== undefined
            ? body.salePriceVnd
              ? Math.max(0, Math.round(Number(body.salePriceVnd)))
              : null
            : undefined,
        stockOnHand: typeof body.stockOnHand === 'number' ? Math.max(0, Math.round(body.stockOnHand)) : undefined,
        isActive: typeof body.isActive === 'boolean' ? body.isActive : undefined,
      },
    });
    revalidatePath('/', 'layout');
    return apiSuccess(updated, { message: 'Đã cập nhật biến thể' });
  } catch (error: any) {
    return apiError(error?.message || 'Lỗi cập nhật biến thể', 400);
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireModuleAuth(req, 'menu');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { searchParams } = new URL(req.url);
    const kind = searchParams.get('kind') || 'variant';
    const id = searchParams.get('id');
    if (!id) return apiError('Thiếu id cần xóa', 400);

    if (kind === 'optionGroup') {
      await prisma.productOptionGroup.delete({ where: { id } });
      revalidatePath('/', 'layout');
      return apiSuccess({ id }, { message: 'Đã xóa nhóm tùy chọn' });
    }

    await prisma.productVariant.delete({ where: { id } });
    revalidatePath('/', 'layout');
    return apiSuccess({ id }, { message: 'Đã xóa biến thể' });
  } catch (error: any) {
    return apiError(error?.message || 'Lỗi xóa biến thể', 400);
  }
}
