import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';
import { getCommerceModeFlags } from '@/lib/commerce-guard';
import {
  getCustomerSessionUser,
  getCustomerSessionCookieOptions,
} from '@/lib/customerAuth';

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

async function buildPersonalDataExport(customerId: string) {
  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      avatarUrl: true,
      segment: true,
      loyaltyPoints: true,
      totalSpent: true,
      orderCount: true,
      createdAt: true,
      updatedAt: true,
      addresses: {
        orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
      },
      wishlists: {
        orderBy: { createdAt: 'desc' },
      },
      orders: {
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          orderCode: true,
          source: true,
          fulfillmentType: true,
          scheduledTime: true,
          customerName: true,
          customerPhone: true,
          customerEmail: true,
          shippingAddress: true,
          customerNote: true,
          subtotal: true,
          shippingFee: true,
          discountAmount: true,
          taxAmount: true,
          totalAmount: true,
          voucherCode: true,
          paymentMethod: true,
          paymentStatus: true,
          orderStatus: true,
          createdAt: true,
          items: {
            select: {
              id: true,
              menuItemId: true,
              itemNameVi: true,
              itemNameEn: true,
              unitPrice: true,
              quantity: true,
              selectedOptions: true,
              itemNote: true,
              lineTotal: true,
            },
          },
        },
      },
      loyaltyLogs: {
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!customer) return null;

  return {
    exportedAt: new Date().toISOString(),
    regulation: 'Nghị định 13/2023/NĐ-CP về Bảo vệ dữ liệu cá nhân',
    dataController: 'Cẩm Cù House (camcuhouse.online)',
    profile: {
      id: customer.id,
      fullName: customer.fullName,
      email: customer.email,
      phone: customer.phone,
      avatarUrl: customer.avatarUrl,
      segment: customer.segment,
      loyaltyPoints: customer.loyaltyPoints,
      totalSpent: customer.totalSpent,
      orderCount: customer.orderCount,
      createdAt: customer.createdAt,
      updatedAt: customer.updatedAt,
    },
    addresses: customer.addresses,
    wishlists: customer.wishlists,
    orders: customer.orders,
    loyaltyLogs: customer.loyaltyLogs,
  };
}

async function anonymizeCustomerData(customerId: string) {
  await prisma.$transaction(async (tx) => {
    await tx.customerAddress.deleteMany({ where: { customerId } });
    await tx.customerWishlist.deleteMany({ where: { customerId } });

    await tx.order.updateMany({
      where: { customerId },
      data: {
        customerName: 'Khách hàng đã ẩn danh',
        customerPhone: 'DELETED',
        customerEmail: null,
        shippingAddress: null,
        customerNote: null,
      },
    });

    await tx.customer.update({
      where: { id: customerId },
      data: {
        fullName: 'Tài khoản đã xóa theo yêu cầu (NĐ 13/2023)',
        email: null,
        phone: null,
        passwordHash: null,
        avatarUrl: null,
        crmNote: null,
        isActive: false,
        segment: 'ANONYMIZED',
      },
    });
  });
}

function clearCustomerSessionCookie(res: NextResponse) {
  const opts = getCustomerSessionCookieOptions();
  res.cookies.set(opts.name, '', {
    httpOnly: opts.httpOnly,
    sameSite: opts.sameSite,
    path: opts.path,
    secure: opts.secure,
    maxAge: 0,
  });
}

/**
 * GET /api/customer/privacy — Export customer's personal data (NĐ 13/2023)
 */
export async function GET(req: NextRequest) {
  const auth = await authorizeCustomer(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const payload = await buildPersonalDataExport(auth.customer.id);
    if (!payload) {
      return apiError('Không tìm thấy hồ sơ khách hàng', 404);
    }

    const { searchParams } = new URL(req.url);
    const download = searchParams.get('download') === '1';

    if (download) {
      return new NextResponse(JSON.stringify({ success: true, data: payload }, null, 2), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Disposition': `attachment; filename="camcu-personal-data-${auth.customer.id}.json"`,
          'Cache-Control': 'no-store, max-age=0',
        },
      });
    }

    return apiSuccess(payload);
  } catch (error) {
    console.error('GET /api/customer/privacy error:', error);
    return apiError('Không thể xuất dữ liệu cá nhân', 500);
  }
}

/**
 * POST /api/customer/privacy — Export or anonymize/delete personal data (NĐ 13/2023)
 */
export async function POST(req: NextRequest) {
  const auth = await authorizeCustomer(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action || '').trim().toLowerCase();

    if (action === 'export') {
      const payload = await buildPersonalDataExport(auth.customer.id);
      if (!payload) return apiError('Không tìm thấy hồ sơ khách hàng', 404);
      return apiSuccess(payload);
    }

    if (action === 'delete' || action === 'anonymize') {
      await anonymizeCustomerData(auth.customer.id);
      const res = apiSuccess(
        { anonymized: true },
        { message: 'Đã xóa và ẩn danh dữ liệu cá nhân theo Nghị định 13/2023/NĐ-CP.' }
      );
      clearCustomerSessionCookie(res);
      return res;
    }

    return apiError('Thao tác không hợp lệ (chỉ hỗ trợ export, delete, anonymize).', 400);
  } catch (error) {
    console.error('POST /api/customer/privacy error:', error);
    return apiError('Không thể xử lý yêu cầu quyền riêng tư', 500);
  }
}

/**
 * DELETE /api/customer/privacy — Anonymize/delete customer personal data & clear session cookie
 */
export async function DELETE(req: NextRequest) {
  const auth = await authorizeCustomer(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    await anonymizeCustomerData(auth.customer.id);
    const res = apiSuccess(
      { anonymized: true },
      { message: 'Đã xóa và ẩn danh dữ liệu cá nhân theo Nghị định 13/2023/NĐ-CP.' }
    );
    clearCustomerSessionCookie(res);
    return res;
  } catch (error) {
    console.error('DELETE /api/customer/privacy error:', error);
    return apiError('Không thể xóa/ẩn danh dữ liệu cá nhân', 500);
  }
}
