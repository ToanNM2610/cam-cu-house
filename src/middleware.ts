import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "camcu_admin_session";
const DEV_ONLY_ADMIN_SESSION_SECRET = "camcu_dev_admin_session_secret_only";

async function getAdminSessionSecret(): Promise<string> {
  const envSecret = (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.APP_ENCRYPTION_KEY ||
    ""
  ).trim();
  if (envSecret) return envSecret;
  const dbSeed = (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.ADMIN_INITIAL_PASSWORD ||
    ""
  ).trim();
  if (dbSeed) {
    const hashBuf = await globalThis.crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(`camcu-admin:${dbSeed}`)
    );
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  if (process.env.NODE_ENV === "production") return "";
  return DEV_ONLY_ADMIN_SESSION_SECRET;
}

interface CachedRedirectRule {
  id: string;
  sourcePath: string;
  targetPath: string;
  statusCode: number;
}

const REDIRECT_CACHE_TTL_MS = 60_000;
let cachedRedirects: CachedRedirectRule[] = [];
let redirectCacheFetchedAt = 0;

function hexToBytes(hex: string): Uint8Array | null {
  if (!/^[0-9a-f]{64}$/i.test(hex)) return null;
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16);
  }
  return bytes;
}

function decodeBase64Url(input: string): string {
  let b64 = input.replace(/-/g, "+").replace(/_/g, "/");
  while (b64.length % 4) b64 += "=";
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Edge-Runtime-safe HMAC-SHA256 verification of camcu_admin_session cookie.
 * Matches createSessionToken() in src/lib/auth.ts.
 */
async function verifyAdminSessionEdge(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const secret = await getAdminSessionSecret();
  if (!secret) return false;

  try {
    const parts = token.split(".");
    if (parts.length !== 2) return false;
    const [encodedPayload, signature] = parts;
    if (!encodedPayload || !signature) return false;

    const sigBytes = hexToBytes(signature);
    if (!sigBytes) return false;

    const enc = new TextEncoder();
    const key = await globalThis.crypto.subtle.importKey(
      "raw",
      enc.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const validSig = await globalThis.crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes.buffer as ArrayBuffer,
      enc.encode(encodedPayload)
    );
    if (!validSig) return false;

    const payload = JSON.parse(decodeBase64Url(encodedPayload));
    if (!payload || !payload.userId || !payload.sessionId || typeof payload.exp !== "number") {
      return false;
    }
    if (payload.exp < Date.now()) return false;

    return true;
  } catch {
    return false;
  }
}

/**
 * Edge-safe DB RedirectRule lookup via cached internal Node API fetch (60s TTL).
 * Never imports Prisma on Edge Runtime so middleware never crashes.
 */
async function getActiveRedirectRules(request: NextRequest): Promise<CachedRedirectRule[]> {
  const now = Date.now();
  if (now - redirectCacheFetchedAt < REDIRECT_CACHE_TTL_MS) {
    return cachedRedirects;
  }

  try {
    const apiUrl = new URL("/api/redirects/active", request.url);
    const res = await fetch(apiUrl, {
      headers: { "x-internal-redirect-check": "1" },
      cache: "no-store",
      signal: AbortSignal.timeout(1500),
    });
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json?.rules)) {
        cachedRedirects = json.rules;
        redirectCacheFetchedAt = now;
      }
    }
  } catch {
    // Keep last known cache on transient error without blocking requests
    redirectCacheFetchedAt = now - REDIRECT_CACHE_TTL_MS + 10_000;
  }

  return cachedRedirects;
}

export async function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  const rawHost =
    request.headers.get("x-forwarded-host")?.split(",")[0].trim() ||
    request.headers.get("host") ||
    "";
  const host = rawHost.split(":")[0].toLowerCase();
  const isLocalhost =
    host.includes("localhost") ||
    host.includes("127.0.0.1") ||
    host.includes(".local");

  // Check if accessing admin subdomain
  const isAdminSubdomain =
    host === "admin.camcuhouse.online" ||
    host.startsWith("admin.") ||
    (isLocalhost && host.startsWith("admin."));

  const sessionSecret = await getAdminSessionSecret();

  // Pass admin header and current pathname downstream so layouts and server components recognize host & route
  const isInternalEnRewrite =
    Boolean(sessionSecret) &&
    request.headers.get("x-camcu-rw-token") === sessionSecret &&
    request.headers.get("x-locale") === "en";

  const requestHeaders = new Headers(request.headers);
  if (!isInternalEnRewrite) {
    requestHeaders.delete("x-camcu-rw-token");
    requestHeaders.set("x-pathname", url.pathname);
  }
  if (isAdminSubdomain) {
    requestHeaders.set("x-is-admin-host", "1");
  }

  // Security check 1: Protected admin API routes ALWAYS require a cryptographically verified session cookie
  // (No unauthenticated exemption on /api/admin/auth; login uses /api/auth/login)
  if (url.pathname.startsWith("/api/admin")) {
    const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const isValidSession = await verifyAdminSessionEdge(sessionCookie);

    if (!isValidSession) {
      const unauthResponse = NextResponse.json(
        { success: false, error: "Yêu cầu đăng nhập quản trị viên." },
        { status: 401 }
      );
      unauthResponse.headers.set(
        "X-Robots-Tag",
        "noindex, nofollow, noarchive, nosnippet"
      );
      return unauthResponse;
    }
  }

  let response: NextResponse;

  if (isAdminSubdomain) {
    // Root path '/' on admin.camcuhouse.online maps to '/admin'
    if (url.pathname === "/") {
      url.pathname = "/admin";
      response = NextResponse.rewrite(url, {
        request: { headers: requestHeaders },
      });
    } else if (
      !url.pathname.startsWith("/admin") &&
      !url.pathname.startsWith("/api") &&
      !url.pathname.startsWith("/_next")
    ) {
      url.pathname = `/admin${url.pathname}`;
      response = NextResponse.rewrite(url, {
        request: { headers: requestHeaders },
      });
    } else {
      response = NextResponse.next({
        request: { headers: requestHeaders },
      });
    }
  } else {
    // Public /studio is permanently redirected to admin.camcuhouse.online (never expose mock UI)
    if (url.pathname === "/studio" || url.pathname.startsWith("/studio/")) {
      return NextResponse.redirect(new URL("https://admin.camcuhouse.online"), 301);
    }

    // In production on main domain, redirect /admin directly to https://admin.camcuhouse.online
    const isMainProductionDomain =
      host.includes("camcuhouse.online") && !isAdminSubdomain;

    if (
      isMainProductionDomain &&
      (url.pathname === "/admin" || url.pathname.startsWith("/admin/"))
    ) {
      const redirectUrl = new URL("https://admin.camcuhouse.online");
      const subpath = url.pathname.replace(/^\/admin/, "");
      if (subpath && subpath !== "/") {
        redirectUrl.pathname = subpath;
      }
      return NextResponse.redirect(redirectUrl, 307);
    }

    // Skip i18n and redirect rule lookup for API routes and admin paths
    if (url.pathname.startsWith("/api") || url.pathname.startsWith("/admin")) {
      response = NextResponse.next({
        request: { headers: requestHeaders },
      });
    } else {
      // Check DB RedirectRule table (cached 60s in memory via Edge-safe API fetch)
      if (!request.headers.get("x-internal-redirect-check")) {
        const rules = await getActiveRedirectRules(request);
        const normalizedPath =
          url.pathname.length > 1 && url.pathname.endsWith("/")
            ? url.pathname.slice(0, -1)
            : url.pathname;
        const matchedRule = rules.find((r) => r.sourcePath === normalizedPath);
        if (matchedRule && matchedRule.targetPath !== normalizedPath) {
          const destUrl = matchedRule.targetPath.startsWith("http")
            ? new URL(matchedRule.targetPath)
            : new URL(matchedRule.targetPath, request.url);
          // Non-blocking hit counter
          fetch(new URL("/api/redirects/active", request.url), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: matchedRule.id }),
          }).catch(() => {});
          return NextResponse.redirect(
            destUrl,
            matchedRule.statusCode === 302 ? 302 : 301
          );
        }
      }

      // 1. Handle /en Subpath Routing (or preserve internal rewrite hop)
      const isEnSubpath = url.pathname === "/en" || url.pathname.startsWith("/en/");
      if (isInternalEnRewrite) {
        response = NextResponse.next({
          request: { headers: requestHeaders },
        });
        response.cookies.set("NEXT_LOCALE", "en", {
          path: "/",
          maxAge: 31536000,
          sameSite: "lax",
        });
        response.cookies.set("camcu_locale", "en", {
          path: "/",
          maxAge: 31536000,
          sameSite: "lax",
        });
      } else if (isEnSubpath) {
        const rawSubpath = url.pathname.replace(/^\/en/, "") || "/";
        const subpath =
          rawSubpath.length > 1 && rawSubpath.endsWith("/")
            ? rawSubpath.slice(0, -1)
            : rawSubpath;
        const enToViTargetMap: Record<string, string> = {
          "/": "/",
          "": "/",
          "/about": "/gioi-thieu",
          "/space": "/khong-gian",
          "/menu": "/thuc-don",
          "/reviews": "/khach-hang",
          "/news": "/tin-tuc",
          "/events": "/su-kien",
          "/contact": "/lien-he",
          "/search": "/tim-kiem",
          "/checkout": "/thanh-toan",
          "/account": "/tai-khoan",
        };

        let targetPath = enToViTargetMap[subpath] || subpath;
        if (subpath.startsWith("/news/")) {
          targetPath = `/tin-tuc${subpath.slice(5)}`;
        } else if (subpath.startsWith("/menu/")) {
          targetPath = `/thuc-don${subpath.slice(5)}`;
        } else if (subpath.startsWith("/phap-ly/")) {
          targetPath = subpath;
        } else if (subpath.startsWith("/p/")) {
          targetPath = subpath;
        }
        const originalPathname = url.pathname;
        url.pathname = targetPath;
        if (rawHost) {
          url.host = rawHost;
        }

        requestHeaders.set("x-locale", "en");
        requestHeaders.set("x-pathname", originalPathname);
        if (sessionSecret) {
          requestHeaders.set("x-camcu-rw-token", sessionSecret);
        }

        response = NextResponse.rewrite(url, {
          request: { headers: requestHeaders },
        });
        response.cookies.set("NEXT_LOCALE", "en", {
          path: "/",
          maxAge: 31536000,
          sameSite: "lax",
        });
        response.cookies.set("camcu_locale", "en", {
          path: "/",
          maxAge: 31536000,
          sameSite: "lax",
        });
      } else {
        // 2. First-time foreign visitor auto-detection via Accept-Language (when no cookie is set on root '/')
        const localeCookie =
          request.cookies.get("NEXT_LOCALE")?.value ||
          request.cookies.get("camcu_locale")?.value ||
          request.cookies.get("camcu_language")?.value;

        if (!localeCookie && url.pathname === "/") {
          const acceptLang = (request.headers.get("accept-language") || "").toLowerCase();
          const enIndex = acceptLang.indexOf("en");
          const viIndex = acceptLang.indexOf("vi");
          const prefersEnglish = enIndex !== -1 && (viIndex === -1 || enIndex < viIndex);

          if (prefersEnglish) {
            const redirectUrl = new URL("/en", request.url);
            redirectUrl.search = request.nextUrl.search;
            const foreignRedirect = NextResponse.redirect(redirectUrl, 307);
            foreignRedirect.cookies.set("NEXT_LOCALE", "en", {
              path: "/",
              maxAge: 31536000,
              sameSite: "lax",
            });
            foreignRedirect.cookies.set("camcu_locale", "en", {
              path: "/",
              maxAge: 31536000,
              sameSite: "lax",
            });
            return foreignRedirect;
          }
        }

        // Default Vietnamese Storefront
        requestHeaders.set("x-locale", "vi");
        response = NextResponse.next({
          request: { headers: requestHeaders },
        });
      }
    }
  }

  // Security check 2: Protected admin sub-paths require verified session cookie
  const protectedAdminPaths = [
    "/admin/integrations",
    "/admin/analytics",
    "/admin/search-console",
  ];

  const isProtectedPath = protectedAdminPaths.some((p) =>
    url.pathname.startsWith(p)
  );

  if (isProtectedPath) {
    const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const isValidSession = await verifyAdminSessionEdge(sessionCookie);

    if (!isValidSession) {
      const loginUrl = new URL("/admin", request.url);
      loginUrl.searchParams.set("from", url.pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // Admin and API security headers: strictly prevent indexing of admin area
  if (
    isAdminSubdomain ||
    url.pathname.startsWith("/admin") ||
    url.pathname.startsWith("/api/admin")
  ) {
    response.headers.set(
      "X-Robots-Tag",
      "noindex, nofollow, noarchive, nosnippet"
    );
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for static files:
     * - _next/static, _next/image, favicon.ico, images, fonts
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ttf|woff|woff2)$).*)",
  ],
};
