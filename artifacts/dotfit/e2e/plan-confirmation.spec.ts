import { expect, test } from "@playwright/test";

for (const plan of ["3 Months", "Free Trial"]) {
  test(`a saved ${plan} request keeps its plan through follow-up`, async ({ page }) => {
    const submissions: string[] = [];
    await page.route("**/api/contacts", async (route) => {
      if (route.request().method() !== "POST") return route.fallback();
      submissions.push(route.request().postDataJSON().plan);
      await route.fulfill({ status: 201, json: { success: true } });
    });
    await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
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
    await expect(contact).toContainText(`Request received for ${plan}`);
    expect(submissions).toEqual([plan]);
    const text = new URL((await followUp.getAttribute("href"))!).searchParams.get("text");
    expect.soft(text?.toLowerCase()).toContain(plan.toLowerCase());
    expect.soft(text).not.toMatch(/9000000000|member@example.com|Test Member/);
    if (plan !== "Free Trial") {
      expect.soft(text).not.toMatch(/free trial/i);
      await expect.soft(contact).not.toContainText("confirm your trial slot");
      await expect.soft(contact).not.toContainText("no payment needed");
    }

    await page.getByRole("button", { name: /start my journey/i }).click();
    await expect(followUp).toBeVisible();
    await expect(contact).toContainText(`Request received for ${plan}`);

    if (plan === "3 Months") {
      await page.getByRole("button", { name: /book free trial/i }).first().click();
      await expect(contact.getByRole("combobox")).toContainText("Free Trial");
      await expect(followUp).toHaveCount(0);
    } else {
      await page.getByRole("button", { name: /claim your spot/i }).click();
      await expect(contact.getByRole("combobox")).toContainText("1 Year");
      await expect(followUp).toHaveCount(0);
    }
    await page.getByRole("heading", { name: "6 Months", exact: true }).locator("..")
      .getByRole("button", { name: "Select Plan" }).click();
    await expect(contact.getByRole("combobox")).toContainText("6 Months");
    await expect(followUp).toHaveCount(0);
    expect(submissions).toEqual([plan]);
  });
}

test("the contact WhatsApp link follows the current offer before submission", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
  await page.goto("/");
  const contact = page.locator("#contact");
  const link = contact.getByRole("link", { name: "WhatsApp", exact: true });
  const message = async () => new URL((await link.getAttribute("href"))!).searchParams.get("text");

  await page.getByRole("button", { name: /claim your spot/i }).click();
  await expect(contact.getByRole("combobox")).toContainText("1 Year");
  await contact.getByLabel("Full Name").fill("Test Member");
  await contact.getByLabel("Email").fill("member@example.com");
  expect.soft(await message()).toContain("1 Year");
  expect.soft(await message()).not.toMatch(/free trial|submitted|Test Member|member@example.com/i);

  await contact.getByRole("combobox").click();
  await page.getByRole("option", { name: "6 Months" }).click();
  expect.soft(await message()).toContain("6 Months");
  await page.getByRole("button", { name: /book free trial/i }).first().click();
  await expect(contact.getByRole("combobox")).toContainText("Free Trial");
  expect(await message()).toMatch(/free trial/i);
});
