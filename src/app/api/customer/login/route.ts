import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiError } from '@/lib/api-response';
import { getCommerceModeFlags } from '@/lib/commerce-guard';
import {
  verifyCustomerPassword,
  createCustomerSessionToken,
  getCustomerSessionCookieOptions,
} from '@/lib/customerAuth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const { enableCustomerPortal } = await getCommerceModeFlags();
  if (!enableCustomerPortal) {
    return apiError('Cổng tài khoản khách hàng hiện đang TẮT.', 403);
  }

  try {
    const body = await req.json();
    const { identifier, password, honeypot } = body || {};

    if (honeypot) {
      return apiError('Yêu cầu không hợp lệ', 400);
    }

    const cleanId = String(identifier || '').trim();
    const rawPassword = String(password || '');

    if (!cleanId || !rawPassword) {
      return apiError('Vui lòng nhập Email/SĐT và mật khẩu.', 400);
    }

    const isEmail = cleanId.includes('@');
    const customer = isEmail
      ? await prisma.customer.findUnique({ where: { email: cleanId.toLowerCase() } })
      : await prisma.customer.findUnique({ where: { phone: cleanId.replace(/\s+/g, '') } });

    if (!customer || !customer.passwordHash) {
      return apiError('Sai Email/SĐT hoặc mật khẩu.', 401);
    }

    const valid = verifyCustomerPassword(rawPassword, customer.passwordHash);
    if (!valid) {
      return apiError('Sai Email/SĐT hoặc mật khẩu.', 401);
    }

    if (!customer.isActive) {
      return apiError('Tài khoản của bạn đang bị tạm khóa.', 403);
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
