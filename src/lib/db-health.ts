import net from 'net';

const globalForDbHealth = globalThis as unknown as {
  dbReachabilityCache: { reachable: boolean; checkedAt: number } | undefined;
};

/**
 * Fast non-blocking TCP pre-check with a short cache so offline local environments
 * fall back cleanly without paying multiple 2s+ Prisma TCP connection timeouts per SSR page.
 * Server-only: do not import from Client Components.
 */
export async function isDatabaseReachable(cacheTtlMs = 5000): Promise<boolean> {
  if (typeof window !== 'undefined') return true;

  const now = Date.now();
  const cached = globalForDbHealth.dbReachabilityCache;
  if (cached && now - cached.checkedAt < cacheTtlMs) {
    return cached.reachable;
  }

  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) {
    globalForDbHealth.dbReachabilityCache = { reachable: false, checkedAt: now };
    return false;
  }

  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname === 'localhost' ? '127.0.0.1' : parsed.hostname;
    const port = Number(parsed.port || '5432');
    if (!host || !Number.isFinite(port)) {
      return true;
    }

    const reachable = await new Promise<boolean>((resolve) => {
      const socket = net.createConnection({ host, port });
      let settled = false;
      const done = (ok: boolean) => {
        if (settled) return;
        settled = true;
        socket.destroy();
        resolve(ok);
      };
      socket.setTimeout(150);
      socket.once('connect', () => done(true));
      socket.once('timeout', () => done(false));
      socket.once('error', () => done(false));
    });

    globalForDbHealth.dbReachabilityCache = { reachable, checkedAt: Date.now() };
    return reachable;
  } catch {
    return true;
  }
}
