import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';
import { requireAuth } from '@/lib/auth';
import { recordAuditLog } from '@/lib/audit';
import { encryptSecret } from '@/lib/crypto';
import { getPaymentGatewayAdapter } from '@/lib/adapters/payment-gateway';
import { getShippingCarrierAdapter } from '@/lib/adapters/shipping-carrier';
import { getEInvoiceAdapter } from '@/lib/adapters/einvoice';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req, ['SUPER_ADMIN', 'ACCOUNTANT', 'SALES_CSKH']);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const [csRes, siteRes, storeRes] = await Promise.all([
      prisma.commerceSettings.findUnique({ where: { id: 'commerce-settings' } }).catch(() => null),
      prisma.siteSettings
        .findUnique({
          where: { id: 'default' },
          select: {
            zaloUrl: true,
            messengerUrl: true,
            whatsappUrl: true,
          },
        })
        .catch(() => null),
      prisma.storeSettings
        .findUnique({
          where: { id: 'default' },
          select: {
            zaloUrl: true,
            messengerUrl: true,
            whatsappUrl: true,
            announcement: true,
            announcementEn: true,
          },
        })
        .catch(() => null),
    ]);
    let cs = csRes;
    if (!cs) {
      cs = await prisma.commerceSettings.create({
        data: {
          id: 'commerce-settings',
          commerceEnabled: false,
          enableCustomerPortal: false,
          enableNewsletter: false,
          enableQuickSupportWidget: true,
          enableSupportHotline: true,
          enableSupportZalo: true,
          enableSupportMessenger: false,
          enableSupportWhatsApp: false,
        },
      });
    }

    const [vnpaySt, momoSt, ghnSt, ghtkSt, vtpSt, vnptSt] = await Promise.all([
      getPaymentGatewayAdapter('VNPAY').getStatus(),
      getPaymentGatewayAdapter('MOMO').getStatus(),
      getShippingCarrierAdapter('GHN').getStatus(),
      getShippingCarrierAdapter('GHTK').getStatus(),
      getShippingCarrierAdapter('VIETTEL_POST').getStatus(),
      getEInvoiceAdapter('VNPT').getStatus(),
    ]);

    return apiSuccess({
      ...cs,
      webhookSecret: cs.webhookSecret ? '********' : '',
      zaloUrl: siteRes?.zaloUrl || storeRes?.zaloUrl || 'https://zalo.me/0382851688',
      messengerUrl: siteRes?.messengerUrl || storeRes?.messengerUrl || '',
      whatsappUrl: siteRes?.whatsappUrl || storeRes?.whatsappUrl || '',
      announcement: storeRes?.announcement ?? '',
      announcementEn: storeRes?.announcementEn ?? '',
      adapterStatuses: {
        paymentGateways: [
          { provider: 'VNPAY', ...vnpaySt },
          { provider: 'MOMO', ...momoSt },
        ],
        shippingCarriers: [
          { provider: 'GHN', ...ghnSt },
          { provider: 'GHTK', ...ghtkSt },
          { provider: 'VIETTEL_POST', ...vtpSt },
        ],
        eInvoices: [
          { provider: 'VNPT', ...vnptSt },
        ],
      },
    });
  } catch (error) {
    console.error('Error loading commerce settings:', error);
    return apiError('Không thể tải cấu hình Chế độ Kép & Thanh toán', 500);
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAuth(req, ['SUPER_ADMIN']);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const body = await req.json();

    const updateData: Record<string, unknown> = {};
    const boolFields = [
      'commerceEnabled',
      'enableDelivery',
      'enablePickup',
      'enableDineInBbq',
      'enableCod',
      'enableVietQr',
      'enableEwallet',
      'enableCard',
      'enableCustomerPortal',
      'enableNewsletter',
      'enableQuickSupportWidget',
      'enableSupportHotline',
      'enableSupportZalo',
      'enableSupportMessenger',
      'enableSupportWhatsApp',
    ];
    for (const f of boolFields) {
      if (typeof body[f] === 'boolean') updateData[f] = body[f];
    }

    if (body.bankId !== undefined) updateData.bankId = String(body.bankId).trim().toUpperCase();
    if (body.bankAccountNo !== undefined) updateData.bankAccountNo = String(body.bankAccountNo).trim();
    if (body.bankAccountName !== undefined) updateData.bankAccountName = String(body.bankAccountName).trim().toUpperCase();
    if (body.vietQrTemplate !== undefined) updateData.vietQrTemplate = body.vietQrTemplate;
    if (typeof body.vatPercent === 'number') updateData.vatPercent = Math.min(20, Math.max(0, Math.round(body.vatPercent)));
    if (typeof body.defaultFreeShipThreshold === 'number') {
      updateData.defaultFreeShipThreshold = Math.max(0, Math.round(body.defaultFreeShipThreshold));
    }
    if (body.orderNotificationEmail !== undefined) updateData.orderNotificationEmail = body.orderNotificationEmail || null;
    if (typeof body.webhookSecret === 'string') {
      const trimmedSecret = body.webhookSecret.trim();
      if (trimmedSecret === '') {
        updateData.webhookSecret = null;
      } else if (trimmedSecret !== '********' && !trimmedSecret.includes('••••')) {
        updateData.webhookSecret = encryptSecret(trimmedSecret);
      }
    }

    const updated = await prisma.commerceSettings.upsert({
      where: { id: 'commerce-settings' },
      update: updateData,
      create: {
        id: 'commerce-settings',
        ...updateData,
      },
    });

    // Keep SiteSettings & StoreSettings dual-mode flags & support/announcement fields in sync cleanly
    const siteUpdateData: Record<string, unknown> = {
      commerceEnabled: updated.commerceEnabled,
      enableCustomerPortal: updated.enableCustomerPortal,
      enableNewsletter: updated.enableNewsletter,
      enableSupportWidget: updated.enableQuickSupportWidget,
      enableHotline: updated.enableSupportHotline,
      enableZalo: updated.enableSupportZalo,
      enableMessenger: updated.enableSupportMessenger,
      enableWhatsApp: updated.enableSupportWhatsApp,
    };
    const storeUpdateData: Record<string, unknown> = {};
    if (typeof body.zaloUrl === 'string') {
      siteUpdateData.zaloUrl = body.zaloUrl.trim();
      storeUpdateData.zaloUrl = body.zaloUrl.trim();
    }
    if (typeof body.messengerUrl === 'string') {
      siteUpdateData.messengerUrl = body.messengerUrl.trim();
      storeUpdateData.messengerUrl = body.messengerUrl.trim();
    }
    if (typeof body.whatsappUrl === 'string') {
      siteUpdateData.whatsappUrl = body.whatsappUrl.trim();
      storeUpdateData.whatsappUrl = body.whatsappUrl.trim();
    }
    if (typeof body.announcement === 'string') storeUpdateData.announcement = body.announcement.trim();
    if (typeof body.announcementEn === 'string') storeUpdateData.announcementEn = body.announcementEn.trim();

    await prisma.siteSettings
      .update({
        where: { id: 'default' },
        data: siteUpdateData,
      })
      .catch(() => {});

    if (Object.keys(storeUpdateData).length > 0) {
      await prisma.storeSettings
        .update({
          where: { id: 'default' },
          data: storeUpdateData,
        })
        .catch(() => {});
    }

    await recordAuditLog({
      action: 'DUAL_MODE_SETTINGS_UPDATE',
      module: 'SYSTEM',
      recordId: 'commerce-settings',
      details: `commerceEnabled=${updated.commerceEnabled} customerPortal=${updated.enableCustomerPortal} messenger=${updated.enableSupportMessenger} whatsapp=${updated.enableSupportWhatsApp}`,
      user: auth.user,
      req,
    });

    revalidatePath('/', 'layout');
    return apiSuccess(
      { ...updated, webhookSecret: updated.webhookSecret ? '********' : '' },
      { message: 'Đã lưu cấu hình Chế độ Kép & đồng bộ trang chủ' }
    );
  } catch (error: any) {
    console.error('Error saving commerce settings:', error);
    return apiError(error?.message || 'Lỗi lưu cấu hình Chế độ Kép', 500);
  }
}
