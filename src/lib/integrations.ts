import { unstable_cache, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { recordAuditLog } from "@/lib/audit";

export interface PublicIntegrations {
  ga4MeasurementId: string;
  searchConsoleVerification: string;
  googleMapsEmbedUrl: string;
  googlePlaceId: string;
}

export interface IntegrationSettingItem {
  key: string;
  name: string;
  value: string; // Plain text or AES-256-GCM encrypted
  isSecret: boolean;
  status: "connected" | "error" | "unconfigured";
  statusMessage?: string;
  updatedAt: string;
}

export interface IntegrationAuditLogItem {
  id: string;
  user: string;
  action: "update" | "delete" | "test";
  keyName: string;
  ip: string;
  timestamp: string;
}

interface IntegrationDef {
  key: string;
  name: string;
  isSecret: boolean;
  column?:
    | "ga4MeasurementId"
    | "ga4PropertyId"
    | "gscVerificationCode"
    | "gscProperty"
    | "gaCredentialsEnc"
    | "placesApiKeyEnc"
    | "googlePlaceId"
    | "googleMapsEmbedUrl";
  envFallback: () => string;
  defaultStatusMessage: string;
}

const INTEGRATION_DEFS: IntegrationDef[] = [
  {
    key: "ga4_measurement_id",
    name: "GA4 Measurement ID (dạng G-XXXXXXXXXX)",
    isSecret: false,
    column: "ga4MeasurementId",
    envFallback: () =>
      (process.env.GA4_MEASUREMENT_ID || process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || process.env.NEXT_PUBLIC_GA_ID || "").trim(),
    defaultStatusMessage: "Chưa cấu hình",
  },
  {
    key: "ga4_property_id",
    name: "GA4 Property ID (số)",
    isSecret: false,
    column: "ga4PropertyId",
    envFallback: () => (process.env.GA4_PROPERTY_ID || "").trim(),
    defaultStatusMessage: "Chưa cấu hình",
  },
  {
    key: "search_console_verification",
    name: "Search Console Mã Xác Minh (google-site-verification)",
    isSecret: false,
    column: "gscVerificationCode",
    envFallback: () =>
      (
        process.env.SEARCH_CONSOLE_VERIFICATION ||
        process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ||
        process.env.GOOGLE_SITE_VERIFICATION ||
        ""
      ).trim(),
    defaultStatusMessage: "Chưa cấu hình",
  },
  {
    key: "search_console_property",
    name: "Search Console Property (vd: sc-domain:camcuhouse.online)",
    isSecret: false,
    column: "gscProperty",
    envFallback: () =>
      (process.env.SEARCH_CONSOLE_PROPERTY || "sc-domain:camcuhouse.online").trim(),
    defaultStatusMessage: "Tên miền camcuhouse.online",
  },
  {
    key: "google_service_account_json",
    name: "Google Service Account JSON (Analytics & Search Console)",
    isSecret: true,
    column: "gaCredentialsEnc",
    envFallback: () => (process.env.GOOGLE_SERVICE_ACCOUNT_JSON || "").trim(),
    defaultStatusMessage: "Chưa cấu hình JSON",
  },
  {
    key: "google_places_api_key",
    name: "Google Places API Key (Đồng bộ đánh giá)",
    isSecret: true,
    column: "placesApiKeyEnc",
    envFallback: () => (process.env.GOOGLE_PLACES_API_KEY || "").trim(),
    defaultStatusMessage: "Chưa cấu hình API Key",
  },
  {
    key: "google_place_id",
    name: "Google Place ID (Gia Nghĩa, Đắk Nông)",
    isSecret: false,
    column: "googlePlaceId",
    envFallback: () => (process.env.GOOGLE_PLACE_ID || "").trim(),
    defaultStatusMessage: "Chưa cấu hình",
  },
  {
    key: "google_maps_embed_url",
    name: "Link Google Maps / URL bản đồ nhúng",
    isSecret: false,
    column: "googleMapsEmbedUrl",
    envFallback: () => (process.env.GOOGLE_MAPS_EMBED_URL || process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_URL || "").trim(),
    defaultStatusMessage: "Chưa cấu hình",
  },
];

const DEF_BY_KEY = new Map(INTEGRATION_DEFS.map((d) => [d.key, d]));

/**
 * Normalizes Google Search Console verification input.
 * Handles:
 * - `<meta name="google-site-verification" content="TOKEN" />`
 * - `<meta content="TOKEN" name="google-site-verification">`
 * - Raw `TOKEN`
 * - Surrounding quotes or brackets
 */
export function extractGoogleSiteVerificationToken(input: string): string {
  if (!input) return "";
  const trimmed = input.trim();

  // Extract content from meta tag if user pasted full HTML tag
  const metaMatch = trimmed.match(/content=["']([^"']+)["']/i);
  if (
    metaMatch &&
    (trimmed.includes("google-site-verification") || trimmed.startsWith("<meta"))
  ) {
    return metaMatch[1].trim();
  }

  // Strip enclosing quotes or brackets if present
  return trimmed.replace(/^["'<>]|["'<>]$/g, "").trim();
}

async function ensureIntegrationSettingTable() {
  await prisma
    .$executeRawUnsafe(
      `CREATE TABLE IF NOT EXISTS "IntegrationSetting" (
        "id" TEXT NOT NULL,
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
      )`
    )
    .catch(() => {});
}

export async function getOrCreateIntegrationSettingRow() {
  const existing = await prisma.integrationSetting
    .findUnique({ where: { id: "default" } })
    .catch(async (err: any) => {
      if (err?.code === "P2021") {
        await ensureIntegrationSettingTable();
        return prisma.integrationSetting.findUnique({ where: { id: "default" } });
      }
      throw err;
    });

  if (existing) return existing;

  const [site, store] = await Promise.all([
    prisma.siteSettings.findUnique({ where: { id: "default" } }).catch(() => null),
    prisma.storeSettings.findUnique({ where: { id: "default" } }).catch(() => null),
  ]);

  const ga4MeasurementId =
    site?.ga4MeasurementId?.trim() ||
    store?.gaMeasurementId?.trim() ||
    (process.env.GA4_MEASUREMENT_ID || process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "").trim();
  const ga4PropertyId = (process.env.GA4_PROPERTY_ID || "").trim();
  const gscVerificationCode = extractGoogleSiteVerificationToken(
    site?.gscVerificationCode ||
      store?.gscVerification ||
      process.env.SEARCH_CONSOLE_VERIFICATION ||
      process.env.GOOGLE_SITE_VERIFICATION ||
      ""
  );
  const gscProperty = (
    process.env.SEARCH_CONSOLE_PROPERTY || "sc-domain:camcuhouse.online"
  ).trim();
  const googlePlaceId = (process.env.GOOGLE_PLACE_ID || "").trim();
  const googleMapsEmbedUrl = (
    process.env.GOOGLE_MAPS_EMBED_URL ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_URL ||
    ""
  ).trim();

  return prisma.integrationSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      ga4MeasurementId,
      ga4PropertyId,
      gscVerificationCode,
      gscProperty,
      googlePlaceId,
      googleMapsEmbedUrl,
      enableGa4: Boolean(ga4MeasurementId),
      enableGsc: Boolean(gscVerificationCode),
    },
  });
}

function readStatusMap(
  statusJson: unknown
): Record<
  string,
  { status?: "connected" | "error" | "unconfigured"; statusMessage?: string; updatedAt?: string }
> {
  if (!statusJson || typeof statusJson !== "object" || Array.isArray(statusJson)) {
    return {};
  }
  return statusJson as Record<string, any>;
}

function readExtraKeysMap(
  encryptedKeysJson: unknown
): Record<string, { name?: string; value?: string; isSecret?: boolean }> {
  if (
    !encryptedKeysJson ||
    typeof encryptedKeysJson !== "object" ||
    Array.isArray(encryptedKeysJson)
  ) {
    return {};
  }
  return encryptedKeysJson as Record<string, any>;
}

export async function getAllIntegrationsFromDb(): Promise<IntegrationSettingItem[]> {
  const row = await getOrCreateIntegrationSettingRow();
  const statusMap = readStatusMap(row.statusJson);
  const extraMap = readExtraKeysMap(row.encryptedKeysJson);
  const rowUpdatedIso = row.updatedAt.toISOString();

  const items: IntegrationSettingItem[] = INTEGRATION_DEFS.map((def) => {
    const dbVal = def.column ? String((row as any)[def.column] || "") : "";
    const effectiveVal = dbVal || (def.isSecret ? "" : def.envFallback());
    const hasEffective = Boolean(effectiveVal.trim() || (!dbVal && def.isSecret && def.envFallback()));
    const st = statusMap[def.key];

    const status: "connected" | "error" | "unconfigured" =
      st?.status || (hasEffective ? "connected" : "unconfigured");
    const statusMessage =
      st?.statusMessage ||
      (hasEffective
        ? def.isSecret && !dbVal
          ? "Đã nạp từ biến môi trường"
          : "Đã kết nối"
        : def.defaultStatusMessage);

    return {
      key: def.key,
      name: def.name,
      value: dbVal,
      isSecret: def.isSecret,
      status,
      statusMessage,
      updatedAt: st?.updatedAt || rowUpdatedIso,
    };
  });

  for (const [key, extra] of Object.entries(extraMap)) {
    if (DEF_BY_KEY.has(key)) continue;
    const st = statusMap[key];
    const hasVal = Boolean(extra?.value && String(extra.value).trim());
    items.push({
      key,
      name: extra?.name || key,
      value: extra?.value || "",
      isSecret: Boolean(extra?.isSecret),
      status: st?.status || (hasVal ? "connected" : "unconfigured"),
      statusMessage: st?.statusMessage || (hasVal ? "Đã kết nối" : "Chưa cấu hình"),
      updatedAt: st?.updatedAt || rowUpdatedIso,
    });
  }

  return items;
}

export async function getIntegrationFromDb(
  key: string
): Promise<IntegrationSettingItem | null> {
  const all = await getAllIntegrationsFromDb();
  return all.find((item) => item.key === key) || null;
}

export async function getDecryptedIntegrationValueFromDb(key: string): Promise<string> {
  try {
    const row = await getOrCreateIntegrationSettingRow();
    const def = DEF_BY_KEY.get(key);

    if (def?.column) {
      let raw = String((row as any)[def.column] || "");
      if (!raw && key === "google_service_account_json" && row.gscCredentialsEnc) {
        raw = row.gscCredentialsEnc;
      }
      if (raw.trim()) {
        return def.isSecret ? decryptSecret(raw) : raw.trim();
      }
      return def.envFallback();
    }

    const extraMap = readExtraKeysMap(row.encryptedKeysJson);
    const extra = extraMap[key];
    if (!extra?.value) return "";
    return extra.isSecret ? decryptSecret(extra.value) : String(extra.value).trim();
  } catch (err) {
    console.warn(`[Integrations] DB lookup failed for ${key}, using env fallback:`, err);
    const def = DEF_BY_KEY.get(key);
    return def ? def.envFallback() : "";
  }
}

export async function saveIntegrationInDb(
  key: string,
  value: string,
  options?: {
    name?: string;
    isSecret?: boolean;
    status?: "connected" | "error" | "unconfigured";
    statusMessage?: string;
  }
): Promise<IntegrationSettingItem> {
  const row = await getOrCreateIntegrationSettingRow();
  const def = DEF_BY_KEY.get(key);
  const finalIsSecret =
    options?.isSecret !== undefined ? options.isSecret : def?.isSecret ?? false;
  const finalName = options?.name || def?.name || key;
  const cleanValue = value.trim();
  const storedValue =
    cleanValue && finalIsSecret ? encryptSecret(cleanValue) : cleanValue;

  const statusMap = { ...readStatusMap(row.statusJson) };
  const nowIso = new Date().toISOString();
  const finalStatus: "connected" | "error" | "unconfigured" =
    options?.status || (cleanValue ? "connected" : "unconfigured");
  const finalStatusMessage =
    options?.statusMessage ?? (cleanValue ? "Đã lưu cấu hình" : "Chưa cấu hình");

  statusMap[key] = {
    status: finalStatus,
    statusMessage: finalStatusMessage,
    updatedAt: nowIso,
  };

  const updateData: Record<string, unknown> = {
    statusJson: statusMap,
  };

  if (def?.column) {
    updateData[def.column] = storedValue || (def.isSecret ? null : "");
    if (key === "google_service_account_json") {
      updateData.gscCredentialsEnc = storedValue || null;
    }
    if (key === "ga4_measurement_id") {
      updateData.enableGa4 = Boolean(cleanValue);
    }
    if (key === "search_console_verification") {
      updateData.enableGsc = Boolean(cleanValue);
    }
  } else {
    const extraMap = { ...readExtraKeysMap(row.encryptedKeysJson) };
    extraMap[key] = {
      name: finalName,
      value: storedValue,
      isSecret: finalIsSecret,
    };
    updateData.encryptedKeysJson = extraMap;
  }

  await prisma.integrationSetting.update({
    where: { id: "default" },
    data: updateData,
  });

  // Keep SiteSettings & StoreSettings synced for public metadata/tags
  if (key === "search_console_verification") {
    await Promise.all([
      prisma.siteSettings
        .updateMany({ data: { gscVerificationCode: cleanValue } })
        .catch(() => {}),
      prisma.storeSettings
        .updateMany({ data: { gscVerification: cleanValue } })
        .catch(() => {}),
    ]);
  } else if (key === "ga4_measurement_id") {
    await Promise.all([
      prisma.siteSettings
        .updateMany({ data: { ga4MeasurementId: cleanValue } })
        .catch(() => {}),
      prisma.storeSettings
        .updateMany({ data: { gaMeasurementId: cleanValue } })
        .catch(() => {}),
    ]);
  }

  return {
    key,
    name: finalName,
    value: storedValue,
    isSecret: finalIsSecret,
    status: finalStatus,
    statusMessage: finalStatusMessage,
    updatedAt: nowIso,
  };
}

export async function updateIntegrationStatusInDb(
  key: string,
  status: "connected" | "error" | "unconfigured",
  statusMessage: string
): Promise<void> {
  const row = await getOrCreateIntegrationSettingRow();
  const statusMap = { ...readStatusMap(row.statusJson) };
  statusMap[key] = {
    status,
    statusMessage,
    updatedAt: new Date().toISOString(),
  };

  await prisma.integrationSetting.update({
    where: { id: "default" },
    data: { statusJson: statusMap },
  });
}

export async function deleteIntegrationInDb(key: string): Promise<boolean> {
  const row = await getOrCreateIntegrationSettingRow();
  const def = DEF_BY_KEY.get(key);
  const statusMap = { ...readStatusMap(row.statusJson) };
  statusMap[key] = {
    status: "unconfigured",
    statusMessage: "Chưa cấu hình",
    updatedAt: new Date().toISOString(),
  };

  const updateData: Record<string, unknown> = {
    statusJson: statusMap,
  };

  if (def?.column) {
    updateData[def.column] = def.isSecret ? null : "";
    if (key === "google_service_account_json") {
      updateData.gscCredentialsEnc = null;
    }
    if (key === "ga4_measurement_id") {
      updateData.enableGa4 = false;
    }
    if (key === "search_console_verification") {
      updateData.enableGsc = false;
    }
  } else {
    const extraMap = { ...readExtraKeysMap(row.encryptedKeysJson) };
    if (!extraMap[key]) return false;
    delete extraMap[key];
    updateData.encryptedKeysJson = extraMap;
  }

  await prisma.integrationSetting.update({
    where: { id: "default" },
    data: updateData,
  });

  if (key === "search_console_verification") {
    await Promise.all([
      prisma.siteSettings.updateMany({ data: { gscVerificationCode: "" } }).catch(() => {}),
      prisma.storeSettings.updateMany({ data: { gscVerification: "" } }).catch(() => {}),
    ]);
  } else if (key === "ga4_measurement_id") {
    await Promise.all([
      prisma.siteSettings.updateMany({ data: { ga4MeasurementId: "" } }).catch(() => {}),
      prisma.storeSettings.updateMany({ data: { gaMeasurementId: "" } }).catch(() => {}),
    ]);
  }

  return true;
}

export async function logIntegrationAuditInDb(
  username: string,
  action: "update" | "delete" | "test",
  keyName: string,
  ip = ""
): Promise<void> {
  await recordAuditLog({
    action: `INTEGRATION_${action.toUpperCase()}`,
    module: "INTEGRATIONS",
    recordId: keyName,
    details: `Integration key "${keyName}" ${action} by ${username}${ip ? ` (${ip})` : ""}`,
    user: { username },
  });
}

export async function getIntegrationAuditLogsFromDb(): Promise<IntegrationAuditLogItem[]> {
  try {
    const rows = await prisma.auditLog.findMany({
      where: { module: "INTEGRATIONS" },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return rows.map((row) => {
      const lowerAction = row.action.toLowerCase();
      const mappedAction: "update" | "delete" | "test" = lowerAction.includes("delete")
        ? "delete"
        : lowerAction.includes("test")
        ? "test"
        : "update";
      return {
        id: row.id,
        user: row.username || "system",
        action: mappedAction,
        keyName: row.recordId || row.action,
        ip: row.ipAddress || "",
        timestamp: row.createdAt.toISOString(),
      };
    });
  } catch {
    return [];
  }
}

/**
 * Fetch public integration settings directly from PostgreSQL (IntegrationSetting / SiteSettings / StoreSettings).
 * Cached with Next.js cache tag "integrations".
 */
async function fetchPublicIntegrationsInternal(): Promise<PublicIntegrations> {
  const [integrationRow, siteRow, siteContentRow, storeRow] = await Promise.all([
    prisma.integrationSetting.findUnique({ where: { id: "default" } }).catch(() => null),
    prisma.siteSettings
      .findUnique({
        where: { id: "default" },
        select: {
          ga4MeasurementId: true,
          gscVerificationCode: true,
        },
      })
      .catch(() => null),
    prisma.siteContent
      .findUnique({
        where: { id: "default" },
        select: {
          contactMapEmbedUrl: true,
        },
      })
      .catch(() => null),
    prisma.storeSettings
      .findUnique({
        where: { id: "default" },
        select: { gaMeasurementId: true, gscVerification: true },
      })
      .catch(() => null),
  ]);

  const ga4MeasurementId = (
    integrationRow?.ga4MeasurementId ||
    siteRow?.ga4MeasurementId ||
    storeRow?.gaMeasurementId ||
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ||
    process.env.GA4_MEASUREMENT_ID ||
    process.env.GA_MEASUREMENT_ID ||
    ""
  ).trim();

  const searchConsoleVerification = extractGoogleSiteVerificationToken(
    integrationRow?.gscVerificationCode ||
      siteRow?.gscVerificationCode ||
      storeRow?.gscVerification ||
      process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ||
      process.env.GOOGLE_SITE_VERIFICATION ||
      process.env.SEARCH_CONSOLE_VERIFICATION ||
      ""
  );

  const googleMapsEmbedUrl = (
    integrationRow?.googleMapsEmbedUrl ||
    siteContentRow?.contactMapEmbedUrl ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_URL ||
    process.env.GOOGLE_MAPS_EMBED_URL ||
    "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3893.385351662973!2d107.6896263!3d11.9930776!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3173fe7e1708d75b%3A0xc3b7cb7801df8ca5!2zQ-G6q20gQ8O5IEhvdXNlIGNvZmZlZSAmIEZvb2Q!5e0!3m2!1svi!2s!4v1715000000000!5m2!1svi!2s"
  ).trim();

  const googlePlaceId = (
    integrationRow?.googlePlaceId ||
    process.env.NEXT_PUBLIC_GOOGLE_PLACE_ID ||
    process.env.GOOGLE_PLACE_ID ||
    "ChIJW9cIF37-czERpYzfAXjLt8M"
  ).trim();

  return {
    ga4MeasurementId,
    searchConsoleVerification,
    googleMapsEmbedUrl,
    googlePlaceId,
  };
}

const cachedGetPublicIntegrations = unstable_cache(
  fetchPublicIntegrationsInternal,
  ["camcu_public_integrations"],
  {
    tags: ["integrations"],
    revalidate: 600, // 10 minutes cache
  }
);

export async function getPublicIntegrations(): Promise<PublicIntegrations> {
  try {
    return await cachedGetPublicIntegrations();
  } catch {
    return await fetchPublicIntegrationsInternal();
  }
}

export function revalidateIntegrationsCache(): void {
  try {
    revalidateTag("integrations");
  } catch (error) {
    console.warn("[Integrations] revalidateTag warning:", error);
  }
}
