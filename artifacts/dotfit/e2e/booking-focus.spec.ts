import { expect, test } from "@playwright/test";

for (const width of [390, 1280]) {
  test(`keyboard plan selection continues at the contact form at ${width}px`, async ({ page, baseURL, browserName }) => {
    const origin = new URL(baseURL!).origin;
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
    });
    await page.setViewportSize({ width, height: 800 });
    await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
    await page.goto("/");
    const select = page.getByRole("heading", { name: "3 Months", exact: true }).locator("..")
      .getByRole("button", { name: "Select Plan" });
    await select.press("Enter");
    const contact = page.locator("#contact");
    await expect(contact.getByRole("combobox")).toContainText("3 Months");
    await expect(contact.locator("h2")).toBeFocused();
    await expect(contact.locator("h2")).toBeInViewport();
    const fullKeyboard = browserName === "webkit" && process.platform === "darwin";
    await page.keyboard.press(fullKeyboard ? "Alt+Tab" : "Tab");
    await expect(contact.getByLabel("Full Name")).toBeFocused();
  });
}
