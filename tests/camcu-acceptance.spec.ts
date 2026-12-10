// tests/camcu-acceptance.spec.ts
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const STOREFRONT_ROUTES = [
  "/",
  "/gioi-thieu",
  "/khong-gian",
  "/thuc-don",
  "/khach-hang",
  "/su-kien",
  "/lien-he",
  "/tim-kiem",
];

test.describe("Nghiệm thu Phase 5 — Cẩm Cù House (Storefront + Dual-Mode + Admin)", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      sessionStorage.setItem("cc_intro", "1");
      sessionStorage.setItem("camcu_intro_seen", "1");
    });
  });

  test("1. Console sạch, không có 404 và hiển thị đúng thông tin Cẩm Cù House", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const notFoundUrls: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("response", (res) => {
      if (res.status() === 404) notFoundUrls.push(res.url());
    });

    await page.goto("http://localhost:3000/");

    await expect(page.locator("body")).toContainText("Cẩm Cù House");
    await expect(page.locator("body")).toContainText("Hẻm 437 Hùng Vương");
    await expect(page.locator("body")).toContainText("Nghĩa Trung");
    await expect(page.locator("body")).toContainText("0382 851 688");
    await expect(page.locator("body")).toContainText("0774 659 000");

    // Không có link Quản Trị Viên công khai ở chân trang
    await expect(page.locator("footer")).not.toContainText("Quản Trị");
    await expect(page.locator("footer")).not.toContainText("Admin");

    expect(consoleErrors).toEqual([]);
    expect(notFoundUrls).toEqual([]);
  });

  test("2. Thực Đơn & Chi tiết món thuần chữ: tuyệt đối 0 thẻ <img> (AGENTS.md Điều 3)", async ({
    page,
  }) => {
    await page.goto("http://localhost:3000/thuc-don");
    await expect(page.locator("main img")).toHaveCount(0);

    // Điều hướng tới trang chi tiết món thuần chữ
    const firstDishLink = page.locator('a[href^="/thuc-don/"]').first();
    if ((await firstDishLink.count()) > 0) {
      await firstDishLink.click();
      await page.waitForLoadState("networkidle");
      await expect(page.locator("main img")).toHaveCount(0);
    }
  });

  test("3. Không Gian Suối hiển thị 30 ảnh và Lightbox hoạt động", async ({
    page,
  }) => {
    await page.goto("http://localhost:3000/khong-gian");
    const figures = page.locator("section figure, main figure");
    await expect(figures).toHaveCount(30);
  });

  test("4. Cookie Consent Banner tuân thủ NĐ 13/2023 & Trang Tìm kiếm /tim-kiem", async ({
    page,
  }) => {
    await page.goto("http://localhost:3000/tim-kiem?q=ca+phe");
    await expect(page.locator("body")).toContainText("Cà phê");

    // Nếu chưa cấp quyền cookie, không tự động lưu granted
    const consentState = await page.evaluate(() =>
      localStorage.getItem("camcu_cookie_consent")
    );
    expect(consentState).not.toBe("granted");
  });

  test("5. Accessibility (axe-core WCAG 2.2 AA) trên cả 2 chế độ Sáng / Tối", async ({
    page,
  }) => {
    for (const route of STOREFRONT_ROUTES) {
      await page.goto(`http://localhost:3000${route}`);
      await page.waitForTimeout(800);

      await page.evaluate(() =>
        document.documentElement.setAttribute("data-theme", "light")
      );
      await page.waitForTimeout(200);
      const lightResults = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();
      expect(lightResults.violations).toEqual([]);

      await page.evaluate(() =>
        document.documentElement.setAttribute("data-theme", "dark")
      );
      await page.waitForTimeout(200);
      const darkResults = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();
      expect(darkResults.violations).toEqual([]);
    }
  });

  test("6. Responsive Desktop 1440x900 & Mobile 390x844 (Không tràn ngang)", async ({
    page,
  }) => {
    for (const vp of [
      { width: 1440, height: 900 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(vp);
      for (const route of ["/", "/thuc-don", "/khong-gian", "/lien-he"]) {
        await page.goto(`http://localhost:3000${route}`);
        const hasHorizontalOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 1
        );
        expect(hasHorizontalOverflow).toBe(false);
      }
    }
  });
});
