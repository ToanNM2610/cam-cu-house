import net from 'net';
import { isPostgresUrl, resolveDatabaseUrl } from './db-env.mjs';

const DB_TCP_TIMEOUT_MS = 2500;

const globalForDbHealth = globalThis as unknown as {
  dbReachabilityCache: { reachable: boolean; checkedAt: number } | undefined;
};

/**
 * Non-blocking TCP pre-check with a short cache so offline local environments
 * fall back cleanly without paying multiple Prisma TCP connection timeouts per SSR page.
 * Server-only: do not import from Client Components.
 */
export async function isDatabaseReachable(cacheTtlMs = 5000): Promise<boolean> {
  if (typeof window !== 'undefined') return true;

  const now = Date.now();
  const cached = globalForDbHealth.dbReachabilityCache;
  if (cached && now - cached.checkedAt < cacheTtlMs) {
    return cached.reachable;
  }

  const rawUrl = resolveDatabaseUrl();
  if (!rawUrl) {
    globalForDbHealth.dbReachabilityCache = { reachable: false, checkedAt: now };
    return false;
  }

  if (!isPostgresUrl(rawUrl)) {
    console.warn('[db-health] Configured database URL is not a PostgreSQL connection string.');
    globalForDbHealth.dbReachabilityCache = { reachable: false, checkedAt: now };
    return false;
  }

  let host: string;
  let port: number;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'postgres:' && parsed.protocol !== 'postgresql:') {
      console.warn('[db-health] Configured database URL has an unsupported protocol.');
      globalForDbHealth.dbReachabilityCache = { reachable: false, checkedAt: now };
      return false;
    }
    host = parsed.hostname === 'localhost' ? '127.0.0.1' : parsed.hostname;
    port = parsed.port ? Number(parsed.port) : 5432;
    if (!host || !Number.isInteger(port) || port <= 0 || port > 65535) {
      console.warn('[db-health] Configured database URL is missing a valid host or port.');
      globalForDbHealth.dbReachabilityCache = { reachable: false, checkedAt: now };
      return false;
    }
  } catch {
    console.warn('[db-health] Failed to parse configured database URL.');
    globalForDbHealth.dbReachabilityCache = { reachable: false, checkedAt: now };
    return false;
  }

  let failureReason: string | null = null;
  const reachable = await new Promise<boolean>((resolve) => {
    const socket = net.createConnection({ host, port });
    let settled = false;
    const done = (ok: boolean, reason?: string) => {
      if (settled) return;
      settled = true;
      if (!ok && reason) {
        failureReason = reason;
      }
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(DB_TCP_TIMEOUT_MS);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false, `TCP timeout after ${DB_TCP_TIMEOUT_MS}ms`));
    socket.once('error', (err: NodeJS.ErrnoException) => {
      done(false, err?.code || err?.message || 'TCP connection error');
    });
  });

  if (!reachable && failureReason && !rawUrl.includes('dummy:dummy@localhost')) {
    console.warn(`[db-health] Database unreachable at ${host}:${port} (${failureReason}).`);
  }

  globalForDbHealth.dbReachabilityCache = { reachable, checkedAt: Date.now() };
  return reachable;
}
