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

test("enlarged text keeps tablet navigation reachable and restores the full row when it fits", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
  });
  await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  const trial = nav.getByRole("button", { name: "Free Trial" });
  await expect(trial).toBeInViewport();
  await page.evaluate(() => { document.documentElement.style.fontSize = "24px"; });
  const trigger = nav.getByRole("button", { name: "Open menu" });
  await expect(trigger).toBeInViewport({ ratio: 1, timeout: 2000 });
  await expect(trial).toBeInViewport({ ratio: 1 });
  await trial.click({ trial: true });
  await trigger.press("Enter");
  const menu = page.getByRole("dialog", { name: "Mobile navigation menu" });
  await expect(menu.getByRole("button", { name: "Go to Contact section" })).toBeVisible();
  await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
  await expect(menu).toBeHidden();
  await expect(nav.getByRole("button", { name: "Go to top — Dotfit Fitness" })).toBeFocused();
  await expect(trial).toBeInViewport({ ratio: 1 });
});
