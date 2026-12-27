import { expect, test } from "@playwright/test";

test("the timed offer keeps its actions reachable on a short screen", async ({ page, baseURL }) => {
  const origin = new URL(baseURL ?? "http://localhost:5173").origin;
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
  });
  await page.setViewportSize({ width: 667, height: 375 });
  await page.clock.install();
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Open menu" });
  await menu.focus();
  await page.clock.fastForward(21_000);

  const offer = page.getByRole("dialog", { name: /Your First Session Is Free/i });
  const close = offer.getByRole("button", { name: "Close special offer" });
  await expect(close).toBeFocused();
  await expect(close).toBeInViewport();
  await page.keyboard.press("Tab");
  await expect(offer.getByRole("button", { name: "Book My Free Trial" })).toBeFocused();
  await page.keyboard.press("Tab");
  const dismiss = offer.getByRole("button", { name: "No thanks" });
  await expect(dismiss).toBeFocused();
  await expect(dismiss).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(offer).toHaveCount(0);
  await expect(menu).toBeFocused();
});
