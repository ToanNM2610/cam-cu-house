import crypto from "crypto";

/**
 * AES-256-GCM Encryption / Decryption Module for Cẩm Cù House
 * Secures API keys, Service Account JSONs, Webhook Secrets, and SMTP App Passwords.
 */

const ALGORITHM = "aes-256-gcm";
const ENCRYPTED_PAYLOAD_REGEX = /^[0-9a-f]{24}:[0-9a-f]{32}:[0-9a-f]*$/i;
const DEV_ONLY_FALLBACK_KEY = "camcu_house_default_fallback_secret_encryption_key_2026";

function resolveRawEncryptionKey(): string {
  const envKey = (
    process.env.APP_ENCRYPTION_KEY ||
    process.env.CAMCU_STUDIO_MASTER_KEY ||
    process.env.AUTH_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    ""
  ).trim();

  if (envKey) return envKey;

  const dbSeed = (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    ""
  ).trim();
  if (dbSeed) return `camcu-vault:${dbSeed}`;

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "[Crypto] Missing APP_ENCRYPTION_KEY or AUTH_SECRET in production environment"
    );
  }

  return DEV_ONLY_FALLBACK_KEY;
}

// Derive a strictly 32-byte (256-bit) encryption key via SHA-256
function getMasterKey(): Buffer {
  return crypto.createHash("sha256").update(resolveRawEncryptionKey()).digest();
}

export function isEncryptedSecret(value: string | null | undefined): boolean {
  if (!value) return false;
  return ENCRYPTED_PAYLOAD_REGEX.test(value.trim());
}

/**
 * Encrypt a secret string using AES-256-GCM
 * Output format: "iv_hex:auth_tag_hex:cipher_text_hex"
 */
export function encryptSecret(plainText: string): string {
  if (!plainText) return "";
  const iv = crypto.randomBytes(12); // 96-bit IV recommended for GCM
  const key = getMasterKey();
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

/**
 * Decrypt an AES-256-GCM encrypted secret string.
 * Supports reading legacy plaintext strings when payload does not match GCM format,
 * while all newly written secrets are encrypted with AES-256-GCM.
 */
export function decryptSecret(encryptedPayload: string): string {
  if (!encryptedPayload) return "";
  const trimmed = encryptedPayload.trim();
  if (!trimmed) return "";

  if (!ENCRYPTED_PAYLOAD_REGEX.test(trimmed)) {
    // Backward-compatible read for legacy plaintext records
    return encryptedPayload;
  }

  const [ivHex, authTagHex, encryptedHex] = trimmed.split(":");
  const key = getMasterKey();

  try {
    const iv = Buffer.from(ivHex, "hex");
    const authTag = Buffer.from(authTagHex, "hex");
    const encryptedBuf = Buffer.from(encryptedHex, "hex");

    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
      decipher.update(encryptedBuf),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    console.error("[Crypto] Decryption failed for encrypted payload");
    return "";
  }
}

/**
 * Mask secret string for safe browser display:
 * Shows "••••" followed by the last 4 characters.
 * Server MUST NEVER return the unmasked secret to client.
 */
export function maskSecret(value: string): string {
  if (!value) return "";
  const clean = value.trim();
  if (clean.length <= 4) {
    return "••••••••";
  }
  const last4 = clean.slice(-4);
  return `••••${last4}`;
}

export function maskSecretForClient(value: string): string {
  return maskSecret(value);
}

/**
 * Hash password with PBKDF2 (100,000 iterations, 64 bytes)
 */
export function hashPassword(password: string, salt = "camcu_salt_secure_2026"): string {
  return crypto.pbkdf2Sync(password, salt, 100000, 64, "sha512").toString("hex");
}

export function verifyPassword(password: string, hash: string, salt = "camcu_salt_secure_2026"): boolean {
  const testHash = hashPassword(password, salt);
  try {
    return crypto.timingSafeEqual(Buffer.from(testHash, "hex"), Buffer.from(hash, "hex"));
  } catch {
    return false;
  }
}
