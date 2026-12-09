import { NextResponse } from 'next/server';
import { getCustomerSessionCookieOptions } from '@/lib/customerAuth';

export const dynamic = 'force-dynamic';

export async function POST() {
  const opts = getCustomerSessionCookieOptions();
  const res = NextResponse.json({ success: true });
  res.cookies.set(opts.name, '', {
    httpOnly: opts.httpOnly,
    sameSite: opts.sameSite,
    path: opts.path,
    secure: opts.secure,
    maxAge: 0,
  });
  return res;
}
