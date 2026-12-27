import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/*", (route) =>
    new URL(route.request().url()).hostname === "127.0.0.1"
      ? route.continue()
      : route.abort(),
  );
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
});

test("comparison cells disclose benefits without relying on icons", async ({ page }) => {
  const plans = page.locator("table").filter({ hasText: "Nutrition Consultation" });
  const nutrition = plans.getByRole("row").filter({ hasText: "Nutrition Consultation" });
  await expect(nutrition.getByRole("cell", { name: "Not included", exact: true })).toHaveCount(1);
  await expect(nutrition.getByRole("cell", { name: "Included", exact: true })).toHaveCount(3);
  await expect(plans.getByRole("cell", { name: /2 free/i })).toHaveCount(1);
  await expect(plans.getByRole("rowheader")).toHaveCount(10);
});

for (const name of [/Weekly Schedule/i, /Plan Comparison/i]) {
  test(`keyboard users can scroll ${name}`, async ({ page }) => {
    const region = page.getByRole("region", { name });
    await expect(region).toHaveCount(1);
    const table = region.getByRole("table", { name });
    await expect(table.getByRole("rowheader").first()).toBeVisible();
    await region.focus();
    await expect(region).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => region.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    for (let i = 0; i < 10; i++) await page.keyboard.press("ArrowRight");
    const remaining = await region.evaluate((el) => el.scrollWidth - el.scrollLeft - el.clientWidth);
    expect(remaining).toBeLessThanOrEqual(1);
    for (let i = 0; i < 10; i++) await page.keyboard.press("ArrowLeft");
    await expect.poll(() => region.evaluate((el) => el.scrollLeft)).toBe(0);
  });
}
