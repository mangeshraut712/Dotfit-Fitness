import { expect, test } from "@playwright/test";

test("BMI category stays inside the viewport at double text size", async ({ page }) => {
  await page.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1"
    ? route.continue() : route.abort());
  await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
  await page.getByLabel("Weight (kg)").fill("75");
  await page.getByLabel("Height (cm)").fill("170");
  await page.getByLabel("Height (cm)").press("Enter");
  const label = page.locator(".items-end").getByText("Overweight", { exact: true });
  await expect(label).toBeVisible();
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 568 });
    await expect.poll(() => label.evaluate(el => {
      const bounds = el.getBoundingClientRect();
      return bounds.left >= 0 && bounds.right <= window.innerWidth && el.scrollWidth <= el.clientWidth + 1;
    })).toBe(true);
  }
});
