import { execSync } from 'child_process';
import { PrismaClient } from '@prisma/client';
import { resolveDatabaseUrl, isPostgresUrl } from '../src/lib/db-env.mjs';

async function main() {
  const dbUrl = resolveDatabaseUrl();
  const isPostgres = isPostgresUrl(dbUrl);

  if (!isPostgres) {
    console.log('ℹ️ [db-prepare] DATABASE_URL is not set to PostgreSQL. Skipping remote schema push.');
    return;
  }

  if (dbUrl.includes('dummy:dummy@localhost')) {
    console.log('ℹ️ [db-prepare] Detected dummy local DATABASE_URL. Skipping remote schema push.');
    return;
  }

  const prisma = new PrismaClient();
  try {
    console.log('🛡️ [db-prepare] Running safe additive pre-push DDL & backfill...');
    const prePushStatements = [
      `DO $$
      BEGIN
        IF to_regclass('public."MenuItem"') IS NOT NULL THEN
          ALTER TABLE "MenuItem" ADD COLUMN IF NOT EXISTS "nameVi" TEXT NOT NULL DEFAULT '';
          ALTER TABLE "MenuItem" ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'PUBLISHED';
          IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'MenuItem' AND column_name = 'vietnameseTitle')
             AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'MenuItem' AND column_name = 'name') THEN
            EXECUTE 'UPDATE "MenuItem" SET "nameVi" = COALESCE(NULLIF("vietnameseTitle", ''''), NULLIF("name", ''''), '''') WHERE "nameVi" = ''''';
          ELSIF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'MenuItem' AND column_name = 'vietnameseTitle') THEN
            EXECUTE 'UPDATE "MenuItem" SET "nameVi" = COALESCE(NULLIF("vietnameseTitle", ''''), '''') WHERE "nameVi" = ''''';
          ELSIF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'MenuItem' AND column_name = 'name') THEN
            EXECUTE 'UPDATE "MenuItem" SET "nameVi" = COALESCE(NULLIF("name", ''''), '''') WHERE "nameVi" = ''''';
          END IF;
        END IF;
      END $$;`,
      `DO $$
      BEGIN
        IF to_regclass('public."AuditLog"') IS NOT NULL THEN
          ALTER TABLE "AuditLog" ADD COLUMN IF NOT EXISTS "beforeData" JSONB;
          ALTER TABLE "AuditLog" ADD COLUMN IF NOT EXISTS "afterData" JSONB;
        END IF;
      END $$;`,
      `CREATE TABLE IF NOT EXISTS "IntegrationSetting" (
        "id" TEXT NOT NULL DEFAULT 'default',
        "ga4MeasurementId" TEXT DEFAULT '',
        "ga4PropertyId" TEXT DEFAULT '',
        "gscVerificationCode" TEXT DEFAULT '',
        "gscProperty" TEXT DEFAULT 'sc-domain:camcuhouse.online',
        "facebookPixelId" TEXT DEFAULT '',
        "tiktokPixelId" TEXT DEFAULT '',
        "zaloUrl" TEXT DEFAULT 'https://zalo.me/0382851688',
        "messengerUrl" TEXT DEFAULT 'https://m.me/camcuhousedaknong',
        "whatsappUrl" TEXT DEFAULT 'https://wa.me/84382851688',
        "googlePlaceId" TEXT DEFAULT '',
        "googleMapsEmbedUrl" TEXT DEFAULT '',
        "enableGa4" BOOLEAN NOT NULL DEFAULT false,
        "enableGsc" BOOLEAN NOT NULL DEFAULT false,
        "enableFacebookPixel" BOOLEAN NOT NULL DEFAULT false,
        "enableTiktokPixel" BOOLEAN NOT NULL DEFAULT false,
        "enableZalo" BOOLEAN NOT NULL DEFAULT true,
        "enableMessenger" BOOLEAN NOT NULL DEFAULT false,
        "gaCredentialsEnc" TEXT,
        "gscCredentialsEnc" TEXT,
        "placesApiKeyEnc" TEXT,
        "encryptedKeysJson" JSONB,
        "statusJson" JSONB,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "IntegrationSetting_pkey" PRIMARY KEY ("id")
      )`,
      `CREATE TABLE IF NOT EXISTS "LoginAttempt" (
        "id" TEXT NOT NULL,
        "attemptKey" TEXT NOT NULL,
        "count" INTEGER NOT NULL DEFAULT 0,
        "lockedUntil" TIMESTAMP(3),
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "LoginAttempt_pkey" PRIMARY KEY ("id")
      )`,
      `CREATE UNIQUE INDEX IF NOT EXISTS "LoginAttempt_attemptKey_key" ON "LoginAttempt"("attemptKey")`,
      `DO $$
      BEGIN
        IF to_regclass('public."MenuCategory"') IS NOT NULL THEN
          ALTER TABLE "MenuCategory" ADD COLUMN IF NOT EXISTS "nameVi" TEXT NOT NULL DEFAULT '';
          ALTER TABLE "MenuCategory" ADD COLUMN IF NOT EXISTS "nameEn" TEXT NOT NULL DEFAULT '';
          IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'MenuCategory' AND column_name = 'name') THEN
            EXECUTE 'UPDATE "MenuCategory" SET "nameVi" = COALESCE(NULLIF("name", ''''), '''') WHERE "nameVi" = ''''';
          END IF;
        END IF;
      END $$;`,
      `CREATE TABLE IF NOT EXISTS "AnalyticsEvent" ("id" TEXT NOT NULL, "event" TEXT NOT NULL, "path" TEXT, "locale" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "AnalyticsEvent_pkey" PRIMARY KEY ("id"))`,
      `CREATE INDEX IF NOT EXISTS "AnalyticsEvent_event_createdAt_idx" ON "AnalyticsEvent"("event", "createdAt")`,
      `CREATE INDEX IF NOT EXISTS "AnalyticsEvent_createdAt_idx" ON "AnalyticsEvent"("createdAt")`,
    ];

    for (const sql of prePushStatements) {
      await prisma.$executeRawUnsafe(sql).catch((e) => {
        console.warn('⚠️ [db-prepare] Pre-push additive DDL notice:', e?.message || e);
      });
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

    if (!pushOk) {
      const ddlStatements = [
        `ALTER TABLE "AdminUser" ADD COLUMN IF NOT EXISTS "totpSecret" TEXT`,
        `ALTER TABLE "AdminUser" ADD COLUMN IF NOT EXISTS "totpEnabled" BOOLEAN NOT NULL DEFAULT false`,
        `ALTER TABLE "AdminUser" ADD COLUMN IF NOT EXISTS "totpRecoveryCodes" TEXT`,
        `ALTER TABLE "AdminUser" ADD COLUMN IF NOT EXISTS "lastLoginAt" TIMESTAMP(3)`,
        `ALTER TABLE "MenuItem" ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'PUBLISHED'`,
        `ALTER TABLE "AuditLog" ADD COLUMN IF NOT EXISTS "beforeData" JSONB`,
        `ALTER TABLE "AuditLog" ADD COLUMN IF NOT EXISTS "afterData" JSONB`,
        `CREATE TABLE IF NOT EXISTS "IntegrationSetting" ("id" TEXT NOT NULL DEFAULT 'default', "ga4MeasurementId" TEXT DEFAULT '', "ga4PropertyId" TEXT DEFAULT '', "gscVerificationCode" TEXT DEFAULT '', "gscProperty" TEXT DEFAULT 'sc-domain:camcuhouse.online', "facebookPixelId" TEXT DEFAULT '', "tiktokPixelId" TEXT DEFAULT '', "zaloUrl" TEXT DEFAULT 'https://zalo.me/0382851688', "messengerUrl" TEXT DEFAULT 'https://m.me/camcuhousedaknong', "whatsappUrl" TEXT DEFAULT 'https://wa.me/84382851688', "googlePlaceId" TEXT DEFAULT '', "googleMapsEmbedUrl" TEXT DEFAULT '', "enableGa4" BOOLEAN NOT NULL DEFAULT false, "enableGsc" BOOLEAN NOT NULL DEFAULT false, "enableFacebookPixel" BOOLEAN NOT NULL DEFAULT false, "enableTiktokPixel" BOOLEAN NOT NULL DEFAULT false, "enableZalo" BOOLEAN NOT NULL DEFAULT true, "enableMessenger" BOOLEAN NOT NULL DEFAULT false, "gaCredentialsEnc" TEXT, "gscCredentialsEnc" TEXT, "placesApiKeyEnc" TEXT, "encryptedKeysJson" JSONB, "statusJson" JSONB, "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "IntegrationSetting_pkey" PRIMARY KEY ("id"))`,
        `CREATE TABLE IF NOT EXISTS "LoginAttempt" ("id" TEXT NOT NULL, "attemptKey" TEXT NOT NULL, "count" INTEGER NOT NULL DEFAULT 0, "lockedUntil" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "LoginAttempt_pkey" PRIMARY KEY ("id"))`,
        `CREATE UNIQUE INDEX IF NOT EXISTS "LoginAttempt_attemptKey_key" ON "LoginAttempt"("attemptKey")`,
        `CREATE TABLE IF NOT EXISTS "AdminSession" ("id" TEXT NOT NULL, "sessionToken" TEXT NOT NULL, "userId" TEXT NOT NULL, "expiresAt" TIMESTAMP(3) NOT NULL, "ipAddress" TEXT, "userAgent" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "AdminSession_pkey" PRIMARY KEY ("id"))`,
        `CREATE UNIQUE INDEX IF NOT EXISTS "AdminSession_sessionToken_key" ON "AdminSession"("sessionToken")`,
        `CREATE TABLE IF NOT EXISTS "AnalyticsEvent" ("id" TEXT NOT NULL, "event" TEXT NOT NULL, "path" TEXT, "locale" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "AnalyticsEvent_pkey" PRIMARY KEY ("id"))`,
        `CREATE INDEX IF NOT EXISTS "AnalyticsEvent_event_createdAt_idx" ON "AnalyticsEvent"("event", "createdAt")`,
        `CREATE INDEX IF NOT EXISTS "AnalyticsEvent_createdAt_idx" ON "AnalyticsEvent"("createdAt")`,
      ];
      for (const sql of ddlStatements) {
        await prisma.$executeRawUnsafe(sql).catch((e) => {
          console.warn('⚠️ [db-prepare] Additive DDL notice:', e?.message || e);
        });
      }
      console.log('✓ [db-prepare] Additive auth/analytics DDL fallback finished.');
    }

    const [adminCount, storeSettings, menuCount, reviewCount, legalCount, milestoneCount] = await Promise.all([
      prisma.adminUser.count().catch(() => 0),
      prisma.storeSettings.findUnique({ where: { id: 'default' } }).catch(() => null),
      prisma.menuItem.count().catch(() => 0),
      prisma.customerReview.count().catch(() => 0),
      prisma.legalPage.count().catch(() => 0),
      prisma.milestone.count().catch(() => 0),
    ]);

    if (
      adminCount === 0 ||
      !storeSettings ||
      menuCount < 67 ||
      reviewCount === 0 ||
      legalCount === 0 ||
      milestoneCount === 0
    ) {
      console.log('🌱 [db-prepare] Initializing missing settings/seed records idempotently...');
      execSync('npx tsx prisma/seed.ts', { stdio: 'inherit' });
      console.log('✓ [db-prepare] Database seed completed successfully.');
    } else {
      console.log(
        `✅ [db-prepare] Database ready (${adminCount} admins, ${menuCount} menu items, ${reviewCount} reviews, ${legalCount} legal pages, ${milestoneCount} milestones).`
      );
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
