import { expect, test } from "@playwright/test";

for (const width of [390, 1280]) {
  for (const filtered of [false, true]) {
    test(`keyboard status keeps a focus target at ${width}, filtered=${filtered}`, async ({page, baseURL}) => {
      await page.setViewportSize({width, height: 720});
      const lead = {
        id: 1, name: "Example", phone: "9000000000", email: "lead@example.com",
        createdAt: "2026-01-01T12:00:00Z", plan: "1 Month", status: "New",
      };
      const origin = new URL(baseURL!).origin;
      let requests = 0;
      let release!: () => void;
      const pending = new Promise<void>(resolve => { release = resolve; });
      await page.route("**/*", async route => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) return route.abort();
        if (url.pathname.endsWith("/api/contacts")) return route.fulfill({json: [lead]});
        if (!url.pathname.endsWith("/api/contacts/1/status")) return route.continue();
        requests++;
        await pending;
        if (requests === 1) return route.fulfill({status: 503});
        return route.fulfill({json: {...lead, status: "Contacted"}});
      });
      await page.goto("/admin");
      await page.getByLabel("Admin password").fill("local-fixture");
      await page.getByRole("button", { name: "Unlock Dashboard" }).click();
      const filter = page.getByRole("button", { name: "New", exact: true });
      if (filtered) await filter.click();
      const status = page.getByRole("button", { name: /^Lead status is/ });
      await status.press("Enter");
      try {
        await expect.poll(() => requests).toBe(1);
        await expect(filtered ? filter : status).toBeFocused({timeout: 1500});
        if (!filtered) {
          await expect(status).toBeDisabled();
          await page.keyboard.press("Enter");
          await page.keyboard.press("Space");
        }
      } finally {
        release();
      }
      const alert = page.getByRole("alert").filter({hasText: "Status change unconfirmed"});
      await expect(alert).toBeVisible({timeout: 2000});
      await expect(status).toHaveAccessibleName(/is New/);
      expect(requests).toBe(1);
      if (filtered) await page.getByRole("button", {name: "All", exact: true}).first().click();
      await status.press("Enter");
      await expect(alert).toHaveCount(0);
      await expect(status).toBeEnabled();
      await expect(status).toHaveAccessibleName(/is Contacted/);
      await expect(status).toBeFocused();
      expect(requests).toBe(2);
    });
  }
}
