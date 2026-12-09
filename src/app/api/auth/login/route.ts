import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';
import {
  verifyPassword,
  createPersistedAdminSession,
  getSessionCookieOptions,
  hashPassword,
} from '@/lib/auth';
import { ensureDatabaseSeeded } from '@/lib/ensure-seed';
import { recordAuditLog } from '@/lib/audit';
import { isPostgresUrl, resolveDatabaseUrl } from '@/lib/db-env.mjs';

export const dynamic = 'force-dynamic';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;
const loginAttemptsMap = new Map<string, { count: number; lockedUntil: number }>();

function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers.get('x-real-ip') || 'unknown';
}

async function ensureAuthTablesAdditive() {
  const ddl = [
    `CREATE TABLE IF NOT EXISTS "AdminUser" ("id" TEXT NOT NULL, "username" TEXT NOT NULL, "passwordHash" TEXT NOT NULL, "fullName" TEXT NOT NULL, "role" TEXT NOT NULL DEFAULT 'EDITOR', "isActive" BOOLEAN NOT NULL DEFAULT true, "totpSecret" TEXT, "totpEnabled" BOOLEAN NOT NULL DEFAULT false, "totpRecoveryCodes" TEXT, "lastLoginAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "AdminUser_pkey" PRIMARY KEY ("id"))`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "AdminUser_username_key" ON "AdminUser"("username")`,
    `ALTER TABLE "AdminUser" ADD COLUMN IF NOT EXISTS "totpSecret" TEXT`,
    `ALTER TABLE "AdminUser" ADD COLUMN IF NOT EXISTS "totpEnabled" BOOLEAN NOT NULL DEFAULT false`,
    `ALTER TABLE "AdminUser" ADD COLUMN IF NOT EXISTS "totpRecoveryCodes" TEXT`,
    `ALTER TABLE "AdminUser" ADD COLUMN IF NOT EXISTS "lastLoginAt" TIMESTAMP(3)`,
    `CREATE TABLE IF NOT EXISTS "AdminSession" ("id" TEXT NOT NULL, "sessionToken" TEXT NOT NULL, "userId" TEXT NOT NULL, "expiresAt" TIMESTAMP(3) NOT NULL, "ipAddress" TEXT, "userAgent" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "AdminSession_pkey" PRIMARY KEY ("id"))`,
    `CREATE UNIQUE INDEX IF NOT EXISTS "AdminSession_sessionToken_key" ON "AdminSession"("sessionToken")`,
    `CREATE TABLE IF NOT EXISTS "AuditLog" ("id" TEXT NOT NULL, "action" TEXT NOT NULL, "module" TEXT NOT NULL, "recordId" TEXT, "details" TEXT, "userId" TEXT, "username" TEXT, "ipAddress" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id"))`,
  ];
  for (const sql of ddl) {
    await prisma.$executeRawUnsafe(sql).catch((err) => {
      console.warn('Additive auth DDL notice:', err?.message || err);
    });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { username, password } = body;

    if (!username || !password) {
      return apiError('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu', 400);
    }

    const cleanUsername = String(username).trim();
    const attemptKey = `${getClientIp(req)}::${cleanUsername.toLowerCase()}`;
    const existingAttempt = loginAttemptsMap.get(attemptKey);
    if (existingAttempt && existingAttempt.lockedUntil > Date.now()) {
      const remainingMin = Math.max(1, Math.ceil((existingAttempt.lockedUntil - Date.now()) / 60000));
      return apiError(
        `Đăng nhập sai quá 5 lần. Tài khoản tạm khóa ${remainingMin} phút.`,
        429
      );
    }
    if (existingAttempt && existingAttempt.lockedUntil > 0 && existingAttempt.lockedUntil <= Date.now()) {
      loginAttemptsMap.delete(attemptKey);
    }

    try {
      await ensureDatabaseSeeded();
    } catch (seedErr) {
      console.warn('ensureDatabaseSeeded warning in login:', seedErr);
    }

    const adminUserSelect = {
      id: true,
      username: true,
      passwordHash: true,
      fullName: true,
      role: true,
      isActive: true,
      totpSecret: true,
      totpEnabled: true,
    } as const;

    let user = await prisma.adminUser
      .findUnique({
        where: { username: cleanUsername },
        select: adminUserSelect,
      })
      .catch(async (findErr: any) => {
        if (findErr?.code === 'P2021' || findErr?.code === 'P2022') {
          console.warn('AdminUser schema mismatch on login, applying additive DDL:', findErr.code);
          await ensureAuthTablesAdditive();
          return prisma.adminUser.findUnique({
            where: { username: cleanUsername },
            select: adminUserSelect,
          });
        }
        throw findErr;
      });

    const configuredAdminUsername = (process.env.ADMIN_USERNAME || 'CamCuHouse').trim() || 'CamCuHouse';
    const isProvisionCandidate =
      cleanUsername === configuredAdminUsername || cleanUsername === 'admin';

    if (!user && isProvisionCandidate) {
      const envInitialPass = (process.env.ADMIN_INITIAL_PASSWORD || process.env.INITIAL_ADMIN_PASSWORD || '').trim();
      if (envInitialPass && String(password) === envInitialPass) {
        try {
          const existingAdminCount = await prisma.adminUser.count();
          if (existingAdminCount === 0) {
            const passwordHash = hashPassword(envInitialPass);
            user = await prisma.adminUser.create({
              data: {
                username: cleanUsername,
                passwordHash,
                fullName: 'Chủ quán Cẩm Cù House',
                role: 'SUPER_ADMIN',
                isActive: true,
              },
              select: adminUserSelect,
            });
          }
        } catch (createErr) {
          console.warn('Auto-create initial admin failed:', createErr);
        }
      }
    }

    if (!user) {
      const prev = loginAttemptsMap.get(attemptKey) || { count: 0, lockedUntil: 0 };
      const nextCount = prev.count + 1;
      const lockedUntil = nextCount >= MAX_FAILED_ATTEMPTS ? Date.now() + LOCKOUT_DURATION_MS : 0;
      loginAttemptsMap.set(attemptKey, { count: nextCount, lockedUntil });
      if (lockedUntil > 0) {
        await recordAuditLog({
          action: 'LOGIN_LOCKED',
          module: 'AUTH',
          details: `Locked out 15m after 5 failures for unknown username: ${cleanUsername}`,
          req,
        });
        return apiError('Đăng nhập sai quá 5 lần. Tài khoản tạm khóa 15 phút.', 429);
      }
      await recordAuditLog({
        action: 'LOGIN_FAILED',
        module: 'AUTH',
        details: `Unknown username: ${cleanUsername}`,
        req,
      });
      return apiError('Sai tên đăng nhập hoặc mật khẩu', 401);
    }

    const isMatch = verifyPassword(String(password), user.passwordHash);
    if (!isMatch) {
      const prev = loginAttemptsMap.get(attemptKey) || { count: 0, lockedUntil: 0 };
      const nextCount = prev.count + 1;
      const lockedUntil = nextCount >= MAX_FAILED_ATTEMPTS ? Date.now() + LOCKOUT_DURATION_MS : 0;
      loginAttemptsMap.set(attemptKey, { count: nextCount, lockedUntil });
      if (lockedUntil > 0) {
        await recordAuditLog({
          action: 'LOGIN_LOCKED',
          module: 'AUTH',
          recordId: user.id,
          details: `Locked out 15m after 5 failed password attempts for ${user.username}`,
          user,
          req,
        });
        return apiError('Đăng nhập sai quá 5 lần. Tài khoản tạm khóa 15 phút.', 429);
      }
      await recordAuditLog({
        action: 'LOGIN_FAILED',
        module: 'AUTH',
        recordId: user.id,
        details: `Invalid password attempt for ${user.username}`,
        user,
        req,
      });
      return apiError('Sai tên đăng nhập hoặc mật khẩu', 401);
    }

    if (!user.isActive) {
      return apiError('Tài khoản này đã bị khóa', 403);
    }

    loginAttemptsMap.delete(attemptKey);

    const { token } = await createPersistedAdminSession(user, req);
    const cookieOptions = getSessionCookieOptions();

    await recordAuditLog({
      action: 'LOGIN_SUCCESS',
      module: 'AUTH',
      recordId: user.id,
      details: `Signed in role=${user.role}`,
      user,
      req,
    });

    const response = apiSuccess({
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
      isActive: user.isActive,
      totpEnabled: user.totpEnabled ?? false,
    });

    response.cookies.set({
      name: cookieOptions.name,
      value: token,
      httpOnly: cookieOptions.httpOnly,
      sameSite: cookieOptions.sameSite,
      path: cookieOptions.path,
      maxAge: cookieOptions.maxAge,
      secure: cookieOptions.secure,
    });

    return response;
  } catch (error: any) {
    const code = error?.code || error?.name || 'UNKNOWN';
    console.error(`Error in login handler [${code}]:`, error?.message || error);
    const dbUrl = resolveDatabaseUrl();
    if (!dbUrl || !isPostgresUrl(dbUrl) || dbUrl.includes('dummy:dummy@localhost') || error?.code === 'P1001' || error?.code === 'P1000') {
      return apiError(
        'Hệ thống chưa kết nối CSDL PostgreSQL (thiếu hoặc sai biến môi trường DATABASE_URL trên Vercel). Vui lòng thêm DATABASE_URL trong Vercel Project Settings.',
        500
      );
    }
    return apiError(`Lỗi xác thực hệ thống (${code}). Vui lòng kiểm tra kết nối CSDL và thử lại sau.`, 500);
  }
}
