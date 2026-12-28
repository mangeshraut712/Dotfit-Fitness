import { expect, test } from "@playwright/test";

for (const width of [390, 1280]) {
  test(`holding Enter across a completed save changes status once at ${width}`, async ({ page, baseURL }) => {
    await page.setViewportSize({ width, height: 720 });
    const lead = {
      id: 1, name: "Example", phone: "9000000000", email: "lead@example.com",
      createdAt: "2026-01-01T12:00:00Z", plan: "1 Month", status: "New",
    };
    const saves: string[] = [];
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.origin !== new URL(baseURL!).origin) return route.abort();
      if (url.pathname.endsWith("/api/contacts/1/status")) {
        lead.status = route.request().postDataJSON().status;
        saves.push(lead.status);
        return route.fulfill({ json: lead });
      }
      if (url.pathname.endsWith("/api/contacts")) return route.fulfill({ json: [lead] });
      return route.continue();
    });
    await page.goto("/admin");
    await page.getByLabel("Admin password").fill("local-fixture");
    await page.getByRole("button", { name: "Unlock Dashboard" }).click();
    const button = page.getByRole("button", { name: /^Lead status is/ });
    await button.focus();
    await page.keyboard.down("Enter");
    try {
      await expect.poll(() => saves.length).toBe(1);
      await expect(button).toBeEnabled();
      await expect(button).toHaveAccessibleName(/is Contacted/);
      await page.keyboard.down("Enter");
    } finally {
      await page.keyboard.up("Enter");
    }
    await expect(button).toBeEnabled();
    await expect(button).toHaveAccessibleName(/is Contacted/, { timeout: 1500 });
    await page.keyboard.press("Enter");
    await expect(button).toHaveAccessibleName(/is Converted/);
    await expect.poll(() => saves).toEqual(["Contacted", "Converted"]);
  });
}
