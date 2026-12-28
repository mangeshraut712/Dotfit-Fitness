import { expect, test } from "@playwright/test";

test.use({ timezoneId: "Asia/Kolkata" });

test("Today rolls over when the refreshed lead list is unchanged", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
  });
  await page.route("**/api/contacts", route => route.fulfill({ json: [{
    id: 1, name: "Sample", email: "sample@example.org", phone: "9000000000",
    plan: "1 Month", createdAt: "2026-01-31T18:20:00Z", status: "New",
  }] }));
  // Cross midnight in Pune without crossing a UTC date boundary.
  await page.clock.setFixedTime(new Date("2026-01-31T18:29:00Z"));
  await page.goto("/admin");
  await page.getByLabel("Admin password").fill("local-fixture");
  await page.getByRole("button", { name: "Unlock Dashboard" }).click();
  const today = page.getByText("Today", { exact: true }).locator("../..");
  await expect(today).toHaveText(/Today\s*1$/);
  await page.clock.setFixedTime(new Date("2026-01-31T18:31:00Z"));
  const response = page.waitForResponse("**/api/contacts");
  await page.getByRole("button", { name: "Refresh" }).click();
  await response;
  await expect(today).toHaveText(/Today\s*0$/, { timeout: 2000 });
  await expect(page.getByRole("table")).toContainText("Sample");
});
