import { expect, test } from "@playwright/test";

for (const plan of ["3 Months", "Free Trial"]) {
  test(`a saved ${plan} request keeps its plan through follow-up`, async ({ page }) => {
    const submissions: string[] = [];
    await page.route("**/api/contacts", async (route) => {
      submissions.push(route.request().postDataJSON().plan);
      await route.fulfill({ status: 201, json: { success: true } });
    });
    await page.goto("/");
    const contact = page.locator("#contact");
    await contact.getByLabel("Full Name").fill("Test Member");
    await contact.getByLabel("Phone / WhatsApp").fill("9000000000");
    await contact.getByLabel("Email").fill("member@example.com");
    await contact.getByRole("combobox").click();
    await page.getByRole("option", { name: plan }).click();
    await contact.getByRole("button", { name: /Submit/i }).click();

    const followUp = contact.getByRole("link", { name: "WhatsApp Now" });
    await expect(followUp).toBeVisible();
    expect(submissions).toEqual([plan]);
    const text = new URL((await followUp.getAttribute("href"))!).searchParams.get("text");
    expect.soft(text?.toLowerCase()).toContain(plan.toLowerCase());
    expect.soft(text).not.toMatch(/9000000000|member@example.com|Test Member/);
    if (plan !== "Free Trial") {
      expect.soft(text).not.toMatch(/free trial/i);
      await expect.soft(contact).not.toContainText("confirm your trial slot");
      await expect.soft(contact).not.toContainText("no payment needed");
    }

    await page.getByRole("heading", { name: "6 Months", exact: true }).locator("..")
      .getByRole("button", { name: "Select Plan" }).click();
    await expect(contact.getByRole("combobox")).toContainText("6 Months");
    await expect(followUp).toHaveCount(0);
    expect(submissions).toEqual([plan]);
  });
}
