import { NextRequest } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from './prisma';
import { AdminUserSafe } from '@/types';

const SENSITIVE_KEY_PATTERN =
  /password|apppassword|webhooksecret|totpsecret|totprecoverycodes|token|secret|private_?key|api_?key|credentials|gaCredentialsEnc|gscCredentialsEnc|placesApiKeyEnc/i;
const PHONE_KEY_PATTERN = /^(?:phone|customerPhone|recipientPhone|sdt|hotline\d*)$/i;
const EMAIL_KEY_PATTERN = /^(?:email|customerEmail|senderEmail|notificationRecipient)$/i;

function maskPhoneValue(val: string): string {
  const clean = val.trim();
  if (clean.length <= 6) return '***';
  return `${clean.slice(0, 3)}****${clean.slice(-3)}`;
}

function maskEmailValue(val: string): string {
  const clean = val.trim();
  const atIdx = clean.indexOf('@');
  if (atIdx <= 1) return '***';
  const local = clean.slice(0, atIdx);
  const domain = clean.slice(atIdx);
  return `${local.slice(0, 2)}***${domain}`;
}

export function sanitizeAuditData(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return null;
  if (depth > 6) return '[TRUNCATED]';

  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === 'bigint') {
    return value.toString();
  }
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeAuditData(item, depth + 1));
  }

  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = v ? '[REDACTED]' : null;
        continue;
      }
      if (PHONE_KEY_PATTERN.test(k) && typeof v === 'string' && v.trim()) {
        out[k] = maskPhoneValue(v);
        continue;
      }
      if (EMAIL_KEY_PATTERN.test(k) && typeof v === 'string' && v.trim()) {
        out[k] = maskEmailValue(v);
        continue;
      }
      out[k] = sanitizeAuditData(v, depth + 1);
    }
    return out;
  }

  return String(value);
}

function toPrismaJson(value: unknown): Prisma.InputJsonValue | undefined {
  if (value === undefined || value === null) return undefined;
  try {
    const sanitized = sanitizeAuditData(value);
    if (sanitized === null || sanitized === undefined) return undefined;
    return JSON.parse(JSON.stringify(sanitized)) as Prisma.InputJsonValue;
  } catch {
    return undefined;
  }
}

export async function recordAuditLog({
  action,
  module,
  recordId,
  details,
  beforeData,
  afterData,
  user,
  req,
}: {
  action: string;
  module: string;
  recordId?: string | null;
  details?: string | null;
  beforeData?: unknown;
  afterData?: unknown;
  user?: AdminUserSafe | { id?: string; username?: string } | null;
  req?: NextRequest;
}) {
  const ipAddress =
    req?.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req?.headers.get('x-real-ip') ||
    null;

  const safeBefore = toPrismaJson(beforeData);
  const safeAfter = toPrismaJson(afterData);

  try {
    await prisma.auditLog.create({
      data: {
        action,
        module,
        recordId: recordId || null,
        details: details || null,
        beforeData: safeBefore,
        afterData: safeAfter,
        userId: user?.id || null,
        username: user?.username || 'system',
        ipAddress,
      },
    });
  } catch (err: any) {
    if (err?.code === 'P2022') {
      // Fallback if DB has not migrated beforeData/afterData columns yet
      try {
        await prisma.auditLog.create({
          data: {
            action,
            module,
            recordId: recordId || null,
            details: details || null,
            userId: user?.id || null,
            username: user?.username || 'system',
            ipAddress,
          },
        });
        return;
      } catch (retryErr) {
        console.warn('AuditLog fallback write warning:', retryErr);
        return;
      }
    }
    console.warn('AuditLog write warning:', err);
  }
}
