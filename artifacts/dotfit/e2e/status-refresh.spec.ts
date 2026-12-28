import { expect, test } from "@playwright/test";

test("an older refresh cannot undo a saved lead status", async ({page, baseURL}) => {
  const origin = new URL(baseURL!).origin;
  const lead = {
    id: 1, name: "Sample", email: "lead@example.com", phone: "9000000000",
    plan: "1 Month", createdAt: "2026-01-01T12:00:00Z", status: "New",
  };
  let reads = 0;
  let holdRefresh = false;
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname.endsWith("/api/contacts/1/status")) {
      return route.fulfill({json: {...lead, status: "Contacted"}});
    }
    if (!url.pathname.endsWith("/api/contacts")) return route.continue();
    const read = holdRefresh ? ++reads : 0;
    if (read === 1) await pending;
    return route.fulfill({json: [{...lead, status: read > 1 ? "Converted" : "New"}]});
  });
  await page.goto("/admin");
  await page.getByLabel("Admin password").fill("local-fixture");
  await page.getByRole("button", { name: "Unlock Dashboard" }).click();
  const status = page.getByRole("button", {name: /^Lead status is/});
  await expect(status).toHaveAccessibleName(/is New/);
  const refresh = page.getByRole("button", {name: "Refresh"});
  holdRefresh = true;
  await refresh.click();
  try {
    await expect.poll(() => reads).toBe(1);
    await status.press("Enter");
    await expect(status).toHaveAccessibleName(/is Contacted/);
    await expect(status).toBeEnabled();
  } finally {
    release();
  }
  await expect(refresh).toHaveCSS("pointer-events", "auto");
  await expect(status).toHaveAccessibleName(/is Contacted/, {timeout: 1500});
  await refresh.click();
  await expect(status).toHaveAccessibleName(/is Converted/);
});
