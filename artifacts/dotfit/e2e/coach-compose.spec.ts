import { expect, test } from "@playwright/test";

for (const action of ["Send", "Clear", "Reopen", "Suggestion"]) {
  test(`coach sizes the composer after ${action} with a multiline draft`, async ({ page, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    await page.setViewportSize({ width: 320, height: 568 });
    await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
    });
    await page.goto("/");
    await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();
    const input = page.getByLabel("Message the AI coach");
    const height = () => input.evaluate(el => el.clientHeight);
    await expect(input).toBeVisible();
    const empty = await height();
    await input.fill("one\ntwo\nthree\nfour\nfive");
    const expanded = await height();
    expect(expanded).toBeGreaterThan(empty);
    if (action === "Reopen") {
      await input.press("Escape");
      await expect(input).toHaveCount(0);
      await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();
      await expect(input).toHaveValue("one\ntwo\nthree\nfour\nfive");
      await expect.poll(height).toBe(expanded);
      return;
    }
    if (action === "Send") await input.press("Enter");
    else if (action === "Suggestion") await page.getByRole("button", { name: "Fix my squat" }).click();
    else await page.getByRole("button", { name: "Clear conversation" }).click();
    await expect(input).toHaveValue(action === "Suggestion" ? "Fix my squat" : "");
    await expect.poll(height, { timeout: 2000 }).toBe(empty);
  });
}

test("coach keeps a draft visible as the available width changes", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin === origin && !url.pathname.includes("/api/") ? route.continue() : route.abort();
  });
  await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
  await page.setViewportSize({ width: 720, height: 720 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();
  const input = page.getByLabel("Message the AI coach");
  const draft = "Could you suggest a short weekly workout using resistance bands?";
  await input.fill(draft);
  const lineHeight = await input.evaluate(el => el.clientHeight);
  await page.setViewportSize({ width: 320, height: 720 });
  await expect.poll(() => input.evaluate(el => el.clientHeight)).toBeGreaterThan(lineHeight);
  await expect.poll(() => input.evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(2);
  await page.setViewportSize({ width: 720, height: 720 });
  await expect.poll(() => input.evaluate(el => el.clientHeight)).toBe(lineHeight);
  await expect(input).toHaveValue(draft);
  await expect(input).toBeFocused();
});
