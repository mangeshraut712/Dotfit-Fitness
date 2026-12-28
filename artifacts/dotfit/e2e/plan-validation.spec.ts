import { expect, test } from "@playwright/test";

test("choosing a pricing card clears only the missing plan error", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
  });
  await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
  await page.goto("/");
  const contact = page.locator("#contact");
  const plan = contact.getByRole("combobox");
  const error = contact.getByText("Select a valid plan", { exact: true });
  await contact.getByRole("button", { name: /Get Callback/ }).press("Enter");
  await expect(error).toBeVisible();
  await expect(plan).toHaveAttribute("aria-invalid", "true");

  await page.getByRole("heading", { name: "3 Months", exact: true }).locator("..")
    .getByRole("button", { name: "Select Plan" }).press("Enter");
  await expect(plan).toContainText("3 Months");
  await expect(error).toBeHidden();
  await expect(plan).toHaveAttribute("aria-invalid", "false");
  await expect(contact.getByLabel("Full Name")).toHaveAttribute("aria-invalid", "true");
});
