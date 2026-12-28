import { expect, test } from "@playwright/test";

test("mobile lead cards keep the status action and contact details in view", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const origin = new URL(baseURL!).origin;
  const name = "AlexandriaMontgomerySutherland";
  const email = "alexandria.montgomery.training@example.com";
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
  });
  await page.route("**/api/contacts", route => route.fulfill({ json: [{
    id: 1, name, email, phone: "9000000000", plan: "3 Months",
    createdAt: "2026-01-01T12:00:00Z", status: "Contacted",
  }] }));
  await page.goto("/admin");
  await page.getByLabel("Admin password").fill("local-fixture");
  await page.getByRole("button", { name: "Unlock Dashboard" }).click();
  const status = page.getByRole("button", { name: /Lead status is Contacted/ });
  const address = page.getByRole("link", { name: email });
  await expect(status).toBeVisible();
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  expect.soft(await status.evaluate(el => el.getBoundingClientRect().right)).toBeLessThanOrEqual(320);
  await status.scrollIntoViewIfNeeded();
  await expect.soft(status).toBeInViewport({ ratio: 0.99, timeout: 2000 });
  expect.soft(await address.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
});
