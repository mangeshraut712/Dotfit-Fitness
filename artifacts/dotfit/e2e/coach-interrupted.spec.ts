import { expect, test } from "@playwright/test";

test("a cut-off reply stays marked when the next reply completes", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  let sent = 0;
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname.endsWith("/api/openrouter/conversations")) {
      return route.fulfill({ status: 201, json: { id: 7, accessToken: "local-fixture" } });
    }
    if (url.pathname.endsWith("/conversations/7/messages")) {
      const body = ++sent === 1
        ? 'data: {"content":"The front desk opens at"}\n\n'
        : 'data: {"content":"Ask the front desk.","done":true}';
      return route.fulfill({ contentType: "text/event-stream", body });
    }
    return url.pathname.includes("/api/") ? route.abort() : route.continue();
  });
  await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
  await page.goto("/");
  await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();
  const dialog = page.getByRole("dialog", { name: "Dotfit AI Coach" });
  const input = dialog.getByLabel("Message the AI coach");
  await input.fill("Opening hours?");
  await input.press("Enter");
  await expect(dialog.getByText("The front desk opens at", { exact: true })).toBeVisible();
  await expect(input).toBeEnabled();
  const warning = dialog.getByText(/reply may be incomplete/i);
  await expect(warning).toBeVisible();
  await input.fill("Who can confirm?");
  await input.press("Enter");
  await expect(dialog.getByText("Ask the front desk.", { exact: true })).toBeVisible();
  await expect(warning).toHaveCount(1);
  expect(sent).toBe(2);
});
