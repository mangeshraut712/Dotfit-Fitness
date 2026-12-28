import { expect, test } from "@playwright/test";

test("hours update at noon IST and after returning for the evening session", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
  });
  // Monday, 11:59:55 in Pune. The page opens shortly before the midday break.
  await page.clock.install({ time: new Date("2026-01-05T06:28:00Z") });
  await page.clock.pauseAt(new Date("2026-01-05T06:29:55Z"));
  await page.goto("/");
  await expect(page.getByText("Open Now", { exact: true }).first()).toBeAttached();
  await page.clock.fastForward(5000);
  await expect(page.getByText("Currently Closed", { exact: true }).first()).toBeAttached({ timeout: 2000 });
  await expect(page.getByText(/Midday break/).first()).toBeAttached();

  await page.clock.setSystemTime(new Date("2026-01-05T10:31:00Z"));
  await page.evaluate(() => window.dispatchEvent(new Event("pageshow")));
  await expect(page.getByText("Evening session · Closes 10 PM").first()).toBeAttached();
  await expect(page.getByText(/Open now · Mon/).first()).toBeAttached();

  await page.clock.setSystemTime(new Date("2026-01-05T16:31:00Z"));
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(page.getByText("Currently Closed", { exact: true }).first()).toBeAttached();
  await expect(page.getByText(/Opens tomorrow at 6 AM/).first()).toBeAttached();
});
