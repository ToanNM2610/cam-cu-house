import { prisma } from './prisma';
import { apiError } from './api-response';

export async function getCommerceModeFlags() {
  try {
    const [cs, ss] = await Promise.all([
      prisma.commerceSettings.findUnique({ where: { id: 'commerce-settings' } }).catch(() => null),
      prisma.siteSettings.findUnique({ where: { id: 'default' } }).catch(() => null),
    ]);

    const commerceEnabled = Boolean(cs?.commerceEnabled ?? ss?.commerceEnabled ?? true);
    const enableCustomerPortal = Boolean(cs?.enableCustomerPortal ?? ss?.enableCustomerPortal ?? true);

    return {
      commerceEnabled,
      enableCustomerPortal,
      settings: cs,
    };
  } catch {
    return {
      commerceEnabled: true,
      enableCustomerPortal: true,
      settings: null,
    };
  }
}

export async function requireCommerceEnabled() {
  const { commerceEnabled } = await getCommerceModeFlags();
  if (!commerceEnabled) {
    return apiError(
      'Tính năng đặt hàng trực tuyến hiện đang tạm tắt. Vui lòng liên hệ Hotline 0382 851 688.',
      403
    );
  }
  return null;
}

export async function requireCustomerPortalEnabled() {
  const { enableCustomerPortal } = await getCommerceModeFlags();
  if (!enableCustomerPortal) {
    return apiError(
      'Cổng tài khoản khách hàng hiện đang tạm tắt.',
      403
    );
  }
  return null;
}
