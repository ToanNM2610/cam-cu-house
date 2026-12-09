export const DB_URL_ENV_KEYS = [
  'DATABASE_URL',
  'POSTGRES_PRISMA_URL',
  'POSTGRES_URL',
  'STORAGE_DATABASE_URL',
  'STORAGE_POSTGRES_URL',
];

/**
 * Resolve PostgreSQL connection string from standard or Vercel Postgres/Neon Marketplace env vars.
 * Assigns `process.env.DATABASE_URL` at runtime when resolved so Prisma (`env("DATABASE_URL")`)
 * and child processes work seamlessly.
 * @returns {string}
 */
export function resolveDatabaseUrl() {
  for (const key of DB_URL_ENV_KEYS) {
    const raw = process.env[key];
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (trimmed) {
        if (process.env.DATABASE_URL !== trimmed) {
          process.env.DATABASE_URL = trimmed;
        }
        return trimmed;
      }
    }
  }
  return '';
}

/**
 * @param {string | undefined | null} url
 * @returns {boolean}
 */
export function isPostgresUrl(url) {
  return typeof url === 'string' && (url.startsWith('postgres://') || url.startsWith('postgresql://'));
}
