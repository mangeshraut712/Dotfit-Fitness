import { expect, test } from "@playwright/test";

for (const viewport of [{ width: 390, height: 844 }, { width: 1360, height: 800 }]) {
  test(`switching levels from deep in the guide shows the new introduction at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      return url.origin === new URL(page.url()).origin || route.request().isNavigationRequest()
        ? route.continue()
        : route.abort();
    });
    await page.goto("/guide");
    const title = page.locator("main h2").first();
    await expect(title).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    for (const level of [2, 1]) {
      await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
      const button = page.getByRole("button", { name: `Level ${level}`, exact: true });
      await expect(button).toBeInViewport();
      // A hidden phase row should move just far enough to clear the sticky bar.
      const top = await title.evaluate(el => el.previousElementSibling!.getBoundingClientRect().top);
      const barBottom = await button.evaluate(el => el.closest(".sticky")!.getBoundingClientRect().bottom);
      const target = await page.evaluate(() => window.scrollY) + Math.min(0, top - barBottom);
      if (level === 2) await button.click();
      else await button.press("Enter");
      await expect(button).toHaveAttribute("aria-pressed", "true");
      const scroll = await page.evaluate(() => ({
        y: window.scrollY, max: document.documentElement.scrollHeight - window.innerHeight,
      }));
      expect(Math.abs(scroll.y - Math.min(target, scroll.max))).toBeLessThanOrEqual(1);
      await expect(title).toBeInViewport({ ratio: 1 });
      expect((await title.boundingBox())!.y).toBeGreaterThan(await button.evaluate(el => el.getBoundingClientRect().bottom));
    }
  });
}
test("switching levels keeps a visible introduction in place under the pinned selector", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin === new URL(page.url()).origin || route.request().isNavigationRequest()
      ? route.continue()
      : route.abort();
  });
  await page.goto("/guide");
  const title = page.locator("main h2").first();
  await expect(title).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const offset = await page.locator(".training-guide").evaluate(el => {
    window.scrollBy({ top: el.getBoundingClientRect().bottom + 10, behavior: "instant" });
    return window.scrollY;
  });
  await expect(title).toBeInViewport({ ratio: 1 });
  const level = page.getByRole("button", { name: "Level 2", exact: true });
  await level.click();
  await expect(level).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => window.scrollY)).toBe(offset);
});
