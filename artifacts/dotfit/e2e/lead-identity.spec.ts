import { expect, test } from "@playwright/test";

for (const width of [390, 1440]) {
  test(`status actions identify same-name leads at ${width}px`, async ({ page, baseURL }) => {
    await page.setViewportSize({ width, height: 900 });
    const origin = new URL(baseURL!).origin;
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
    });
    const leads = [17, 42].map(id => ({
      id, name: "Sam Lee", email: `sam${id}@example.org`, phone: "9000000000",
      status: "New", plan: "1 Month", createdAt: "2026-01-01T12:00:00Z",
    }));
    await page.route("**/api/contacts", route => route.fulfill({ json: leads }));
    await page.route("**/api/contacts/42/status", route =>
      route.fulfill({ json: { ...leads[1], status: "Contacted" } }));
    await page.goto("/admin");
    await page.getByLabel("Admin password").fill("local-fixture");
    await page.getByRole("button", { name: "Unlock Dashboard" }).click();
    const status = (id: number, value: string) =>
      page.getByRole("button", { name: new RegExp(`Lead status is ${value}.*Sam Lee.*#${id}\\b`) });
    await expect(page.getByRole("button", { name: /^Lead status is New/ })).toHaveCount(2);
    await expect(status(42, "New")).toHaveCount(1);
    await status(42, "New").press("Enter");
    await expect(status(42, "Contacted")).toHaveAttribute("aria-disabled", "false");
    await expect(status(17, "New")).toBeVisible();
  });
}
