import { expect, test } from "@playwright/test";

test("enlarged text leaves space to read the coach and send a multiline draft", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
  });
  await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await page.evaluate(() => { document.documentElement.style.fontSize = "24px"; });
  await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();
  const panel = page.getByRole("dialog", { name: "Dotfit AI Coach" });
  await expect(panel.getByText("Offline", { exact: true })).toBeVisible();
  const input = panel.getByLabel("Message the AI coach");
  await input.fill("long draft\n".repeat(10));
  const transcript = panel.locator("header + div");
  await expect.poll(() => transcript.evaluate(el => {
    const style = getComputedStyle(el);
    return el.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
  }), { timeout: 2000 }).toBeGreaterThanOrEqual(36);
  await panel.getByRole("button", { name: "Send message" }).click();
  await expect(input).toHaveValue("");
});

test("a short viewport keeps the zoomed coach and close button usable", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
  });
  await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
  await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();
  const panel = page.getByRole("dialog", { name: "Dotfit AI Coach" });
  await expect(panel.getByText("Offline", { exact: true })).toBeVisible();
  const input = panel.getByLabel("Message the AI coach");
  const draft = "First line\nSecond line\nThird line";
  await input.fill(draft);
  const close = page.getByRole("button", { name: "Close AI Coach" });
  for (const width of [320, 416]) {
    await page.setViewportSize({ width, height: 320 });
    await expect(input).toHaveValue(draft);
    await input.click({ trial: true, timeout: 2500 });
    await panel.getByRole("button", { name: "Send message" }).click({ trial: true, timeout: 2500 });
    await close.click({ trial: true, timeout: 2500 });
  }
  await close.click();
  await expect(panel).toBeHidden();
});
