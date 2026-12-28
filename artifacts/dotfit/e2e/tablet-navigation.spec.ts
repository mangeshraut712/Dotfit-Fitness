import { expect, test } from "@playwright/test";

test("the full navigation row fits when the tablet menu appears", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
  });
  await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  const trial = nav.getByRole("button", { name: "Free Trial" });
  await expect(trial).toBeInViewport({ ratio: 1 });
  await trial.click({ trial: true });
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(trial).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 767, height: 1024 });
  await expect(nav.getByRole("button", { name: "Open menu" })).toBeInViewport();
});
