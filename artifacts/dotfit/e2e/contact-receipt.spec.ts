import { expect, test } from "@playwright/test";

for (const response of [
  { status: 200, contentType: "text/html", body: "<html>Welcome</html>" },
  { status: 201, contentType: "application/json", body: "{}" },
]) {
  test(`a ${response.status} without a saved contact keeps the trial request editable`, async ({ page, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
    });
    await page.route("**/api/contacts", route => route.fulfill(response));
    await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
    await page.goto("/");
    const contact = page.locator("#contact");
    await contact.getByLabel("Full Name").fill("Test Member");
    await contact.getByLabel("Phone / WhatsApp").fill("9000000000");
    await contact.getByLabel("Email").fill("member@example.com");
    await contact.getByRole("combobox").click();
    await page.getByRole("option", { name: "3 Months" }).click();
    await contact.getByRole("button", { name: /Submit/i }).click();
    await expect(contact.getByRole("link", { name: "Send on WhatsApp" })).toBeVisible();
    await expect(contact).not.toContainText("Request received");
    await contact.getByRole("button", { name: "Back to the form" }).click();
    await expect(contact.getByLabel("Full Name")).toHaveValue("Test Member");
    await expect(contact.getByRole("combobox")).toContainText("3 Months");
  });
}
