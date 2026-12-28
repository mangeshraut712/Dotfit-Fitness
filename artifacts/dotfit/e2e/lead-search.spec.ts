import { expect, test } from "@playwright/test";

test("clearing lead search returns the keyboard to the search field", async ({ page, baseURL, browserName }) => {
  const origin = new URL(baseURL!).origin;
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
  });
  await page.route("**/api/contacts", route => route.fulfill({ json: [{
    id: 1, name: "Sample Lead", email: "lead@example.com", phone: "9000000000",
    plan: "1 Month", createdAt: "2026-01-01T12:00:00Z", status: "New",
  }] }));
  await page.goto("/admin");
  await page.getByLabel("Admin password").fill("local-fixture");
  await page.getByRole("button", { name: "Unlock Dashboard" }).click();
  const search = page.getByRole("textbox", { name: "Search leads" });
  await search.fill("unmatched");
  // macOS WebKit needs Option+Tab to include buttons, as in desktop-navigation.
  const allControls = browserName === "webkit" && process.platform === "darwin";
  await page.keyboard.press(allControls ? "Alt+Tab" : "Tab");
  await expect(page.getByRole("button", { name: "Clear lead search" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(search).toHaveValue("");
  await expect(search).toBeFocused();
  await page.keyboard.type("Sample");
  await expect(search).toHaveValue("Sample");
  await expect(page.getByText("Sample Lead", { exact: true }).filter({ visible: true })).toBeVisible();
});
