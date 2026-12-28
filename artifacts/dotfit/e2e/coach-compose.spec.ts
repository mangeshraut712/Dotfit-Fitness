import { expect, test } from "@playwright/test";

for (const action of ["Send", "Clear"]) {
  test(`coach restores transcript space after ${action} with a multiline draft`, async ({ page, baseURL }) => {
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
    expect(await height()).toBeGreaterThan(empty);
    if (action === "Send") await input.press("Enter");
    else await page.getByRole("button", { name: "Clear conversation" }).click();
    await expect(input).toHaveValue("");
    await expect.poll(height, { timeout: 2000 }).toBe(empty);
  });
}
