import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';
import { getCommerceModeFlags } from '@/lib/commerce-guard';
import { getCustomerSessionUser } from '@/lib/customerAuth';

export const dynamic = 'force-dynamic';

async function authorizeCustomer(req: NextRequest) {
  const { enableCustomerPortal } = await getCommerceModeFlags();
  if (!enableCustomerPortal) {
    return { errorResponse: apiError('Cổng tài khoản khách hàng hiện đang TẮT.', 403) };
  }
  const customer = await getCustomerSessionUser(req);
  if (!customer) {
    return { errorResponse: apiError('Vui lòng đăng nhập tài khoản khách hàng.', 401) };
  }
  return { customer };
}

export async function GET(req: NextRequest) {
  const auth = await authorizeCustomer(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const entries = await prisma.customerWishlist.findMany({
      where: { customerId: auth.customer.id },
      orderBy: { createdAt: 'desc' },
    });

    const menuItemIds = entries.map((e) => e.menuItemId);
    const items =
      menuItemIds.length > 0
        ? await prisma.menuItem.findMany({
            where: { id: { in: menuItemIds } },
            select: {
              id: true,
              categoryId: true,
              nameVi: true,
              nameEn: true,
              vietnameseTitle: true,
              name: true,
              priceVnd: true,
              salePriceVnd: true,
              isAvailable: true,
              isVisible: true,
              allowOrdering: true,
            },
          })
        : [];

    const itemMap = new Map(items.map((item) => [item.id, item]));
    const enriched = entries.map((entry) => ({
      id: entry.id,
      menuItemId: entry.menuItemId,
      createdAt: entry.createdAt,
      item: itemMap.get(entry.menuItemId) || null,
    }));

    return apiSuccess(enriched);
  } catch (error) {
    console.error('GET /api/customer/wishlist error:', error);
    return apiError('Không thể tải danh sách món yêu thích', 500);
  }
}

export async function POST(req: NextRequest) {
  const auth = await authorizeCustomer(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const body = await req.json();
    const menuItemId = String(body?.menuItemId || '').trim();
    if (!menuItemId) {
      return apiError('Thiếu mã món (menuItemId)', 400);
    }

    const menuItem = await prisma.menuItem.findUnique({
      where: { id: menuItemId },
      select: { id: true, isVisible: true },
    });
    if (!menuItem || !menuItem.isVisible) {
      return apiError('Không tìm thấy món trong thực đơn', 404);
    }

    const saved = await prisma.customerWishlist.upsert({
      where: {
        customerId_menuItemId: {
          customerId: auth.customer.id,
          menuItemId,
        },
      },
      update: {},
      create: {
        customerId: auth.customer.id,
        menuItemId,
      },
    });

    return apiSuccess(saved, { message: 'Đã lưu vào danh sách yêu thích' }, 201);
  } catch (error) {
    console.error('POST /api/customer/wishlist error:', error);
    return apiError('Không thể lưu món yêu thích', 500);
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await authorizeCustomer(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { searchParams } = new URL(req.url);
    let menuItemId = searchParams.get('menuItemId')?.trim() || '';
    let id = searchParams.get('id')?.trim() || '';

    if (!menuItemId && !id) {
      const body = await req.json().catch(() => ({}));
      menuItemId = String(body?.menuItemId || '').trim();
      id = String(body?.id || '').trim();
    }

    if (!menuItemId && !id) {
      return apiError('Thiếu mã món (menuItemId) hoặc id', 400);
    }

    const result = await prisma.customerWishlist.deleteMany({
      where: id
        ? { id, customerId: auth.customer.id }
        : { menuItemId, customerId: auth.customer.id },
    });

    if (result.count === 0) {
      return apiError('Món không có trong danh sách yêu thích', 404);
    }

    return apiSuccess({ menuItemId: menuItemId || null, id: id || null }, { message: 'Đã bỏ khỏi danh sách yêu thích' });
  } catch (error) {
    console.error('DELETE /api/customer/wishlist error:', error);
    return apiError('Không thể xóa khỏi danh sách yêu thích', 500);
  }
}
