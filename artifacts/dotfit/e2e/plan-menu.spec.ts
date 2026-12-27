import { expect, test } from "@playwright/test";

test("the contact plan menu fits a short screen and reaches both ends", async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
  await page.route("**/*", (route) =>
    new URL(route.request().url()).hostname === "127.0.0.1"
      ? route.continue()
      : route.abort(),
  );
  await page.goto("/");
  const plan = page.locator("#contact").getByRole("combobox");
  for (const name of ["General Inquiry", "Free Trial"]) {
    await plan.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
    await plan.click();
    await expect(page.getByRole("listbox")).toBeInViewport({ ratio: 1 });
    await page.getByRole("option", { name }).click();
    await expect(plan).toContainText(name);
  }
});

test("scrolling the plan list with End retains keyboard focus under a stationary pointer", async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
  await page.route("**/*", (route) =>
    new URL(route.request().url()).hostname === "127.0.0.1"
      ? route.continue()
      : route.abort(),
  );
  await page.goto("/");
  const plan = page.locator("#contact").getByRole("combobox");
  await plan.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
  await plan.click();
  const middle = page.getByRole("option", { name: "3 Months" });
  await middle.hover();
  const at = await middle.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return { clientX: Math.floor(rect.x + rect.width / 2), clientY: Math.floor(rect.y + rect.height / 2) };
  });
  await middle.dispatchEvent("pointermove", { pointerType: "mouse", ...at });
  await page.keyboard.press("End");
  const last = page.getByRole("option", { name: "General Inquiry" });
  await expect(last).toBeInViewport({ ratio: 1 });
  await page.evaluate(() => new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  ));
  // WebKit can emit another move at the same coordinates as the list scrolls.
  const next = page.getByRole("option", { name: "6 Months" });
  await next.dispatchEvent("pointermove", { pointerType: "mouse", ...at });
  await expect(last).toBeFocused();
  await next.hover();
  await expect(next).toBeFocused();
  await page.keyboard.press("End");
  await expect(last).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(plan).toContainText("General Inquiry");
});
