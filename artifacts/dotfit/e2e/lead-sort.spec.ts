import { expect, test } from "@playwright/test";

test("lead table exposes the active sort column and direction in row order", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const origin = new URL(baseURL!).origin;
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
  });
  const common = { phone: "9000000000", plan: "3 Months", status: "New" };
  await page.route("**/api/contacts", route => route.fulfill({ json: [
    { ...common, id: 1, name: "Ada", email: "ada@example.org", createdAt: "2026-01-01T12:00:00Z" },
    { ...common, id: 2, name: "Zoe", email: "zoe@example.org", createdAt: "2026-02-01T12:00:00Z" },
  ] }));
  await page.goto("/admin");
  await page.getByLabel("Admin password").fill("local-fixture");
  await page.getByRole("button", { name: "Unlock Dashboard" }).click();

  const table = page.getByRole("table");
  const active = table.locator("th[aria-sort]");
  const first = table.locator("tbody tr").first();
  await expect(first).toContainText("Zoe");
  await expect(active).toHaveAttribute("aria-sort", "descending");
  await expect(active).toHaveText(/submitted/i);

  const name = table.getByRole("button", { name: "name", exact: true });
  await name.press("Enter");
  await expect(first).toContainText("Ada");
  await expect(active).toHaveText(/name/i);
  await expect(active).toHaveAttribute("aria-sort", "ascending");
  await name.press("Space");
  await expect(first).toContainText("Zoe");
  await expect(active).toHaveAttribute("aria-sort", "descending");
  await expect(name).toBeFocused();
});
