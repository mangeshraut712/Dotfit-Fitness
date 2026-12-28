import { expect, test } from "@playwright/test";

const cases = {
  before: "keep the first reply when initialization finishes before it",
  after: "keep the first reply when initialization finishes after it",
  clearing: "clear both sessions while the first reply is pending",
  transient: "clear both sessions after a temporary server failure",
  network: "clear both sessions after a network error",
  rejected: "retain the welcome session when the send returns 404",
  "welcome-first": "restore an earlier welcome session when the send returns 401",
};

for (const [order, title] of Object.entries(cases)) {
  const rejected = order === "rejected" || order === "welcome-first";
  const failed = rejected || order === "transient" || order === "network";
  test(`coach can ${title}`, async ({ page }) => {
    let release!: () => void;
    const hold = new Promise<void>((resolve) => { release = resolve; });
    let finish!: () => void;
    const response = new Promise<void>((resolve) => { finish = resolve; });
    let created = 0;
    const ids: number[] = [];
    const removed: number[] = [];
    await page.addInitScript(() => sessionStorage.setItem("df_popup", "1"));
    await page.route("**/*", route =>
      new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort(),
    );
    await page.route("**/api/openrouter/conversations", async route => {
      const id = ++created;
      if (id === 1) await hold;
      if (order === "welcome-first" && id === 2) {
        release();
        await expect.poll(session).toBe(JSON.stringify({ id: 1, token: "fixture-1" }));
      }
      await route.fulfill({ status: 201, json: { id, accessToken: "fixture-" + id } });
    });
    const session = () => page.evaluate(() => sessionStorage.getItem("dotfit_chat_conv_id"));
    await page.route("**/api/openrouter/conversations/*/messages", async route => {
      ids.push(Number(route.request().url().split("/").at(-2)));
      if (order !== "after" && order !== "welcome-first" && ids.length === 1) {
        release();
        if (order === "clearing") await response;
        else await expect.poll(session).toBe(JSON.stringify({ id: 1, token: "fixture-1" }));
      }
      if (order === "network") return route.abort();
      if (failed) return route.fulfill({ status: order === "welcome-first" ? 401 : order === "rejected" ? 404 : 503 });
      await route.fulfill({
        contentType: "text/event-stream",
        body: `data: {"content":"Reply ${ids.length}"}\n\ndata: {"done":true}\n\n`,
      });
    });
    await page.route("**/api/openrouter/conversations/*", async route => {
      if (route.request().method() === "DELETE") {
        removed.push(Number(route.request().url().split("/").at(-1)));
      }
      await route.fulfill({ status: 204 });
    });
    await page.goto("/");
    await page.getByRole("button", { name: "Open AI Fitness Coach" }).click();
    await expect.poll(() => created).toBe(1);
    const input = page.getByLabel("Message the AI coach");
    await input.fill("First question");
    await input.press("Enter");
    if (failed) {
      await expect(page.getByText("Offline", { exact: true })).toBeVisible();
      const id = rejected ? 1 : 2;
      await expect.poll(session).toBe(JSON.stringify({ id, token: "fixture-" + id }));
      await page.getByRole("button", { name: "Clear conversation" }).click();
      await expect.poll(() => [...removed].sort()).toEqual(rejected ? [1] : [1, 2]);
      expect(await session()).toBeNull();
      return;
    }
    if (order === "clearing") {
      await expect.poll(session).toBe(JSON.stringify({ id: 1, token: "fixture-1" }));
      await page.getByRole("button", { name: "Clear conversation" }).click();
      finish();
      await expect.poll(() => [...removed].sort()).toEqual([1, 2]);
      expect(await session()).toBeNull();
      return;
    }
    await expect(page.getByText("Reply 1", { exact: true })).toBeVisible();
    release();
    await expect.poll(() => removed).toEqual([1]);
    await expect.poll(session).toBe(JSON.stringify({ id: 2, token: "fixture-2" }));
    await input.fill("Follow up");
    await input.press("Enter");
    await expect(page.getByText("Reply 2", { exact: true })).toBeVisible();
    expect(ids).toEqual([2, 2]);
  });
}
