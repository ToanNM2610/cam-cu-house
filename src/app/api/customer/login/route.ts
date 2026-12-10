import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiError } from '@/lib/api-response';
import { getCommerceModeFlags } from '@/lib/commerce-guard';
import {
  verifyCustomerPassword,
  createCustomerSessionToken,
  getCustomerSessionCookieOptions,
} from '@/lib/customerAuth';
import { checkHoneypots, getClientIp, isIpBanned } from '@/lib/antiSpam';
import {
  checkLoginLockout,
  recordFailedAttempt,
  clearLoginAttempts,
} from '@/lib/login-attempt';

export const dynamic = 'force-dynamic';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

function normalizePhone(raw: string): string {
  const cleaned = raw.trim().replace(/[\s.-]/g, '');
  if (cleaned.startsWith('+84')) return `0${cleaned.slice(3)}`;
  if (cleaned.startsWith('84') && cleaned.length >= 10) return `0${cleaned.slice(2)}`;
  return cleaned;
}

export async function POST(req: NextRequest) {
  const { enableCustomerPortal } = await getCommerceModeFlags();
  if (!enableCustomerPortal) {
    return apiError('Cổng tài khoản khách hàng hiện đang TẮT.', 403);
  }

  const ip = getClientIp(req);
  const banStatus = await isIpBanned(ip);
  if (banStatus.isBlocked) {
    return apiError(banStatus.reason || 'Địa chỉ IP của bạn tạm thời bị khóa an ninh.', 403);
  }

  try {
    const body = await req.json();
    if (body && typeof body === 'object' && checkHoneypots(body)) {
      return apiError('Yêu cầu không hợp lệ', 400);
    }

    const { identifier, password } = body || {};
    const cleanId = String(identifier || '').trim();
    const rawPassword = String(password || '');

    if (!cleanId || !rawPassword) {
      return apiError('Vui lòng nhập Email/SĐT và mật khẩu.', 400);
    }

    const isEmail = cleanId.includes('@');
    const normalizedId = isEmail ? cleanId.toLowerCase() : normalizePhone(cleanId);
    const attemptKey = `customer_login::${ip}::${normalizedId}`;

    const lockout = await checkLoginLockout(attemptKey);
    if (lockout.locked) {
      return apiError(
        `Đăng nhập sai quá 5 lần. Vui lòng thử lại sau ${lockout.remainingMinutes} phút.`,
        429
      );
    }

    const customer = isEmail
      ? await prisma.customer.findUnique({ where: { email: normalizedId } })
      : await prisma.customer.findUnique({ where: { phone: normalizedId } });

    if (!customer || !customer.passwordHash) {
      const attemptRes = await recordFailedAttempt(
        attemptKey,
        MAX_FAILED_ATTEMPTS,
        LOCKOUT_DURATION_MS
      );
      if (attemptRes.locked) {
        return apiError('Đăng nhập sai quá 5 lần. Tài khoản tạm khóa 15 phút.', 429);
      }
      return apiError('Sai Email/SĐT hoặc mật khẩu.', 401);
    }

    const valid = verifyCustomerPassword(rawPassword, customer.passwordHash);
    if (!valid) {
      const attemptRes = await recordFailedAttempt(
        attemptKey,
        MAX_FAILED_ATTEMPTS,
        LOCKOUT_DURATION_MS
      );
      if (attemptRes.locked) {
        return apiError('Đăng nhập sai quá 5 lần. Tài khoản tạm khóa 15 phút.', 429);
      }
      return apiError('Sai Email/SĐT hoặc mật khẩu.', 401);
    }

    if (!customer.isActive || customer.segment === 'BLACKLIST') {
      return apiError('Tài khoản của bạn đang bị tạm khóa hoặc hạn chế.', 403);
    }

    await clearLoginAttempts(attemptKey);

    const token = createCustomerSessionToken({
      id: customer.id,
      email: customer.email,
      fullName: customer.fullName,
    });
    const cookieOpts = getCustomerSessionCookieOptions();

    const safeCustomer = {
      id: customer.id,
      fullName: customer.fullName,
      email: customer.email,
      phone: customer.phone,
      segment: customer.segment,
      loyaltyPoints: customer.loyaltyPoints,
      totalSpent: customer.totalSpent,
      orderCount: customer.orderCount,
      createdAt: customer.createdAt,
    };

    const res = NextResponse.json({ success: true, data: safeCustomer });
    res.cookies.set(cookieOpts.name, token, {
      httpOnly: cookieOpts.httpOnly,
      sameSite: cookieOpts.sameSite,
      path: cookieOpts.path,
      maxAge: cookieOpts.maxAge,
      secure: cookieOpts.secure,
    });
    return res;
  } catch (error) {
    console.error('Customer login error:', error);
    return apiError('Lỗi kết nối hệ thống đăng nhập.', 500);
  }
}
