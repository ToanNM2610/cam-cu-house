import { prisma } from './prisma';

interface FallbackAttemptEntry {
  count: number;
  lockedUntil: number;
  updatedAt: number;
}

const MAX_FALLBACK_ENTRIES = 2000;
const fallbackAttemptsMap = new Map<string, FallbackAttemptEntry>();

function setFallbackEntry(key: string, entry: FallbackAttemptEntry) {
  if (fallbackAttemptsMap.size >= MAX_FALLBACK_ENTRIES && !fallbackAttemptsMap.has(key)) {
    const oldestKey = fallbackAttemptsMap.keys().next().value;
    if (oldestKey !== undefined) {
      fallbackAttemptsMap.delete(oldestKey);
    }
  }
  fallbackAttemptsMap.set(key, entry);
}

async function ensureLoginAttemptTable() {
  await prisma
    .$executeRawUnsafe(
      `CREATE TABLE IF NOT EXISTS "LoginAttempt" ("id" TEXT NOT NULL, "attemptKey" TEXT NOT NULL, "count" INTEGER NOT NULL DEFAULT 0, "lockedUntil" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "LoginAttempt_pkey" PRIMARY KEY ("id"))`
    )
    .catch(() => {});
  await prisma
    .$executeRawUnsafe(
      `CREATE UNIQUE INDEX IF NOT EXISTS "LoginAttempt_attemptKey_key" ON "LoginAttempt"("attemptKey")`
    )
    .catch(() => {});
}

export async function checkLoginLockout(
  attemptKey: string
): Promise<{ locked: boolean; remainingMinutes: number; count: number }> {
  const now = Date.now();

  try {
    const record = await prisma.loginAttempt
      .findUnique({ where: { attemptKey } })
      .catch(async (err: any) => {
        if (err?.code === 'P2021') {
          await ensureLoginAttemptTable();
          return prisma.loginAttempt.findUnique({ where: { attemptKey } });
        }
        throw err;
      });

    if (!record) {
      return { locked: false, remainingMinutes: 0, count: 0 };
    }

    if (record.lockedUntil && record.lockedUntil.getTime() > now) {
      const remainingMinutes = Math.max(
        1,
        Math.ceil((record.lockedUntil.getTime() - now) / 60000)
      );
      return { locked: true, remainingMinutes, count: record.count };
    }

    if (record.lockedUntil && record.lockedUntil.getTime() <= now) {
      await prisma.loginAttempt.deleteMany({ where: { attemptKey } }).catch(() => {});
      fallbackAttemptsMap.delete(attemptKey);
      return { locked: false, remainingMinutes: 0, count: 0 };
    }

    return { locked: false, remainingMinutes: 0, count: record.count };
  } catch {
    // Safe fallback if DB is offline
    const entry = fallbackAttemptsMap.get(attemptKey);
    if (!entry) return { locked: false, remainingMinutes: 0, count: 0 };
    if (entry.lockedUntil > now) {
      return {
        locked: true,
        remainingMinutes: Math.max(1, Math.ceil((entry.lockedUntil - now) / 60000)),
        count: entry.count,
      };
    }
    if (entry.lockedUntil > 0 && entry.lockedUntil <= now) {
      fallbackAttemptsMap.delete(attemptKey);
      return { locked: false, remainingMinutes: 0, count: 0 };
    }
    return { locked: false, remainingMinutes: 0, count: entry.count };
  }
}

export async function recordFailedAttempt(
  attemptKey: string,
  maxAttempts = 5,
  lockoutMs = 15 * 60 * 1000,
  windowMs?: number
): Promise<{ locked: boolean; count: number; remainingMinutes: number }> {
  const now = Date.now();

  try {
    const existing = await prisma.loginAttempt
      .findUnique({ where: { attemptKey } })
      .catch(async (err: any) => {
        if (err?.code === 'P2021') {
          await ensureLoginAttemptTable();
          return prisma.loginAttempt.findUnique({ where: { attemptKey } });
        }
        throw err;
      });

    const lockExpired =
      existing?.lockedUntil && existing.lockedUntil.getTime() <= now;
    const windowExpired =
      windowMs &&
      existing?.updatedAt &&
      now - existing.updatedAt.getTime() > windowMs;

    const baseCount = !existing || lockExpired || windowExpired ? 0 : existing.count;
    const nextCount = baseCount + 1;
    const shouldLock = nextCount >= maxAttempts;
    const lockedUntil = shouldLock ? new Date(now + lockoutMs) : null;

    await prisma.loginAttempt.upsert({
      where: { attemptKey },
      update: {
        count: nextCount,
        lockedUntil,
      },
      create: {
        attemptKey,
        count: nextCount,
        lockedUntil,
      },
    });

    setFallbackEntry(attemptKey, {
      count: nextCount,
      lockedUntil: lockedUntil ? lockedUntil.getTime() : 0,
      updatedAt: now,
    });

    return {
      locked: shouldLock,
      count: nextCount,
      remainingMinutes: shouldLock ? Math.max(1, Math.ceil(lockoutMs / 60000)) : 0,
    };
  } catch {
    // Safe fallback if DB is offline
    const prev = fallbackAttemptsMap.get(attemptKey);
    const lockExpired = prev && prev.lockedUntil > 0 && prev.lockedUntil <= now;
    const windowExpired = windowMs && prev && now - prev.updatedAt > windowMs;
    const baseCount = !prev || lockExpired || windowExpired ? 0 : prev.count;
    const nextCount = baseCount + 1;
    const shouldLock = nextCount >= maxAttempts;
    const lockedUntil = shouldLock ? now + lockoutMs : 0;

    setFallbackEntry(attemptKey, {
      count: nextCount,
      lockedUntil,
      updatedAt: now,
    });

    return {
      locked: shouldLock,
      count: nextCount,
      remainingMinutes: shouldLock ? Math.max(1, Math.ceil(lockoutMs / 60000)) : 0,
    };
  }
}

export async function clearLoginAttempts(attemptKey: string): Promise<void> {
  fallbackAttemptsMap.delete(attemptKey);
  try {
    await prisma.loginAttempt.deleteMany({ where: { attemptKey } });
  } catch {
    // Safe ignore if DB offline
  }
}
