import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from './prisma';
import { apiError } from './api-response';
import { AdminRole, AdminUserSafe } from '@/types';
import { AdminModuleKey, hasModuleAccess } from './rbac';

export interface SessionPayload {
  userId: string;
  username: string;
  fullName: string;
  role: AdminRole;
  sessionId?: string;
  exp: number;
}

const SESSION_COOKIE_NAME = 'camcu_admin_session';
const DEV_ONLY_ADMIN_SESSION_SECRET = 'camcu_dev_admin_session_secret_only';
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getAdminSessionSecret(): string {
  const envSecret = (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.APP_ENCRYPTION_KEY ||
    ''
  ).trim();
  if (envSecret) return envSecret;
  const dbSeed = (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.ADMIN_INITIAL_PASSWORD ||
    ''
  ).trim();
  if (dbSeed) {
    return crypto.createHash('sha256').update(`camcu-admin:${dbSeed}`).digest('hex');
  }
  if (process.env.NODE_ENV === 'production') return '';
  return DEV_ONLY_ADMIN_SESSION_SECRET;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64);
  return `${salt}:${derivedKey.toString('hex')}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  try {
    const [salt, keyHex] = storedHash.split(':');
    if (!salt || !keyHex) return false;

    const keyBuffer = Buffer.from(keyHex, 'hex');
    const derivedKey = crypto.scryptSync(password, salt, 64);

    if (keyBuffer.length !== derivedKey.length) return false;
    return crypto.timingSafeEqual(keyBuffer, derivedKey);
  } catch {
    return false;
  }
}

function base64UrlEncode(str: string): string {
  return Buffer.from(str, 'utf8')
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(str: string): string {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) {
    base64 += '=';
  }
  return Buffer.from(base64, 'base64').toString('utf8');
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function createSessionToken(
  user: { id: string; username: string; fullName: string; role: string },
  sessionId?: string
): string {
  const secret = getAdminSessionSecret();
  if (!secret) {
    throw new Error('[Auth] Missing ADMIN_SESSION_SECRET or AUTH_SECRET in production environment');
  }

  const payload: SessionPayload = {
    userId: user.id,
    username: user.username,
    fullName: user.fullName,
    role: (user.role as AdminRole) || 'EDITOR',
    sessionId,
    exp: Date.now() + SESSION_DURATION_MS,
  };

  const payloadString = JSON.stringify(payload);
  const encodedPayload = base64UrlEncode(payloadString);

  const signature = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('hex');

  return `${encodedPayload}.${signature}`;
}

export async function createPersistedAdminSession(
  user: { id: string; username: string; fullName: string; role: string },
  req?: NextRequest
): Promise<{ token: string; sessionId: string }> {
  const sessionId = crypto.randomBytes(16).toString('hex');
  const token = createSessionToken(user, sessionId);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  const ipAddress =
    req?.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req?.headers.get('x-real-ip') ||
    null;
  const userAgent = req?.headers.get('user-agent')?.slice(0, 240) || null;

  let persisted = false;
  try {
    await prisma.adminSession.create({
      data: {
        id: sessionId,
        sessionToken: hashSessionToken(token),
        userId: user.id,
        expiresAt,
        ipAddress,
        userAgent,
      },
    });
    persisted = true;
    await prisma.adminUser.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    }).catch(() => {});
  } catch (err: any) {
    if (err?.code === 'P2021') {
      try {
        await prisma.$executeRawUnsafe(
          `CREATE TABLE IF NOT EXISTS "AdminSession" ("id" TEXT NOT NULL, "sessionToken" TEXT NOT NULL, "userId" TEXT NOT NULL, "expiresAt" TIMESTAMP(3) NOT NULL, "ipAddress" TEXT, "userAgent" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "AdminSession_pkey" PRIMARY KEY ("id"))`
        );
        await prisma.$executeRawUnsafe(
          `CREATE UNIQUE INDEX IF NOT EXISTS "AdminSession_sessionToken_key" ON "AdminSession"("sessionToken")`
        );
        await prisma.adminSession.create({
          data: {
            id: sessionId,
            sessionToken: hashSessionToken(token),
            userId: user.id,
            expiresAt,
            ipAddress,
            userAgent,
          },
        });
        persisted = true;
      } catch (retryErr) {
        console.warn('Could not persist AdminSession row after DDL:', retryErr);
      }
    } else {
      console.warn('Could not persist AdminSession row:', err);
    }
  }

  if (!persisted) {
    throw new Error('Không thể lưu phiên đăng nhập quản trị vào cơ sở dữ liệu');
  }

  return { token, sessionId };
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    const secret = getAdminSessionSecret();
    if (!secret) return null;

    const [encodedPayload, signature] = token.split('.');
    if (!encodedPayload || !signature) return null;

    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(encodedPayload)
      .digest('hex');

    const sigBuffer = Buffer.from(signature, 'hex');
    const expectedBuffer = Buffer.from(expectedSignature, 'hex');

    if (sigBuffer.length !== expectedBuffer.length) return null;
    if (!crypto.timingSafeEqual(sigBuffer, expectedBuffer)) return null;

    const payload: SessionPayload = JSON.parse(base64UrlDecode(encodedPayload));
    if (payload.exp < Date.now()) return null;

    return payload;
  } catch {
    return null;
  }
}

export function getSessionCookieOptions(isProduction = process.env.NODE_ENV === 'production') {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
    secure: Boolean(isProduction),
  };
}

export async function getSessionUser(req?: NextRequest): Promise<AdminUserSafe | null> {
  try {
    let token: string | undefined;

    if (req) {
      token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    } else {
      const cookieStore = cookies();
      token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    }

    if (!token) return null;

    const payload = verifySessionToken(token);
    if (!payload || !payload.userId || !payload.sessionId) return null;

    // Verify persistent AdminSession exists and was not revoked (fail CLOSED on DB error)
    try {
      const dbSession = await prisma.adminSession.findUnique({
        where: { id: payload.sessionId },
        select: { id: true, userId: true, expiresAt: true },
      });
      if (
        !dbSession ||
        dbSession.userId !== payload.userId ||
        dbSession.expiresAt.getTime() < Date.now()
      ) {
        return null;
      }
    } catch (sessionErr) {
      console.error('AdminSession revocation check failed (fail-closed):', sessionErr);
      return null;
    }

    const user = await prisma.adminUser.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        username: true,
        fullName: true,
        role: true,
        isActive: true,
        totpEnabled: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user || !user.isActive) return null;

    return {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      role: (user.role as AdminRole) || 'EDITOR',
      isActive: user.isActive,
      totpEnabled: user.totpEnabled ?? false,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  } catch (error) {
    console.error('Error getting session user:', error);
    return null;
  }
}

export async function requireAuth(
  req?: NextRequest,
  allowedRoles?: AdminRole | AdminRole[]
): Promise<{ user: AdminUserSafe } | { errorResponse: NextResponse }> {
  const user = await getSessionUser(req);
  if (!user) {
    return {
      errorResponse: apiError('Yêu cầu đăng nhập tài khoản quản trị', 401),
    };
  }

  if (allowedRoles) {
    const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
    if (user.role !== 'SUPER_ADMIN' && !roles.includes(user.role)) {
      return {
        errorResponse: apiError('Bạn không có quyền thực hiện thao tác này', 403),
      };
    }
  }

  return { user };
}

export async function requireModuleAuth(
  req: NextRequest | undefined,
  moduleKey: AdminModuleKey
): Promise<{ user: AdminUserSafe } | { errorResponse: NextResponse }> {
  const user = await getSessionUser(req);
  if (!user) {
    return {
      errorResponse: apiError('Yêu cầu đăng nhập tài khoản quản trị', 401),
    };
  }

  if (!hasModuleAccess(user.role, moduleKey)) {
    return {
      errorResponse: apiError(`Vai trò "${user.role}" không được cấp quyền truy cập phân hệ ${moduleKey}`, 403),
    };
  }

  return { user };
}
