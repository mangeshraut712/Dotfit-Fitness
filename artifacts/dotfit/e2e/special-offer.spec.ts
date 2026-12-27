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

for (const panel of ["menu", "coach"] as const) {
  test(`Escape preserves focus when the timed offer meets the ${panel}`, async ({ page, baseURL }) => {
    const origin = new URL(baseURL ?? "http://localhost:5173").origin;
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.clock.install();
    await page.goto("/");
    const menu = panel === "menu";
    await page.getByRole("button", { name: menu ? "Open menu" : "Open AI Fitness Coach" }).press("Enter");
    const underneath = page.getByRole("dialog", { name: menu ? "Mobile navigation menu" : "Dotfit AI Coach" });
    const target = menu
      ? underneath.getByRole("button", { name: "Go to About section" })
      : underneath.getByRole("textbox");
    await target.focus();
    await expect(target).toBeFocused();
    await page.clock.fastForward(21_000);
    const offer = page.getByRole("dialog", { name: /Your First Session Is Free/i });
    const toggle = page.locator(menu ? '[aria-controls="mobile-menu"]' : '[aria-controls="dotfit-coach-panel"]');
    // Native mobile navigation pauses the offer countdown until the menu closes.
    if (menu && await page.locator("dialog#mobile-menu").count()) {
      await expect(offer).toHaveCount(0);
      await expect(target).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(toggle).toBeFocused();
      await page.clock.fastForward(21_000);
      await expect(offer.getByRole("button", { name: "Close special offer" })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(offer).toHaveCount(0);
      await expect(toggle).toBeFocused();
      return;
    }
    await expect(offer.getByRole("button", { name: "Close special offer" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(offer).toHaveCount(0);
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(target).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
}
