import { expect, test } from "@playwright/test";

test("lead search matches formatted phone numbers and preserves text filters", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const common = { plan: "1 Month", createdAt: "2026-01-01T12:00:00Z", status: "New" };
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
  });
  await page.route("**/api/contacts", route => route.fulfill({ json: [
    { ...common, id: 1, name: "Sample North", email: "north@example.org", phone: "+1 (202) 555-0101" },
    { ...common, id: 2, name: "Sample South", email: "south@example.org", phone: "2025550102" },
  ] }));
  await page.goto("/admin");
  await page.getByLabel("Admin password").fill("local-fixture");
  await page.getByRole("button", { name: "Unlock Dashboard" }).click();
  const search = page.getByRole("textbox", { name: "Search leads" });
  const north = page.getByText("Sample North", { exact: true }).filter({ visible: true });
  const south = page.getByText("Sample South", { exact: true }).filter({ visible: true });
  await expect(north).toBeVisible();
  for (const [query, first, second] of [
    ["2025550101", 1, 0],
    ["+1 202.555.0101", 1, 0],
    ["(202) 555-0102", 0, 1],
    ["555-01", 1, 1],
    ["+1", 1, 0],
    ["1 Year", 0, 0],
    ["x0101", 0, 0],
    ["()", 0, 0],
    ["1 Month", 1, 1],
    ["  SOUTH@example.org ", 0, 1],
  ] as const) {
    await search.fill(query);
    expect.soft([await north.count(), await south.count()], query).toEqual([first, second]);
  }
});
