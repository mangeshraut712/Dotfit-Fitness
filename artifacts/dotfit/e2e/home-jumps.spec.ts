import { expect, test } from "@playwright/test";

for (const [name, target] of [
  ["View Plans", "#pricing h2"],
  ["Scroll to top", "#hero h1"],
  ["Start My Journey", "#contact h2"],
  ["Ask Our Trainers", "#contact h2"],
  ["Get Started", "#contact h2"],
]) {
  test(`keyboard navigation continues at the destination of ${name}`, async ({ page, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
    });
    await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
    await page.goto("/");
    if (name === "Scroll to top") await page.locator("#pricing").scrollIntoViewIfNeeded();
    await page.getByRole("button", { name: new RegExp("^" + name, "i") }).first().press("Enter", { timeout: 5000 });
    await expect(page.locator(target).first()).toBeFocused({ timeout: 2000 });
    await expect(page.locator(target).first()).toBeInViewport();
  });
}
