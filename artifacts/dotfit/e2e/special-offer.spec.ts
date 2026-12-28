import { expect, test } from "@playwright/test";

test("the timed offer keeps its actions reachable on a short screen", async ({ page, baseURL, browserName }) => {
  const origin = new URL(baseURL ?? "http://localhost:5173").origin;
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
  });
  await page.setViewportSize({ width: 667, height: 375 });
  await page.clock.install();
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Open menu" });
  await menu.focus();
  await page.clock.fastForward(21_000);

  const offer = page.getByRole("dialog", { name: /Your First Session Is Free/i });
  const close = offer.getByRole("button", { name: "Close special offer" });
  await expect(close).toBeFocused();
  await expect(close).toBeInViewport();
  const tab = browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
  await page.keyboard.press(tab);
  await expect(offer.getByRole("button", { name: "Book My Free Trial" })).toBeFocused();
  await page.keyboard.press(tab);
  const dismiss = offer.getByRole("button", { name: "No thanks" });
  await expect(dismiss).toBeFocused();
  await expect(dismiss).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(offer).toHaveCount(0);
  await expect(menu).toBeFocused();
});

for (const panel of ["menu", "coach"] as const) {
  test(`Escape preserves focus when the timed offer meets the ${panel}`, async ({ page, baseURL }) => {
    const origin = new URL(baseURL ?? "http://localhost:5173").origin;
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.clock.install();
    await page.goto("/");
    const menu = panel === "menu";
    await page.getByRole("button", { name: menu ? "Open menu" : "Open AI Fitness Coach" }).press("Enter");
    const underneath = page.getByRole("dialog", { name: menu ? "Mobile navigation menu" : "Dotfit AI Coach" });
    const target = menu
      ? underneath.getByRole("button", { name: "Go to About section" })
      : underneath.getByRole("textbox");
    await target.focus();
    await expect(target).toBeFocused();
    await page.clock.fastForward(21_000);
    const offer = page.getByRole("dialog", { name: /Your First Session Is Free/i });
    const toggle = page.locator(menu ? '[aria-controls="mobile-menu"]' : '[aria-controls="dotfit-coach-panel"]');
    // Native mobile navigation pauses the offer countdown until the menu closes.
    if (menu && await page.locator("dialog#mobile-menu").count()) {
      await expect(offer).toHaveCount(0);
      await expect(target).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(toggle).toBeFocused();
      await page.clock.fastForward(21_000);
      await expect(offer.getByRole("button", { name: "Close special offer" })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(offer).toHaveCount(0);
      await expect(toggle).toBeFocused();
      return;
    }
    await expect(offer.getByRole("button", { name: "Close special offer" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(offer).toHaveCount(0);
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(target).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
}

test("booking from the timed offer uncovers the mobile form and keeps the coach draft", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
  });
  await page.setViewportSize({ width: 390, height: 844 });
  // Keep the real clock for the coach exit animation and hit testing.
  test.setTimeout(60_000);
  await page.goto("/");
  const open = page.getByRole("button", { name: "Open AI Fitness Coach" });
  await open.click();
  const draft = page.getByLabel("Message the AI coach");
  await draft.fill("What should I bring?");

  const offer = page.getByRole("dialog", { name: /Your First Session Is Free/i });
  await expect(offer).toBeVisible({ timeout: 30_000 });
  await offer.getByRole("button", { name: "Book My Free Trial" }).press("Enter");
  const contact = page.locator("#contact");
  await expect(contact.locator("h2")).toBeFocused();
  await expect(contact.getByRole("combobox")).toContainText("Free Trial");
  const name = contact.getByLabel("Full Name");
  await expect(page.getByRole("dialog", { name: "Dotfit AI Coach" })).toHaveCount(0);
  await name.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await name.click({ timeout: 5000 });
  await expect(name).toBeFocused();
  await open.click();
  await expect(draft).toHaveValue("What should I bring?");
});
