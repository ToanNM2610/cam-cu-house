import { execSync } from 'child_process';
import { PrismaClient } from '@prisma/client';

async function main() {
  const dbUrl = process.env.DATABASE_URL || '';
  const isPostgres = dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://');

  if (!isPostgres) {
    console.log('ℹ️ [db-prepare] DATABASE_URL is not set to PostgreSQL. Skipping remote schema push.');
    return;
  }

  if (dbUrl.includes('dummy:dummy@localhost')) {
    console.log('ℹ️ [db-prepare] Detected dummy local DATABASE_URL. Skipping remote schema push.');
    return;
  }

  console.log('🚀 [db-prepare] Syncing additive Prisma schema safely (zero data loss)...');
  let pushOk = false;
  try {
    execSync('npx prisma db push --skip-generate', { stdio: 'inherit' });
    console.log('✓ [db-prepare] Prisma db push completed cleanly.');
    pushOk = true;
  } catch (pushErr) {
    console.error('⚠️ [db-prepare] Non-destructive db push failed; applying additive auth/analytics DDL fallback...', pushErr?.message || pushErr);
  }

  const prisma = new PrismaClient();
  try {
    if (!pushOk) {
      const ddlStatements = [
        `ALTER TABLE "AdminUser" ADD COLUMN IF NOT EXISTS "totpSecret" TEXT`,
        `ALTER TABLE "AdminUser" ADD COLUMN IF NOT EXISTS "totpEnabled" BOOLEAN NOT NULL DEFAULT false`,
        `ALTER TABLE "AdminUser" ADD COLUMN IF NOT EXISTS "totpRecoveryCodes" TEXT`,
        `ALTER TABLE "AdminUser" ADD COLUMN IF NOT EXISTS "lastLoginAt" TIMESTAMP(3)`,
        `CREATE TABLE IF NOT EXISTS "AdminSession" ("id" TEXT NOT NULL, "sessionToken" TEXT NOT NULL, "userId" TEXT NOT NULL, "expiresAt" TIMESTAMP(3) NOT NULL, "ipAddress" TEXT, "userAgent" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "AdminSession_pkey" PRIMARY KEY ("id"))`,
        `CREATE UNIQUE INDEX IF NOT EXISTS "AdminSession_sessionToken_key" ON "AdminSession"("sessionToken")`,
        `CREATE TABLE IF NOT EXISTS "AnalyticsEvent" ("id" TEXT NOT NULL, "eventName" TEXT NOT NULL, "path" TEXT, "label" TEXT, "metadata" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "AnalyticsEvent_pkey" PRIMARY KEY ("id"))`,
      ];
      for (const sql of ddlStatements) {
        await prisma.$executeRawUnsafe(sql).catch((e) => {
          console.warn('⚠️ [db-prepare] Additive DDL notice:', e?.message || e);
        });
      }
      console.log('✓ [db-prepare] Additive auth/analytics DDL fallback finished.');
    }

    const [adminCount, storeSettings, menuCount] = await Promise.all([
      prisma.adminUser.count().catch(() => 0),
      prisma.storeSettings.findUnique({ where: { id: 'default' } }).catch(() => null),
      prisma.menuItem.count().catch(() => 0),
    ]);

    if (adminCount === 0 || !storeSettings || menuCount < 60) {
      console.log('🌱 [db-prepare] Initializing missing settings/seed records idempotently...');
      execSync('npx tsx prisma/seed.ts', { stdio: 'inherit' });
      console.log('✓ [db-prepare] Database seed completed successfully.');
    } else {
      console.log(`✅ [db-prepare] Database ready (${adminCount} admins, ${menuCount} menu items).`);
    }
  } catch (seedErr) {
    console.warn('⚠️ [db-prepare] Seed check notice:', seedErr);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Fatal error in db-prepare:', err);
  process.exit(1);
});
