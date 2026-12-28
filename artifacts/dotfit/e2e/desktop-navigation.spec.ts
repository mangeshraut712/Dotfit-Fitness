import { expect, test } from "@playwright/test";

test("desktop section buttons move keyboard focus into the selected section", async ({ page, browserName }) => {
  await page.route("**/*", (route) =>
    new URL(route.request().url()).hostname === "127.0.0.1"
      ? route.continue()
      : route.abort(),
  );
  await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
  await page.setViewportSize({ width: 1280, height: 480 });
  await page.goto("/");
  for (const name of ["Location", "About", "Classes", "Pricing", "Team", "Gallery", "FAQ"]) {
    const item = page.getByRole("menuitem", { name: `Navigate to ${name} section` });
    await item.press("Enter");
    const heading = page.locator(`#${name.toLowerCase()} h2`).first();
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();
    if (name === "Location") {
      await expect.poll(() => heading.evaluate((el) =>
        el.getBoundingClientRect().top >= document.querySelector("nav")!.getBoundingClientRect().bottom,
      )).toBe(true);
    }
  }
  const allControls = browserName === "webkit" && process.platform === "darwin";
  await page.keyboard.press(allControls ? "Alt+Tab" : "Tab");
  await expect(page.locator("#faq button").first()).toBeFocused();
});

test("the guide trial link starts keyboard navigation at the contact form", async ({ page, browserName }) => {
  await page.route("**/*", (route) =>
    new URL(route.request().url()).hostname === "127.0.0.1"
      ? route.continue()
      : route.abort(),
  );
  await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
  await page.goto("/guide");
  await page.getByRole("link", { name: "Start Free Trial", exact: true }).press("Enter");
  await expect(page.locator("#contact h2")).toBeFocused();
  await expect(page.locator("#contact").getByRole("combobox")).toContainText("Free Trial");
  const allControls = browserName === "webkit" && process.platform === "darwin";
  await page.keyboard.press(allControls ? "Alt+Tab" : "Tab");
  await expect(page.getByPlaceholder("Your Full Name")).toBeFocused();
});

test("the general Start Now link leaves the inquiry plan open", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await page.route("**/*", route =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
  );
  await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
  await page.goto("/guide");
  await page.getByRole("link", { name: "Start Now" }).click();
  await expect(page.locator("#contact").getByRole("combobox")).toContainText("Select a plan or inquiry");
});
