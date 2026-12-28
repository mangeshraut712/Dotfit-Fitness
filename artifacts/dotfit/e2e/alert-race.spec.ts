import { expect, test } from "@playwright/test";

test("a refresh clears earlier warnings but preserves failures that arrive during the read", async ({page, baseURL}) => {
  const leads = [1, 2].map(id => ({
    id, name: "Lead " + id, email: id + "@example.org", phone: "900000000" + id,
    plan: "1 Month", createdAt: "2026-01-01T12:00:00Z", status: "New",
  }));
  let hold = false, reads = 0;
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.origin !== new URL(baseURL!).origin) return route.abort();
    if (url.pathname.endsWith("/status")) return route.fulfill({status: 503});
    if (!url.pathname.endsWith("/api/contacts")) return route.continue();
    if (hold && ++reads === 1) await pending;
    return route.fulfill({json: leads});
  });
  await page.goto("/admin");
  await page.getByLabel("Admin password").fill("local-fixture");
  await page.getByRole("button", {name: "Unlock Dashboard"}).click();
  const rows = page.getByRole("button", {name: /^Lead status is/});
  const alerts = page.getByRole("alert").filter({hasText: "Status change unconfirmed"});
  const refresh = page.getByRole("button", {name: "Refresh"});
  await rows.first().click();
  await expect(alerts).toHaveCount(1);
  hold = true;
  await refresh.click();
  try {
    await expect.poll(() => reads).toBe(1);
    await rows.last().click();
    await expect(alerts).toHaveCount(2);
  } finally {
    release();
  }
  await expect(alerts).toHaveCount(1);
  await refresh.click();
  await expect(alerts).toHaveCount(0);
});
