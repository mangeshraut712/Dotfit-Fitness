import { expect, test } from "@playwright/test";

for (const path of ["/", "/guide", "/unknown-page"]) {
  test(`skip link moves keyboard focus past navigation on ${path}`, async ({ page }) => {
    await page.route("**/*", route =>
      new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort(),
    );
    await page.goto(path);
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();
  });
}
