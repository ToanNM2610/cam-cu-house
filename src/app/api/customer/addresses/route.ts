import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';
import { getCommerceModeFlags } from '@/lib/commerce-guard';
import { getCustomerSessionUser } from '@/lib/customerAuth';

export const dynamic = 'force-dynamic';

function normalizePhone(raw: unknown): string {
  const cleaned = String(raw || '').trim().replace(/[\s.-]/g, '');
  if (cleaned.startsWith('+84')) return `0${cleaned.slice(3)}`;
  if (cleaned.startsWith('84') && cleaned.length >= 10) return `0${cleaned.slice(2)}`;
  return cleaned;
}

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
    const addresses = await prisma.customerAddress.findMany({
      where: { customerId: auth.customer.id },
      orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
    });
    return apiSuccess(addresses);
  } catch (error) {
    console.error('GET /api/customer/addresses error:', error);
    return apiError('Không thể tải sổ địa chỉ', 500);
  }
}

export async function POST(req: NextRequest) {
  const auth = await authorizeCustomer(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const body = await req.json();
    const label = String(body?.label || 'Nhà riêng').trim().slice(0, 60);
    const recipientName = String(body?.recipientName || '').trim();
    const phone = normalizePhone(body?.phone);
    const addressLine = String(body?.addressLine || '').trim();
    const wardDistrict = String(body?.wardDistrict || '').trim();
    const provinceCity = String(body?.provinceCity || 'Đắk Nông / Lâm Đồng').trim();
    const note = body?.note ? String(body.note).trim().slice(0, 300) : null;
    const requestedDefault = Boolean(body?.isDefault);

    if (recipientName.length < 2 || !addressLine || !wardDistrict || !provinceCity) {
      return apiError('Vui lòng điền đầy đủ tên người nhận, số nhà/đường, phường/xã và tỉnh/thành.', 400);
    }
    if (!/^[0-9]{8,15}$/.test(phone)) {
      return apiError('Số điện thoại người nhận không hợp lệ (8–15 chữ số).', 400);
    }

    const created = await prisma.$transaction(async (tx) => {
      const existingCount = await tx.customerAddress.count({
        where: { customerId: auth.customer.id },
      });
      const isDefault = requestedDefault || existingCount === 0;

      if (isDefault) {
        await tx.customerAddress.updateMany({
          where: { customerId: auth.customer.id, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.customerAddress.create({
        data: {
          customerId: auth.customer.id,
          label,
          recipientName,
          phone,
          addressLine,
          wardDistrict,
          provinceCity,
          note,
          isDefault,
        },
      });
    });

    return apiSuccess(created, { message: 'Đã thêm địa chỉ mới' }, 201);
  } catch (error) {
    console.error('POST /api/customer/addresses error:', error);
    return apiError('Không thể lưu địa chỉ giao hàng', 500);
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await authorizeCustomer(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const body = await req.json();
    const id = String(body?.id || '').trim();
    if (!id) return apiError('Thiếu mã địa chỉ (id)', 400);

    const existing = await prisma.customerAddress.findUnique({ where: { id } });
    if (!existing || existing.customerId !== auth.customer.id) {
      return apiError('Không tìm thấy địa chỉ thuộc tài khoản của bạn', 404);
    }

    const updateData: Record<string, unknown> = {};
    if (body.label !== undefined) updateData.label = String(body.label).trim().slice(0, 60) || 'Nhà riêng';
    if (body.recipientName !== undefined) {
      const name = String(body.recipientName).trim();
      if (name.length < 2) return apiError('Tên người nhận tối thiểu 2 ký tự', 400);
      updateData.recipientName = name;
    }
    if (body.phone !== undefined) {
      const phone = normalizePhone(body.phone);
      if (!/^[0-9]{8,15}$/.test(phone)) return apiError('Số điện thoại không hợp lệ', 400);
      updateData.phone = phone;
    }
    if (body.addressLine !== undefined) updateData.addressLine = String(body.addressLine).trim();
    if (body.wardDistrict !== undefined) updateData.wardDistrict = String(body.wardDistrict).trim();
    if (body.provinceCity !== undefined) updateData.provinceCity = String(body.provinceCity).trim();
    if (body.note !== undefined) updateData.note = body.note ? String(body.note).trim().slice(0, 300) : null;
    if (typeof body.isDefault === 'boolean') updateData.isDefault = body.isDefault;

    const updated = await prisma.$transaction(async (tx) => {
      if (body.isDefault === true) {
        await tx.customerAddress.updateMany({
          where: { customerId: auth.customer.id, isDefault: true, id: { not: id } },
          data: { isDefault: false },
        });
      }
      return tx.customerAddress.update({
        where: { id },
        data: updateData,
      });
    });

    return apiSuccess(updated, { message: 'Đã cập nhật địa chỉ' });
  } catch (error) {
    console.error('PATCH /api/customer/addresses error:', error);
    return apiError('Không thể cập nhật địa chỉ', 500);
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await authorizeCustomer(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { searchParams } = new URL(req.url);
    let id = searchParams.get('id')?.trim() || '';
    if (!id) {
      const body = await req.json().catch(() => ({}));
      id = String(body?.id || '').trim();
    }
    if (!id) return apiError('Thiếu mã địa chỉ (id)', 400);

    const existing = await prisma.customerAddress.findUnique({ where: { id } });
    if (!existing || existing.customerId !== auth.customer.id) {
      return apiError('Không tìm thấy địa chỉ thuộc tài khoản của bạn', 404);
    }

    await prisma.$transaction(async (tx) => {
      await tx.customerAddress.delete({ where: { id } });
      if (existing.isDefault) {
        const nextAddr = await tx.customerAddress.findFirst({
          where: { customerId: auth.customer.id },
          orderBy: { updatedAt: 'desc' },
        });
        if (nextAddr) {
          await tx.customerAddress.update({
            where: { id: nextAddr.id },
            data: { isDefault: true },
          });
        }
      }
    });

    return apiSuccess({ id }, { message: 'Đã xóa địa chỉ' });
  } catch (error) {
    console.error('DELETE /api/customer/addresses error:', error);
    return apiError('Không thể xóa địa chỉ', 500);
  }
}
