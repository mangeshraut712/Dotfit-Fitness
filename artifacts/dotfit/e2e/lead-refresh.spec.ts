import { expect, test } from "@playwright/test";

test("a second Enter keeps the pending lead refresh and its result", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const lead = {
    id: 1, name: "Example", phone: "9000000000", email: "lead@example.org",
    createdAt: "2026-01-01T12:00:00Z", plan: "1 Month", status: "New",
  };
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  let refreshing = false;
  let reads = 0;
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (!url.pathname.endsWith("/api/contacts")) return route.continue();
    if (!refreshing) return route.fulfill({ json: [lead] });
    const first = ++reads === 1;
    await pending;
    return route.fulfill({ json: [{ ...lead, status: first ? "Converted" : "Contacted" }] });
  });

  await page.goto("/admin");
  await page.getByLabel("Admin password").fill("local-fixture");
  await page.getByRole("button", { name: "Unlock Dashboard" }).click();
  await expect(page.getByRole("button", { name: /^Lead status is New/ })).toBeVisible();
  const refresh = page.getByRole("button", { name: "Refresh" });
  refreshing = true;
  await refresh.press("Enter");
  await expect.poll(() => reads).toBe(1);
  await page.keyboard.press("Enter");
  release();
  await expect(page.getByRole("button", { name: /^Lead status is Converted/ })).toBeVisible();
  expect(reads).toBe(1);
  await expect(refresh).toBeFocused();
  await refresh.press("Enter");
  await expect(page.getByRole("button", { name: /^Lead status is Contacted/ })).toBeVisible();
});

test("a refresh cannot hide a plan filter that is still restricting exports", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const lead = {
    id: 1, name: "Example", phone: "9000000000", email: "lead@example.org",
    createdAt: "2026-01-01T12:00:00Z", plan: "1 Month", status: "New",
  };
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (!url.pathname.endsWith("/api/contacts")) return route.continue();
    return route.fulfill({ json: [lead] });
  });

  await page.goto("/admin");
  await page.getByLabel("Admin password").fill("local-fixture");
  await page.getByRole("button", { name: "Unlock Dashboard" }).click();
  const monthly = page.getByRole("button", { name: "1 Month", exact: true });
  await monthly.click();
  lead.plan = "1 Year";
  await page.getByRole("button", { name: "Refresh" }).click();
  await expect(page.getByText("No results match your filters")).toBeVisible();
  const csv = page.getByRole("button", { name: "Export CSV" });
  await expect(csv).toBeDisabled();
  await expect(monthly).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "1 Year", exact: true }).click();
  await expect(monthly).toHaveCount(0);
  await expect(csv).toBeEnabled();
});
