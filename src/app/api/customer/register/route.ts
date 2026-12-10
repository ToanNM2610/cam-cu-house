import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiError } from '@/lib/api-response';
import { getCommerceModeFlags } from '@/lib/commerce-guard';
import {
  hashCustomerPassword,
  createCustomerSessionToken,
  getCustomerSessionCookieOptions,
} from '@/lib/customerAuth';
import { checkHoneypots, getClientIp, isIpBanned } from '@/lib/antiSpam';
import { checkLoginLockout, recordFailedAttempt } from '@/lib/login-attempt';

export const dynamic = 'force-dynamic';

const MAX_REGISTRATIONS_PER_WINDOW = 5;
const WINDOW_AND_LOCKOUT_MS = 15 * 60 * 1000;

function normalizePhone(raw: unknown): string | null {
  if (!raw) return null;
  const cleaned = String(raw).trim().replace(/[\s.-]/g, '');
  if (!cleaned) return null;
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

  const registerKey = `customer_register::${ip}`;
  const lockout = await checkLoginLockout(registerKey);
  if (lockout.locked) {
    return apiError(
      `Bạn đã gửi quá nhiều yêu cầu đăng ký. Vui lòng thử lại sau ${lockout.remainingMinutes} phút.`,
      429
    );
  }

  try {
    const body = await req.json();
    if (body && typeof body === 'object' && checkHoneypots(body)) {
      return apiError('Yêu cầu không hợp lệ', 400);
    }

    const { fullName, email, phone, password } = body || {};

    const cleanName = String(fullName || '').trim();
    const cleanEmail = email ? String(email).trim().toLowerCase() : null;
    const cleanPhone = normalizePhone(phone);
    const rawPassword = String(password || '');

    if (cleanName.length < 2) {
      return apiError('Vui lòng nhập họ tên tối thiểu 2 ký tự.', 400);
    }
    if (!cleanEmail && !cleanPhone) {
      return apiError('Vui lòng nhập Email hoặc Số điện thoại.', 400);
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return apiError('Địa chỉ Email không hợp lệ.', 400);
    }
    if (cleanPhone && !/^[0-9]{8,15}$/.test(cleanPhone)) {
      return apiError('Số điện thoại không hợp lệ (8–15 chữ số).', 400);
    }
    if (rawPassword.length < 6) {
      return apiError('Mật khẩu phải có ít nhất 6 ký tự.', 400);
    }

    await recordFailedAttempt(
      registerKey,
      MAX_REGISTRATIONS_PER_WINDOW,
      WINDOW_AND_LOCKOUT_MS,
      WINDOW_AND_LOCKOUT_MS
    );

    if (cleanEmail) {
      const existingByEmail = await prisma.customer.findUnique({ where: { email: cleanEmail } });
      if (existingByEmail && existingByEmail.passwordHash) {
        return apiError('Email này đã được đăng ký tài khoản.', 409);
      }
    }

    if (cleanPhone) {
      const existingByPhone = await prisma.customer.findUnique({ where: { phone: cleanPhone } });
      if (existingByPhone && existingByPhone.passwordHash) {
        return apiError('Số điện thoại này đã được đăng ký tài khoản.', 409);
      }
    }

    const passwordHash = hashCustomerPassword(rawPassword);

    // Claim guest profile created from previous phone order if it had no passwordHash yet
    let customer = cleanPhone
      ? await prisma.customer.findUnique({ where: { phone: cleanPhone } })
      : null;

    if (!customer && cleanEmail) {
      customer = await prisma.customer.findUnique({ where: { email: cleanEmail } });
    }

    if (customer) {
      if (customer.segment === 'BLACKLIST') {
        return apiError('Tài khoản/SĐT này hiện bị hạn chế đăng ký.', 403);
      }
      customer = await prisma.customer.update({
        where: { id: customer.id },
        data: {
          fullName: cleanName,
          email: cleanEmail || customer.email,
          phone: cleanPhone || customer.phone,
          passwordHash,
          isActive: true,
        },
      });
    } else {
      customer = await prisma.customer.create({
        data: {
          fullName: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          passwordHash,
          segment: 'NEW',
          isActive: true,
        },
      });
    }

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

    const res = NextResponse.json({ success: true, data: safeCustomer }, { status: 201 });
    res.cookies.set(cookieOpts.name, token, {
      httpOnly: cookieOpts.httpOnly,
      sameSite: cookieOpts.sameSite,
      path: cookieOpts.path,
      maxAge: cookieOpts.maxAge,
      secure: cookieOpts.secure,
    });
    return res;
  } catch (error) {
    console.error('Customer register error:', error);
    return apiError('Không thể đăng ký tài khoản lúc này. Vui lòng thử lại.', 500);
  }
}
