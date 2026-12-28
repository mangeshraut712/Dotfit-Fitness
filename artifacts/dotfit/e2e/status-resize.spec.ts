import { test, expect } from "@playwright/test";

for (const width of [767, 768]) {
  test(`keyboard status follows the same lead across layout change at ${width}`, async ({ page, baseURL }) => {
    await page.setViewportSize({ width, height: 720 });
    const leads = [1, 2].map(id => ({
      id, name: "Sample " + id, email: id + "@example.org", phone: "9000000000",
      plan: "1 Month", createdAt: "2026-01-01T12:00:00Z", status: "New",
    }));
    let release!: () => void;
    const pending = new Promise<void>(resolve => { release = resolve; });
    let writes = 0;
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== new URL(baseURL!).origin) return route.abort();
      if (url.pathname.endsWith("/api/contacts")) return route.fulfill({ json: leads });
      if (url.pathname.endsWith("/status")) {
        ++writes;
        await pending;
        return route.fulfill({ status: 503 });
      }
      return route.continue();
    });
    await page.goto("/admin");
    await page.getByLabel("Admin password").fill("local-fixture");
    await page.getByRole("button", { name: "Unlock Dashboard" }).click();
    const status = page.getByRole("button", { name: /^Lead status is/ }).nth(1);
    await status.press("Enter");
    try {
      await expect.poll(() => writes).toBe(1);
      await expect(status).toBeFocused();
      await page.setViewportSize({ width: 1535 - width, height: 720 });
      await expect(status).toHaveAccessibleName(/is Contacted/);
      await expect(status).toBeFocused({timeout: 1500});
    } finally {
      release();
    }
    await expect(status).toHaveAccessibleName(/is New/);
    await expect(status).toBeFocused();
    expect(writes).toBe(1);

    // Moving away intentionally must not leave a pending focus handoff.
    const refresh = page.getByRole("button", { name: "Refresh" });
    await refresh.focus();
    await page.setViewportSize({ width, height: 720 });
    await expect(refresh).toBeFocused();
    await status.focus();
    await status.blur();
    await page.setViewportSize({ width: 1535 - width, height: 720 });
    await expect(status).not.toBeFocused();
  });
}
