import { expect, test } from "@playwright/test";

test("a keyboard calculation brings the result into the visible page", async ({ page }) => {
  await page.route("**/*", (route) =>
    new URL(route.request().url()).hostname === "127.0.0.1"
      ? route.continue()
      : route.abort(),
  );
  await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto("/");
  await page.getByLabel("Weight (kg)").fill("75");
  const height = page.getByLabel("Height (cm)");
  await height.fill("170");
  await height.click();
  await height.press("Enter");
  const result = page.getByRole("heading", { name: /^BMI result: 26\b/ });
  await expect(result).toBeFocused();
  await expect(result).toBeInViewport({ ratio: 1 });
  await expect.poll(() => result.evaluate((el) =>
    el.getBoundingClientRect().top >= document.querySelector("nav")!.getBoundingClientRect().bottom,
  )).toBe(true);
  await height.fill("171");
  await expect(result).toHaveCount(0);
  await expect(height).toBeFocused();

  await page.setViewportSize({ width: 667, height: 320 });
  await height.fill("170");
  const age = page.locator("#bmi-age");
  await age.fill("25");
  await age.press("Enter");
  await expect(result).toBeFocused();
  await expect(result).toBeInViewport({ ratio: 1 });
});
