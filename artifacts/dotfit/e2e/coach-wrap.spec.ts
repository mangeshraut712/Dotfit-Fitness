import { expect, test } from "@playwright/test";

test("long questions and replies wrap within the coach transcript", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const question = "https://example.invalid/" + "workout".repeat(24);
  const answer = "routine".repeat(24);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
  await page.route("**/*", route =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await page.route("**/api/openrouter/conversations", route =>
    route.fulfill({ status: 201, json: { id: 1, accessToken: "fixture" } }));
  await page.route("**/api/openrouter/conversations/1/messages", route =>
    route.fulfill({
      contentType: "text/event-stream",
      body: `data: {"content":"${answer}"}\n\ndata: {"done":true}\n\n`,
    }));
  await page.goto("/");
  await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem("dotfit_chat_conv_id"))).toBeTruthy();
  const input = page.getByLabel("Message the AI coach");
  await input.fill(question);
  await input.press("Enter");
  await expect(page.getByText(answer, { exact: true })).toBeVisible();
  for (const text of [question, answer]) {
    const message = page.getByText(text, { exact: true });
    expect.soft(await message.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  }
});
