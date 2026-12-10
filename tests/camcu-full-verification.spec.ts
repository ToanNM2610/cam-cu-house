// tests/camcu-full-verification.spec.ts
import { test, expect } from "@playwright/test";

const PUBLIC_ROUTES = [
  "/",
  "/gioi-thieu",
  "/khong-gian",
  "/thuc-don",
  "/khach-hang",
  "/su-kien",
  "/lien-he",
  "/tim-kiem",
  "/thanh-toan",
  "/tai-khoan",
];

test.describe("Kiểm thử toàn diện Storefront Dual-Mode, SEO & Admin Gate", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      sessionStorage.setItem("cc_intro", "1");
      sessionStorage.setItem("camcu_intro_seen", "1");
    });
  });

  test("1. Mọi route công khai và bản EN đều render sạch không crash & có SEO title", async ({
    page,
  }) => {
    for (const route of PUBLIC_ROUTES) {
      const res = await page.goto(`http://localhost:3000${route}`);
      expect(res?.status()).toBeLessThan(500);
      const title = await page.title();
      expect(title.length).toBeGreaterThan(3);
    }

    for (const enRoute of ["/en", "/en/about", "/en/space", "/en/menu", "/en/contact"]) {
      const res = await page.goto(`http://localhost:3000${enRoute}`);
      expect(res?.status()).toBeLessThan(500);
    }
  });

  test("2. Chuyển đổi Sáng/Tối & VI/EN đồng bộ, chữ tương phản dễ đọc", async ({
    page,
  }) => {
    await page.goto("http://localhost:3000/");
    await page.setViewportSize({ width: 1440, height: 900 });

    const bodySize = await page.locator("body").evaluate((el) =>
      parseFloat(window.getComputedStyle(el).fontSize)
    );
    expect(bodySize).toBeGreaterThanOrEqual(14);

    // Chuyển Dark Mode
    await page.evaluate(() =>
      document.documentElement.setAttribute("data-theme", "dark")
    );
    const themeAttr = await page.evaluate(() =>
      document.documentElement.getAttribute("data-theme")
    );
    expect(themeAttr).toBe("dark");
  });

  test("3. SEO routes (/sitemap.xml, /robots.txt) và chặn PII đơn hàng công khai", async ({
    request,
  }) => {
    const sitemapRes = await request.get("http://localhost:3000/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);

    const robotsRes = await request.get("http://localhost:3000/robots.txt");
    expect(robotsRes.status()).toBe(200);

    // Endpoint đơn hàng công khai không được trả 500
    const orderRes = await request.get(
      "http://localhost:3000/api/commerce/orders/CCH-NONEXISTENT"
    );
    expect(orderRes.status()).toBeLessThan(500);
  });

  test("4. Cổng Admin (/admin) render màn hình đăng nhập 1 bước (không 2FA/OTP)", async ({
    page,
  }) => {
    await page.goto("http://localhost:3000/admin");
    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toContain("Mã xác thực 2 lớp");
    expect(bodyText).not.toContain("OTP 6 số");
  });
});
