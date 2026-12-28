import { expect, test } from "@playwright/test";

for (const width of [390, 1280]) {
  for (const moveAway of [false, true]) {
    test(`refresh removes the focused lead at ${width}, moved away=${moveAway}`, async ({ page, baseURL }) => {
      await page.setViewportSize({width, height: 720});
      const lead = {
        id: 1, name: "Sample", phone: "9000000000", email: "lead@example.com",
        plan: "1 Month", createdAt: "2026-01-01T12:00:00Z", status: "New",
      };
      let release!: () => void;
      const pending = new Promise<void>(resolve => { release = resolve; });
      let refresh = false;
      await page.route("**/*", async route => {
        const url = new URL(route.request().url());
        if (url.origin !== new URL(baseURL!).origin) return route.abort();
        if (!url.pathname.endsWith("/api/contacts")) return route.continue();
        if (refresh) await pending;
        return route.fulfill({json: [lead]});
      });
      await page.goto("/admin");
      await page.getByLabel("Admin password").fill("local-fixture");
      await page.getByRole("button", { name: "Unlock Dashboard" }).click();
      const filter = page.getByRole("button", {name: "New", exact: true});
      await filter.click();
      refresh = true;
      await page.getByRole("button", {name: "Refresh"}).click();
      const status = page.getByRole("button", {name: /^Lead status is/});
      await status.focus();
      await expect(status).toBeFocused();
      const search = page.getByPlaceholder(/Search by name/);
      if (moveAway) await search.focus();
      lead.status = "Contacted";
      release();
      await expect(page.getByText("No results match your filters")).toBeVisible();
      await expect(moveAway ? search : filter).toBeFocused({timeout: 1500});
    });
  }
}
