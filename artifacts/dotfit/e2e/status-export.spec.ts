import { expect, test } from "@playwright/test";

for (const success of [false, true]) {
  test(`CSV waits for a status change to settle (success=${success})`, async ({ page, baseURL }) => {
    const lead = {
      id: 1, name: "Example", phone: "9000000000", email: "lead@example.com",
      createdAt: "2026-01-01T12:00:00Z", plan: "1 Month", status: "New",
    };
    let release!: () => void;
    const pending = new Promise<void>(resolve => { release = resolve; });
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== new URL(baseURL!).origin) return route.abort();
      if (url.pathname.endsWith("/api/contacts")) return route.fulfill({ json: [lead] });
      if (!url.pathname.endsWith("/api/contacts/1/status")) return route.continue();
      await pending;
      return success
        ? route.fulfill({ json: { ...lead, status: "Contacted" } })
        : route.fulfill({ status: 503 });
    });
    await page.goto("/admin");
    await page.getByLabel("Admin password").fill("local-fixture");
    await page.getByRole("button", { name: "Unlock Dashboard" }).click();
    const exportButton = page.getByRole("button", { name: /Export CSV/ });
    const status = page.getByRole("button", { name: /^Lead status is/ });
    await expect(exportButton).toBeEnabled();
    await status.click();
    try {
      await expect(status).toBeDisabled();
      await expect(exportButton).toBeDisabled({ timeout: 1500 });
    } finally {
      release();
    }
    await expect(status).toBeEnabled();
    await expect(exportButton).toBeEnabled();
    const downloaded = page.waitForEvent("download");
    await exportButton.click();
    const stream = await (await downloaded).createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(chunk);
    expect(Buffer.concat(chunks).toString()).toContain(success ? '"Contacted"' : '"New"');
  });
}
