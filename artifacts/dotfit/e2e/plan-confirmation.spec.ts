import { expect, test, type Route } from "@playwright/test";

function savedContact(route: Route) {
  return {
    ...route.request().postDataJSON(),
    id: 1, status: "New", createdAt: "2026-01-01T12:00:00Z",
  };
}

for (const plan of ["3 Months", "Free Trial", "7-Day Trial", "Single Session"]) {
  test(`a saved ${plan} request keeps its plan through follow-up`, async ({ page }) => {
    const submissions: string[] = [];
    await page.route("**/api/contacts", async (route) => {
      if (route.request().method() !== "POST") return route.fallback();
      submissions.push(route.request().postDataJSON().plan);
      await route.fulfill({ status: 201, json: savedContact(route) });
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

for (const status of [201, 503]) {
  test(`contact details and plan stay fixed until the response (${status})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 720 });
    let release!: () => void;
    const pending = new Promise<void>((resolve) => { release = resolve; });
    const submissions: string[] = [];
    await page.route("**/api/contacts", async (route) => {
      if (route.request().method() !== "POST") return route.fallback();
      submissions.push(route.request().postDataJSON().plan);
      await pending;
      await route.fulfill({ status, json: status === 201 ? savedContact(route) : {} });
    });
    await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
    await page.goto("/");
    const contact = page.locator("#contact");
    const name = contact.getByLabel("Full Name");
    const phone = contact.getByLabel("Phone / WhatsApp");
    const email = contact.getByLabel("Email");
    const plan = contact.getByRole("combobox");
    const annual = page.getByRole("button", { name: /claim your spot/i });
    const fields = [plan, name, phone, email, contact.getByLabel(/Message \(Optional\)/i), annual];
    await name.fill("Test Member");
    await phone.fill("9000000000");
    await email.fill("member@example.com");
    await plan.click();
    await page.getByRole("option", { name: "3 Months" }).click();
    await contact.getByRole("button", { name: /submit/i }).click();
    try {
      await expect.poll(() => submissions).toEqual(["3 Months"]);
      for (const field of fields) await expect(field).toBeDisabled();
      await expect(plan).toContainText("3 Months");
      // Reading the bottom of the form can put the shorter result above the fold.
      await contact.getByRole("button", { name: /Sending/i }).evaluate((button) =>
        button.scrollIntoView({ block: "start", behavior: "instant" }));
    } finally {
      release();
    }

    const result = contact.getByRole("heading", { name: status === 201 ? /You're In/i : /Send this on WhatsApp/i });
    await expect(result).toBeFocused();
    await expect(result).toBeInViewport({ ratio: 1 });
    if (status === 201) {
      await expect(contact).toContainText("Request received for 3 Months");
      await contact.getByRole("button", { name: /another/i }).click();
      await expect(name).toHaveValue("");
    } else {
      const link = contact.getByRole("link", { name: "Send on WhatsApp" });
      await expect(link).toHaveAttribute("href", /3%20Months/);
      await contact.getByRole("button", { name: "Back to the form" }).click();
      await expect(name).toHaveValue("Test Member");
      await expect(plan).toContainText("3 Months");
    }
    await expect(name).toBeFocused();
    for (const field of fields) await expect(field).toBeEnabled();
    await annual.click();
    await expect(plan).toContainText("1 Year");
    expect(submissions).toEqual(["3 Months"]);
  });
}

for (const movedAway of [false, true]) {
  const action = movedAway ? "respects a later scroll" : "restores focus";
  test(`a delayed contact result ${action} after the timed offer`, async ({ page }) => {
    // Use the real timer so the offer's exit animation finishes before hit testing.
    test.setTimeout(60_000);
    let release!: () => void;
    const pending = new Promise<void>((resolve) => { release = resolve; });
    await page.route("**/api/contacts", async (route) => {
      await pending;
      await route.fulfill({ status: 201, json: savedContact(route) });
    });
    await page.goto("/");
    const contact = page.locator("#contact");
    await contact.getByLabel("Full Name").fill("Test Member");
    await contact.getByLabel("Phone / WhatsApp").fill("9000000000");
    await contact.getByLabel("Email").fill("member@example.com");
    await contact.getByRole("combobox").click();
    await page.getByRole("option", { name: "3 Months" }).click();
    const request = page.waitForRequest("**/api/contacts");
    await contact.getByRole("button", { name: /submit/i }).click();
    const close = page.getByRole("button", { name: "Close special offer" });
    try {
      await request;
      await expect(close).toBeVisible({ timeout: 25_000 });
    } finally {
      release();
    }

    const result = contact.locator("h3").filter({ hasText: /You're In/i });
    await expect(result).toBeAttached();
    await expect(result).not.toBeFocused();
    await expect(close).toBeVisible();
    if (movedAway) await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await close.click();
    await expect(close).toBeHidden();
    if (movedAway) {
      await expect(result).not.toBeFocused();
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
    } else {
      await expect(result).toBeFocused();
      await expect(result).toBeInViewport({ ratio: 1 });
      await result.click({ trial: true });
    }
  });
}

test("an API rejection remains visible after the offer closes and clears on retry", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const message = "Failed to save your request. Please try again.";
  let attempts = 0;
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/*", route =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
  );
  await page.route("**/api/contacts", async route => {
    if (++attempts === 1) {
      await pending;
      return route.fulfill({ status: 500, json: { error: message } });
    }
    return route.fulfill({ status: 201, json: savedContact(route) });
  });
  await page.clock.install();
  await page.goto("/");
  const contact = page.locator("#contact");
  await contact.getByLabel("Full Name").fill("Test Member");
  await contact.getByLabel("Phone / WhatsApp").fill("9000000000");
  await contact.getByLabel("Email").fill("member@example.com");
  await contact.getByRole("combobox").click();
  await page.getByRole("option", { name: "3 Months" }).click();
  const submit = contact.getByRole("button", { name: /Submit/i });
  await submit.click();
  await expect.poll(() => attempts).toBe(1);
  await page.clock.fastForward(21_000);
  const close = page.getByRole("button", { name: "Close special offer" });
  await expect(close).toBeVisible();
  release();
  await expect(page.getByText(message, { exact: true }).first()).toBeAttached();
  await page.clock.fastForward(10_000);
  await close.press("Escape");
  await expect(close).toBeHidden();
  await expect(contact.getByText(message)).toBeVisible();
  await expect(contact.getByLabel("Full Name")).toHaveValue("Test Member");
  await submit.press("Enter");
  await expect(contact).toContainText("Request received for 3 Months");
  await expect(page.getByText(message)).toHaveCount(0);
  expect(attempts).toBe(2);
});
