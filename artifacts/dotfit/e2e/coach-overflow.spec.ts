import { expect, test } from "@playwright/test";

test("a long answer with hidden content offers a jump to the latest message", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  let release!: () => void;
  const hold = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname.endsWith("/api/openrouter/conversations")) {
      return route.fulfill({ status: 201, json: { id: 7, accessToken: "local-fixture" } });
    }
    if (url.pathname.endsWith("/conversations/7/messages")) {
      await hold;
      const answer = { content: "Example sentence. ".repeat(100) + "End of reply.", done: true };
      return route.fulfill({ contentType: "text/event-stream", body: "data: " + JSON.stringify(answer) + "\n\n" });
    }
    return url.pathname.includes("/api/") ? route.abort() : route.continue();
  });
  await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
  await page.goto("/");
  await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();
  const panel = page.getByRole("dialog", { name: "Dotfit AI Coach" });
  const input = panel.getByLabel("Message the AI coach");
  await input.fill("Opening hours?");
  await input.press("Enter");
  await expect(panel.getByText("Opening hours?", { exact: true })).toBeVisible();
  release();
  await expect(panel.getByText(/End of reply/)).toBeVisible();
  const list = panel.locator(".overflow-y-auto").first();
  const gap = () => list.evaluate(el => el.scrollHeight - el.clientHeight - el.scrollTop);
  await expect.poll(gap).toBeGreaterThan(80);
  const jump = panel.getByRole("button", { name: "Scroll to latest messages" });
  await expect(jump).toBeVisible({ timeout: 2000 });
  await jump.click();
  await expect.poll(gap).toBeLessThan(3);
  await expect(jump).toBeHidden();
});
