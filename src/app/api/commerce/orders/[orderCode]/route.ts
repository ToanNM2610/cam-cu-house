import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';
import { requireCommerceEnabled } from '@/lib/commerce-guard';
import { getSessionUser } from '@/lib/auth';
import { getCustomerSessionUser } from '@/lib/customerAuth';
import { canViewCostPrice } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

function normalizePhoneDigits(value: string | null | undefined): string {
  return String(value || '')
    .replace(/\D/g, '')
    .replace(/^84(?=\d{8,10}$)/, '0');
}

export async function GET(
  req: NextRequest,
  { params }: { params: { orderCode: string } }
) {
  const block = await requireCommerceEnabled();
  if (block) return block;

  try {
    const cleanCode = String(params.orderCode || '').trim().toUpperCase();
    if (!cleanCode) {
      return apiError('Thiếu mã đơn hàng', 400);
    }

    const order = await prisma.order.findUnique({
      where: { orderCode: cleanCode },
      include: { items: true, shipments: true },
    });
    if (!order) return apiError('Không tìm thấy đơn hàng', 404);

    const [adminUser, customerUser] = await Promise.all([
      getSessionUser(req).catch(() => null),
      getCustomerSessionUser(req).catch(() => null),
    ]);

    const { searchParams } = new URL(req.url);
    const providedLast4 = normalizePhoneDigits(searchParams.get('last4'));
    const providedPhone = normalizePhoneDigits(searchParams.get('phone'));

    const orderPhoneDigits = normalizePhoneDigits(order.customerPhone);
    const orderLast4 = orderPhoneDigits.slice(-4);

    const isAdmin = Boolean(adminUser);
    const isOwnerCustomer = Boolean(
      customerUser &&
        (order.customerId === customerUser.id ||
          (customerUser.phone &&
            normalizePhoneDigits(customerUser.phone) === orderPhoneDigits))
    );
    const isPhoneMatched = Boolean(
      orderLast4.length === 4 &&
        ((providedLast4.length === 4 && providedLast4 === orderLast4) ||
          (providedPhone.length >= 4 &&
            (providedPhone === orderPhoneDigits ||
              providedPhone.slice(-4) === orderLast4)))
    );

    if (!isAdmin && !isOwnerCustomer && !isPhoneMatched) {
      return apiSuccess({
        orderCode: order.orderCode,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        fulfillmentType: order.fulfillmentType,
        createdAt: order.createdAt,
        requiresPhoneVerification: true,
        items: order.items.map((item) => ({
          id: item.id,
          itemNameVi: item.itemNameVi,
          itemNameEn: item.itemNameEn,
          quantity: item.quantity,
          selectedOptions: item.selectedOptions,
        })),
      });
    }

    const showCost = Boolean(adminUser && canViewCostPrice(adminUser.role));

    return apiSuccess({
      id: order.id,
      orderCode: order.orderCode,
      source: order.source,
      fulfillmentType: order.fulfillmentType,
      scheduledTime: order.scheduledTime,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      customerEmail: order.customerEmail,
      shippingAddress: order.shippingAddress,
      customerNote: order.customerNote,
      subtotal: order.subtotal,
      shippingFee: order.shippingFee,
      discountAmount: order.discountAmount,
      taxAmount: order.taxAmount,
      ...(showCost ? { costTotal: order.costTotal } : {}),
      totalAmount: order.totalAmount,
      voucherCode: order.voucherCode,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      paymentRef: order.paymentRef,
      paidAt: order.paidAt,
      orderStatus: order.orderStatus,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      requiresPhoneVerification: false,
      items: order.items.map((item) => ({
        id: item.id,
        menuItemId: item.menuItemId,
        itemNameVi: item.itemNameVi,
        itemNameEn: item.itemNameEn,
        unitPrice: item.unitPrice,
        ...(showCost ? { costPrice: item.costPrice } : {}),
        quantity: item.quantity,
        selectedOptions: item.selectedOptions,
        itemNote: item.itemNote,
        lineTotal: item.lineTotal,
      })),
      shipments: order.shipments,
    });
  } catch {
    return apiError('Lỗi tra cứu đơn hàng', 500);
  }
}
